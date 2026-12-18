"""Compare rendered orbital parameters to astrometry in Proudfoot23_TNBFits.zip."""
from csv import DictReader, reader
from io import StringIO
import json
from math import atan2, cos, degrees, hypot, sin, sqrt, tau
from pathlib import Path
from sys import argv
from zipfile import ZipFile

data = Path(__file__).resolve().parents[1] / 'src/engine'
catalog = json.loads((data / 'tnoSatellites.json').read_text())
designations = {r['host']: r['designation'] for r in catalog}
orbits = json.loads((data / 'tnoOrbits.json').read_text())


def residuals(row, measurement, observer):
    # Reconstruct the relative ecliptic J2000 position at the archived
    # emission date. Both vectors use km. Offsets are given in arcseconds.
    days = float(measurement['time']) - 2461041.5
    mean = row['phase'] + tau * (days / row['periodDays'] % 1)
    a, e, i, w, n = (row[k] for k in ('axisKm', 'eccentricity', 'inclination', 'argument', 'node'))
    E = mean
    for _ in range(30):
        E -= (E - e*sin(E) - mean) / (1 - e*cos(E))
    u, v = a*(cos(E) - e), a*sqrt(1 - e*e)*sin(E)
    p, q = u*cos(w) - v*sin(w), u*sin(w) + v*cos(w)
    x, y, z = p*cos(n) - q*sin(n)*cos(i), p*sin(n) + q*cos(n)*cos(i), q*sin(i)
    X, Y, Z = (float(observer[k]) for k in 'xyz')
    lat = atan2(Z, hypot(X, Y))
    dlon = atan2(Y+y, X+x) - atan2(Y, X)
    dlat = atan2(Z+z, hypot(X+x, Y+y)) - lat
    east = degrees(atan2(sin(dlon), cos(dlon))) * cos(lat) * 3600
    north = degrees(dlat) * 3600

    def separation(sign):
        return hypot(*[(predicted - sign * float(measurement[key])) / float(measurement[key + '_err'])
                       for predicted, key in ((east, 'DeltaLong_Secondary'), (north, 'DeltaLat_Secondary'))])

    if row['host'] == '469514':
        return min(separation(1), separation(-1))
    return separation(1)


count, maximum = 0, 0
with ZipFile(argv[1]) as archive:
    for row in orbits:
        if '10.5281/zenodo.' not in row['source'] and row['host'] != '469514':
            continue
        name = designations[row['host']]
        folder = 'classProjectPaper/keplerian/' + name + '/'
        likelihoods = [k for k in archive.namelist() if k.startswith(folder) and k.endswith('/best_likelihoods.csv')]

        def best(file):
            rows = reader(StringIO(archive.read(file).decode()))
            next(rows)
            return max(float(line[0]) for line in rows)

        selected = max(likelihoods, key=best)
        base = selected.rsplit('/', 1)[0] + '/'
        obs = DictReader(StringIO(archive.read(base + name + '_obs_df.csv').decode()))
        geo = DictReader(StringIO(archive.read(base + 'geocentric_' + name + '_position.csv').decode()))
        errors = [residuals(row, m, g) for m, g in zip(obs, geo, strict=True)]
        if row['host'] == '469514':
            assert max(errors) < 4, name
            print(f'{name}  maximum unsigned residual {max(errors):.2f} σ')
        else:
            delta = abs(sum(error**2 for error in errors) + 2*best(selected))
            assert delta < 1e-5, (name, delta)
            maximum = max(maximum, delta)
            count += len(errors)
print(f'{count} MultiMoon observations  maximum absolute Δχ² {maximum:.3g}')
