"""Reproduce three mean periods in mutual-orbits.py. Requires NumPy and internet access."""
from functools import cache
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

import numpy as np

catalog = json.loads((Path(__file__).resolve().parents[1] / 'src/engine/tnoOrbits.json').read_text())
tables = {
    '136108': ('5/3/69/revision1/psjad26e9t3_mrt.txt', '041bb3bb9db70da0ab803eb12ce53f252efb2c4145d498c8a9eddb21d3b73855'),
    '50000': ('6/12/285/revision2/psjae18dat3_mrt.txt', 'ecd1e9f02f20129530c128bebb64dde948441665b634445d855ba0dd63a7f62e')
}


@cache
def observations(host):
    suffix, digest = tables[host]
    with urlopen('https://content.cld.iop.org/journals/2632-3338/' + suffix, timeout=60) as reply:
        table = reply.read()
    if sha256(table).hexdigest() != digest:
        raise ValueError('Ephemeris table changed, verify its contents before updating')
    return table


@cache
def sightlines(host):
    # Geocentric, light-time corrected J2000 equatorial positions in km.
    params = dict(format='text', COMMAND=f"'{host};'", CENTER="'500@399'", START_TIME="'2005-Jan-01'",
                  STOP_TIME="'2036-Jan-01'", STEP_SIZE="'10 d'", EPHEM_TYPE="'VECTORS'",
                  VEC_TABLE="'1'", VEC_CORR="'LT'", REF_PLANE="'FRAME'", CSV_FORMAT="'YES'")
    with urlopen('https://ssd.jpl.nasa.gov/api/horizons.api?' + urlencode(params), timeout=60) as reply:
        block = reply.read().split(b'$$SOE')[1].split(b'$$EOE')[0]
    return np.loadtxt(BytesIO(block), delimiter=',', usecols=(0, 2, 3, 4)).T


def calibrate(moon, host, epoch, seed, skip, stride, columns):
    # Sample the published apparent offsets once per day.
    table = np.loadtxt(BytesIO(observations(host)), skiprows=skip, usecols=columns)
    date, ra, dec = table[::stride].T
    jd, *xyz = sightlines(host)
    x, y, z = (np.interp(date, jd, v) for v in xyz)
    lon, lat = np.arctan2(y, x), np.arctan2(z, np.hypot(x, y))
    distance = np.sqrt(x*x + y*y + z*z)
    days = date - epoch - distance / 299792.458 / 86400

    # Project orbital-plane basis vectors onto local sky east and north.
    east = np.array([-np.sin(lon), np.cos(lon), np.zeros_like(lon)])
    north = np.array([-np.cos(lon)*np.sin(lat), -np.sin(lon)*np.sin(lat), np.cos(lat)])
    row = next(r for r in catalog if r['moon'] == moon)
    e, i, n, w = (row[k] for k in ('eccentricity', 'inclination', 'node', 'argument'))
    eps = np.radians(84381.448 / 3600)
    c, s = np.cos, np.sin
    equator = np.array([[1, 0, 0], [0, c(eps), -s(eps)], [0, s(eps), c(eps)]])
    plane = np.array([[c(n), -s(n)*c(i)], [s(n), c(n)*c(i)], [0, s(i)]])
    basis = equator @ plane @ np.array([[c(w), -s(w)], [s(w), c(w)]])
    projected = np.stack([east.T, north.T], axis=1) @ basis
    projected *= (206264.806 * row['axisKm'] / distance)[:, None, None]
    anomaly = row['phase'] + 2*np.pi * ((epoch - 2461041.5) / row['periodDays'] % 1)

    def rms(period):
        mean = anomaly + 2*np.pi * days / period
        E = mean
        for _ in range(6):
            E = E - (E - e*s(E) - mean) / (1 - e*c(E))
        coords = np.array([c(E) - e, np.sqrt(1 - e*e)*s(E)])
        dra, ddec = np.einsum('ijk,ki->ji', projected, coords)
        return np.sqrt(np.mean((dra - ra)**2 + (ddec - dec)**2))

    # Hold published elements fixed. Scan enough cycles to avoid aliasing.
    best = seed
    for step in (0.01, 0.001, 0.0001, 0.00001, 0.000001, 0.0000005):
        best = min(best + step*np.arange(-75, 76), key=rms)
    print(f'{moon}  {best:.7f} d  RMS {rms(best):.5f} arcsec')


calibrate('Hiʻiaka', '136108', 2454615, 49.462, 25, 3, (0, 9, 10))
calibrate('Namaka', '136108', 2454615, 18.2783, 25, 3, (0, 3, 4))
calibrate('Weywot', '50000', 2454000, 12.42727, 17, 4, (0, 3, 5))
