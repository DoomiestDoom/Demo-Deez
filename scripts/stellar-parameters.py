"""Build the age and field-star supplements. See docs/stellar-parameters.md."""

from collections import Counter, defaultdict
import csv
import html
import json
from pathlib import Path
import re
import sys

ENGINE = Path(__file__).resolve().parents[1] / 'src' / 'engine'


def csv_rows(path):
    with Path(path).open(encoding='utf-8-sig', newline='') as stream:
        yield from csv.DictReader(stream)


def planet_hosts(path):
    catalog = json.loads((ENGINE / 'exoplanets.json').read_text(encoding='utf-8'))
    stars = {h[0]: (h[11] or {}).get('mass', h[10]) for h in catalog['hosts']}
    known = {(catalog['hosts'][p[0]][0], p[1]) for p in catalog['planets']}
    options = defaultdict(list)
    for row in csv_rows(path):
        name = row['hostname']
        if (name, row['pl_name']) not in known:
            continue
        ref = ' '.join(html.unescape(re.sub('<[^>]*>', '', row['st_age_reflink'])).split())
        if not ref or 'calculated' in ref.lower():
            continue
        age = float(row['st_age'])
        lower, upper = [abs(float(row[k])) if row[k] else None for k in ('st_ageerr2', 'st_ageerr1')]
        # Use the publication supplying the stellar mass where possible.
        # Keep its limit or unphysical age from becoming a point estimate.
        rank = (ref == stars[name], bool(lower and upper), row['pl_name'])
        options[name].append((rank, float(row['st_agelim']), age, lower, upper, ref))

    references = {}
    ages = []
    for name, rows in sorted(options.items()):
        _, limit, age, lower, upper, ref = max(rows)
        if limit or not 0 < age <= 13.8:
            continue
        ages.append([name, age, lower, upper, references.setdefault(ref, len(references))])
    return ages, list(references)


def field_stars(path):
    stars = json.loads((ENGINE / 'starCatalog.json').read_text(encoding='utf-8'))['stars']
    hip_count = Counter(row[1] for row in stars)
    rows = [row for row in csv_rows(path) if hip_count[int(row['hip'])] == 1]
    sources = Counter(row['source_id'] for row in rows)
    hips = Counter(row['hip'] for row in rows)
    result = []
    for row in rows:
        if sources[row['source_id']] != 1 or hips[row['hip']] != 1:
            continue
        flags = row['flags_flame']
        if flags not in ('00', '10'):
            continue
        mass = float(row['mass_flame'])
        age = float(row['age_flame'] or 0)
        giant = flags == '10'
        if giant and not (1 <= mass <= 2 and age > 1):
            continue
        # FLAME ages have large systematic biases for giants.
        times = [None, None, None]
        if not giant and 0 < age <= 13.8:
            low, high = float(row['age_flame_lower']), float(row['age_flame_upper'])
            if 0 <= low <= age <= high:
                times = [round(x, 3) for x in (age, age - low, high - age)]
        result.append([int(row['hip']), round(mass, 3), round(float(row['radius_flame']), 3),
                       round(float(row['teff_gspphot'])), *times, int(giant)])
    return sorted(result)


def dwarfs(path):
    # Mass and absolute visual magnitude only. Skip narrative below the table.
    result = []
    for line in Path(path).read_text(encoding='utf-8').splitlines():
        if line.startswith('L0V '):
            break
        if re.match(r'^[OBAFGKM]\d(\.\d+)?V\s', line):
            fields = line.split()
            index = 10 * 'OBAFGKM'.index(fields[0][0]) + float(fields[0][1:-1])
            result.append([index, float(fields[-2]), float(fields[7])])
    if not result or result[-1][0] != 69.5:
        raise ValueError('Incomplete dwarf sequence')
    return result


def generate(archive, gaia, sequence):
    hosts, references = planet_hosts(archive)
    hip = field_stars(gaia)
    data = dict(hosts=hosts, references=references, hip=hip, dwarfs=dwarfs(sequence))
    if not hosts or not hip:
        raise ValueError('Missing stellar data')
    output = json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    (ENGINE / 'stellarParameters.json').write_text(output.replace('],[', '],\n[') + '\n', encoding='utf-8')
    print(f'{len(hosts)} host ages, {len(hip)} Gaia stars, {sum(bool(r[4]) for r in hip)} Gaia ages')


if __name__ == '__main__':
    generate(*sys.argv[1:])
