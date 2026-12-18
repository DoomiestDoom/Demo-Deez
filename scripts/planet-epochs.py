"""Sample the official NAIF DE440s type-2 SPK kernel, using Python 3 only.

Usage: python3 scripts/planet-epochs.py /path/to/de440s.bsp
https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp
https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html#Type%202
"""
from datetime import date
from hashlib import sha256
from math import cos, sin, radians
from pathlib import Path
from struct import pack, unpack_from
from sys import argv

kernel = Path(argv[1]).read_bytes()
if sha256(kernel).hexdigest() != 'c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2':
    raise ValueError('Expected the original little-endian JPL DE440s kernel')
start = (unpack_from('<i', kernel, 76)[0] - 1) * 1024
segments = {}
for i in range(int(unpack_from('<d', kernel, start + 16)[0])):
    _, _, body, parent, frame, kind, lo, hi = unpack_from('<2d6i', kernel, start + 24 + i * 40)
    assert kind == 2 and frame == 1
    t0, width, length, count = unpack_from('<4d', kernel, hi * 8 - 32)
    segments[body] = (parent, t0, width, int(length), int(count), (lo - 1) * 8)


def state(body, t):
    parent, t0, width, length, count, first = segments[body]
    i = int((t - t0) // width)
    assert 0 <= i < count
    middle, radius, *values = unpack_from(f'<{length}d', kernel, first + 8 * i * length)
    x = (t - middle) / radius
    n = len(values) // 3
    # Chebyshev polynomials and their derivatives on [-1,1].
    p, v = [1, x], [0, 1]
    for _ in range(2, n):
        v.append(2 * p[-1] + 2 * x * v[-1] - v[-2])
        p.append(2 * x * p[-1] - p[-2])
    result = [sum(c * w for c, w in zip(values[k*n:(k+1)*n], weights)) / scale
              for weights, scale in [(p, 1), (v, radius)] for k in range(3)]
    if parent:
        result = [a + b for a, b in zip(result, state(parent, t))]
    return result


obliquity = radians(84381.448 / 3600)
c, s = cos(obliquity), sin(obliquity)
base = (date(2026, 1, 1) - date(2000, 1, 1)).days - 0.5


def ecliptic(body, day):
    result = state(body, (base + day) * 86400)
    for i in (1, 4):
        y, z = result[i:i+2]
        result[i:i+2] = (c * y + s * z, c * z - s * y)
    return result


# First/last sampled day, stride in TDB days, body count. Follow solarData.ts
# order, in km and km/s, barycentric J2000 ecliptic coordinates.
if __name__ == '__main__':
    ids = [10, 1, 2, 399, 4, 5, 6, 7, 8, 301]
    stride = 64
    days = [i * stride for i in range(-1100, 800)
            if segments[1][1] <= (base + stride * i) * 86400 < 4735368000]
    with Path('src/engine/planetEpochs.bin').open('wb') as output:
        output.write(pack('<4i', days[0], days[-1], stride, len(ids)))
        for day in days:
            for body in ids:
                output.write(pack('<6d', *ecliptic(body, day)))
    print(days[0], days[-1], len(days), ecliptic(399, 0))
