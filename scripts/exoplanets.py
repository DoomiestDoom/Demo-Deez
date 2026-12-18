"""Pack NASA Exoplanet Archive PS defaults and PSCompPars. See docs/exoplanets.md."""

from collections import defaultdict
import csv
from datetime import date
import html
import json
import math
from pathlib import Path
import re
import sys

OUTPUT = Path(__file__).resolve().parents[1] / 'src' / 'engine' / 'exoplanets.json'
LY_PER_PC = (648000 / math.pi) * 149597870.7 / (299792.458 * 86400 * 365.25)

# Identifiers not shared verbatim by PS and the local star catalog.
# See docs/exoplanets.md. These still require an angular check at runtime.
ALIASES = {
    'CD Cet': 'GJ 1057',
    'G 192-15': 'GJ 3380',
    'G 268-110': 'GJ 1028',
    'GJ 2030': 'GJ 2030 A',
    'GJ 9066': 'GJ 83.1',
    'HD 115404 A': 'GJ 505 A',
    'Wolf 1069': 'GJ 1253',
    'b Cen A': 'HIP 71865',
    'KOI-351': 'Kepler-90',
    'Proxima Cen': 'Proxima',
}

# Agol et al. (2021), Table 2. Jacobi osculating elements at BJD_TDB
# 2457257.93115525. P, t0 - 2450000, sigma(t0), e cos(omega), e sin(omega).
AGOL = {
    'b': (1.510826, 7257.55044, .00015, -.00215,  .00217),
    'c': (2.421937, 7258.58728, .00027,  .00055,  .00001),
    'd': (4.049219, 7257.06768, .00067, -.00496,  .00267),
    'e': (6.101013, 7257.82771, .00041,  .00433, -.00461),
    'f': (9.207540, 7257.07426, .00085, -.00840, -.00051),
    'g': (12.352446, 7257.71462, .00103, .00380,  .00128),
    'h': (18.772866, 7249.60676, .00272, -.00365, -.00002),
}

# Suárez Mascareño et al. (2025), Section 4.5 and Table 3.
PROXIMA = {'b': (11.18465, 2460548.59), 'd': (5.12338, 2460557.55)}


def rows(path):
    with Path(path).open(encoding='utf-8-sig', newline='') as f:
        yield from csv.DictReader(f)


def reference(value):
    # Store plain publication names, never the archive's embedded HTML links.
    return ' '.join(html.unescape(re.sub('<[^>]*>', '', value)).split()) or None


def value(row, key):
    # Some flags, notably sy_distlim, arrive in scientific notation.
    if not row[key] or float(row.get(key + 'lim') or 0) != 0:
        return None
    if key == 'st_spectype':
        return row[key].strip() or None
    number = float(row[key])
    return int(number) if number.is_integer() else number


def error(row, key):
    errors = [abs(float(row[key + part])) for part in ('err1', 'err2') if row[key + part]]
    return max(errors, default=None)


def supplement(primary, composite, sources, name, key):
    # A limit is information. Never silently replace it with a point estimate.
    if primary[key]:
        return value(primary, key)
    alternate = value(composite, key)
    source = reference(composite[key + '_reflink'])
    if alternate is None or not source or 'calculated' in source.lower():
        return None
    if key == 'pl_bmasse' and composite['pl_bmassprov'] == 'M-R relationship':
        return None
    sources[name] = source
    return alternate


ORBIT = {
    'period': 'pl_orbper', 'axis': 'pl_orbsmax', 'ecc': 'pl_orbeccen',
    'inc': 'pl_orbincl', 'omega': 'pl_orblper', 'peri': 'pl_orbtper', 'transit': 'pl_tranmid',
}


def alternate_fits(path, defaults, release):
    """Find a complete published clock, never an isolated epoch from another fit."""
    missing = {
        name: row for name, row in defaults.items()
        if row['tran_flag'] == '1' and row['ttv_flag'] == row['cb_flag'] == '0'
        and (not row['pl_orbper'] or not (row['pl_tranmid'] or row['pl_orbtper']))
        and not any(float(row[k + 'lim'] or 0) for k in ORBIT.values())
    }
    jd = (date.fromisoformat(release) - date(2000, 1, 1)).days + 2451544.5
    best = {}
    for row in rows(path):
        name = row['pl_name']
        if name not in missing or row['soltype'] != 'Published Confirmed':
            continue
        primary = missing[name]
        period, transit = value(row, 'pl_orbper'), value(row, 'pl_tranmid')
        if not period or not transit or row['ttv_flag'] != '0' or row['cb_flag'] != '0':
            continue
        original = value(primary, 'pl_orbper')
        if original and abs(period / original - 1) > .01:
            continue
        # Preserve constrained orbital parameters. A fixed circular orbit
        # without an uncertainty is an assumption, not a constraint.
        required = [k for k in ORBIT.values() if primary[k]]
        if value(primary, 'pl_orbeccen') == 0 and error(primary, 'pl_orbeccen') is None:
            required.remove('pl_orbeccen')
        if any(value(row, k) is None for k in required):
            continue
        dp, dt = error(row, 'pl_orbper'), error(row, 'pl_tranmid')
        if not dp or not dt:
            continue
        # Minimize approximate accumulated timing error at catalog release.
        # This ranks fits only. The archive supplies no covariance here.
        uncertainty = math.hypot((jd - transit) / period * dp, dt)
        rank = uncertainty, row['pl_refname'], period, transit
        if name not in best or rank < best[name][0]:
            best[name] = rank, row
    return {name: row for name, (_, row) in best.items()}


def planet(row, composite, fit):
    sources = {}

    def field(name, key):
        return supplement(row, composite, sources, name, key)

    # Keep the clock, orientation and eccentricity of one orbital solution.
    peri = value(fit, 'pl_orbtper')
    transit = value(fit, 'pl_tranmid')
    time_ref = fit['pl_tsystemref'] or None
    epoch_error = error(fit, 'pl_tranmid' if transit else 'pl_orbtper') if transit or peri else None
    period = value(fit, 'pl_orbper')
    period_error = error(fit, 'pl_orbper') if period else None
    if not (transit or peri):
        period = field('period', 'pl_orbper')
        if 'period' in sources:
            period_error = error(composite, 'pl_orbper')
    if fit is not row:
        source = reference(fit['pl_refname'])
        sources.update({k: source for k, v in ORBIT.items() if value(fit, v) is not None})
    axis = supplement(fit, composite, sources, 'axis', 'pl_orbsmax')
    ecc = value(fit, 'pl_orbeccen')
    omega = value(fit, 'pl_orblper')
    ref = reference(row['pl_refname'])
    if row['hostname'] == 'TRAPPIST-1' and ref == 'Agol et al. 2021':
        p, t, sigma, x, y = AGOL[row['pl_letter']]
        if period == p and not any(row[k] for k in ('pl_tranmid', 'pl_orbtper', 'pl_orblper', 'pl_orbeccen')):
            transit, epoch_error, time_ref = 2450000 + t, sigma, 'BJD-TDB'
            ecc, omega = round(math.hypot(x, y), 8), round(math.degrees(math.atan2(y, x)) % 360, 5)
            sources.update(dict.fromkeys(('transit', 'ecc', 'omega'), 'Agol et al. 2021, Table 2'))
    if row['hostname'] == 'Proxima Cen' and ref == 'Suárez Mascareño et al. 2025':
        # The circular RV fit reports inferior conjunction. The archive
        # tabulates it in pl_orbtper even though periapsis is undefined.
        if PROXIMA.get(row['pl_letter']) == (period, peri) and ecc == 0 and transit is None:
            transit, peri, time_ref = peri, None, 'BJD'
            sources['transit'] = ref + ', Table 3 (inferior conjunction)'

    mass = field('mass', 'pl_bmasse')
    provenance = (composite if 'mass' in sources else row)['pl_bmassprov'] if mass else None
    return [
        row['pl_name'], period, axis, ecc,
        value(fit, 'pl_orbincl'), omega, peri, transit, field('radius', 'pl_rade'),
        mass, provenance, row['discoverymethod'], int(row['disc_year']), field('temperature', 'pl_eqt'),
        int(row['cb_flag']), int(row['pl_controv_flag']), int(row['ttv_flag']),
        ref, time_ref, period_error, epoch_error, sources or None,
    ]


def host(group, composites):
    # Choose one stellar solution per host, maximizing stellar coverage and
    # preferring the most recent publication in a tie. Never average fits.
    def score(row):
        complete = sum(value(row, key) is not None for key in ('st_mass', 'st_rad', 'st_teff'))
        return complete, row['pl_pubdate'], row['pl_name']

    row = max(group, key=score)
    composite = composites[row['pl_name']]
    sources = {}

    def field(name, key):
        return supplement(row, composite, sources, name, key)

    name = row['hostname']
    aliases = {row[k] for k in ('hip_name', 'hd_name', 'tic_id', 'gaia_dr3_id')}
    if name in ALIASES:
        aliases.add(ALIASES[name])
    aliases -= {name, ''}
    pc = field('distanceLy', 'sy_dist')
    return [
        name, sorted(aliases), int(row['sy_snum']), round(pc * LY_PER_PC, 5) if pc else None,
        value(row, 'ra'), value(row, 'dec'), field('mass', 'st_mass'), field('radius', 'st_rad'),
        field('temperature', 'st_teff'), field('spectral', 'st_spectype'),
        reference(row['st_refname']), sources or None,
    ]


def encode(obj):
    return json.dumps(obj, separators=(',', ':'), ensure_ascii=False, allow_nan=False)


def generate(ps_path, composite_path):
    groups = defaultdict(list)
    defaults = {}
    release = ''
    for row in rows(ps_path):
        if row['default_flag'] != '1':
            continue
        if row['pl_name'] in defaults or not row['hostname']:
            raise ValueError('Expected one PS default per planet, with a host name')
        defaults[row['pl_name']] = row
        release = max(release, row['releasedate'], row['rowupdate'])
        groups[row['hostname']].append(row)
    composites = {r['pl_name']: r for r in rows(composite_path)}
    if not groups or defaults.keys() != composites.keys():
        raise ValueError('PS defaults and PSCompPars differ. Download both again.')
    alternates = alternate_fits(ps_path, defaults, release)

    hosts, planets = [], []
    for index, name in enumerate(sorted(groups, key=str.casefold)):
        group = groups[name]
        hosts.append(encode(host(group, composites)))
        for row in sorted(group, key=lambda r: r['pl_name']):
            key = row['pl_name']
            planets.append(encode([index, *planet(row, composites[key], alternates.get(key, row))]))

    out = '{"date":' + encode(release) + ',"hosts":[\n' + ',\n'.join(hosts)
    out += '\n],"planets":[\n' + ',\n'.join(planets) + '\n]}\n'
    OUTPUT.write_text(out, encoding='utf-8')
    print(f"{release}: {len(planets)} planets, {len(hosts)} hosts, {len(alternates)} alternate clocks")


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit('Usage: python3 scripts/exoplanets.py ps.csv pscomppars.csv')
    generate(*sys.argv[1:])
