"""Extract JPL DE440s Sun coefficients. See docs/sun-ephemeris.md.

Usage: python3 scripts/sun-ephemeris.py /path/to/de440s.bsp
"""
import json
from pathlib import Path
from runpy import run_path
from struct import unpack_from

# Share the kernel hash check, segment parser, time origin and J2000
# obliquity with the script that builds the planetary calendar.
spk = run_path(str(Path(__file__).with_name('planet-epochs.py')))
parent, start, width, length, count, offset = spk['segments'][10]
assert parent == 0 and length == 35
first = int(start / 86400 - spk['base'])
span = int(width / 86400)
terms = (length - 2) // 3
c, s = spk['c'], spk['s']
scale = 10**9  # micrometres per km
coefficients = []
for i in range(count):
    middle, radius, *xyz = unpack_from(f'<{length}d', spk['kernel'], offset + i * length * 8)
    assert middle == start + (i + 0.5) * width and radius == width / 2
    # Rotate the coefficients once into the scene's ecliptic X, Z, -Y
    # axes. The same fixed rotation applies to every polynomial term.
    for x, y, z in zip(xyz[:terms], xyz[terms:2 * terms], xyz[2 * terms:]):
        coefficients.extend(round(v * scale) for v in (x, c * z - s * y, -s * z - c * y))

assert max(map(abs, coefficients)) < 2**53
data = dict(first=first, span=span, terms=terms, scale=scale, coefficients=coefficients)
out = Path('src/engine/sunSeries.json')
out.write_text(json.dumps(data, separators=(',', ':')) + '\n')
print(out, count, 'records,', out.stat().st_size, 'bytes')
