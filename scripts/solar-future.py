"""Build future anchors from the NAIF type-2 DE440 and DE441 part 2 kernels.
Run at repository root with Python 3 and Node 24. See docs/solarFuture.md.
"""
import base64
from datetime import date
import hashlib
import json
from math import cos, sin, radians
import mmap
from pathlib import Path
import random
from struct import unpack_from
from subprocess import check_output
import sys

IDS = [10, 1, 2, 399, 4, 5, 6, 7, 8, 301]
BASE = (date(2026, 1, 1) - date(2000, 1, 1)).days - .5
EPS = radians(84381.448 / 3600)
C, S = cos(EPS), sin(EPS)


class SPK:
    def __init__(self, path, digest):
        with Path(path).open('rb') as f:
            self.data = data = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f'Unexpected SPK file {path}')
        table = (unpack_from('<i', data, 76)[0] - 1) * 1024
        self.segments = {}
        for i in range(int(unpack_from('<d', data, table + 16)[0])):
            _, end, body, parent, frame, kind, lo, hi = unpack_from('<2d6i', data, table + 24 + i * 40)
            assert frame == 1 and kind == 2
            t0, width, length, _ = unpack_from('<4d', data, hi * 8 - 32)
            self.segments[body] = (parent, t0, width, int(length), (lo - 1) * 8)
            self.end = end / 86400 - BASE

    def state(self, body, t):
        parent, t0, width, length, first = self.segments[body]
        i = int((t - t0) // width)
        middle, scale, *coeff = unpack_from(f'<{length}d', self.data, first + 8 * i * length)
        x = (t - middle) / scale
        n = len(coeff) // 3
        p, v = [1, x], [0, 1]
        for _ in range(2, n):
            v.append(2 * (p[-1] + x * v[-1]) - v[-2])
            p.append(2 * x * p[-1] - p[-2])
        result = [sum(c * w for c, w in zip(coeff[k*n:(k+1)*n], weights)) / unit
                  for weights, unit in [(p, 1), (v, scale)] for k in range(3)]
        if parent:
            result = [a + b for a, b in zip(result, self.state(parent, t))]
        return result

    def row(self, day):
        result = []
        for body in IDS:
            vector = self.state(body, (BASE + day) * 86400)
            for i in (0, 3):
                x, y, z = vector[i:i+3]
                result.extend([x, C*z - S*y, -C*y - S*z])
        return result


def kernels():
    return (SPK(sys.argv[1], 'a4ce9bf9b3282becc9f4b2ac3cebe03a2ae7599981aabd7265fd8482fff7c4b5'),
            SPK(sys.argv[2], '3abb17dae2d78dd34880377544aacb54892104a0d4462b322cb9f4454d4887f6'))


def verify(short, long):
    # Draw additional off-grid samples, including both sides of the blend.
    info = json.loads(Path('src/engine/futureAnchors.json').read_text())
    rng = random.Random(902)
    times = []
    for i in range(0, info['count']-1, 16):
        offsets = [.5, 301.5, 711.2, 750.2, 770.5, 791.5, 822, 835, 1454.4, 1583.4]
        offsets += [rng.uniform(.01, 1583.99) for _ in range(28)]
        times.extend(info['first'] + i*info['stride'] + x for x in offsets)
    rows = json.loads(check_output(['node', '--input-type=module', '-e', """
        import { readFileSync } from 'node:fs';
        import { futureState } from './src/engine/solarFuture.ts';
        import { KM_PER_UNIT } from './src/engine/solar.ts';
        const times = JSON.parse(readFileSync(0,'utf8'));
        console.log(JSON.stringify(times.map(day => Array.from({length:10},(_,i) =>
          futureState(i,day).pos.multiplyScalar(KM_PER_UNIT).toArray()
        ))));
    """], input=json.dumps(times).encode()))
    maxima = [0] * 10
    for t, row in zip(times, rows):
        expected = (short if t < short.end else long).row(t)
        for i, pos in enumerate(row):
            dr = sum((pos[k]-expected[6*i+k])**2 for k in range(3))**.5
            maxima[i] = max(dr, maxima[i])
    print(len(times), 'dates. Largest position errors by NAIF ID, km')
    print(dict(zip(IDS, maxima)))
    if max(maxima[:-1]) > 6 or maxima[-1] > 50:
        raise ValueError('Unexpected orbit residuals')


if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[3:] not in ([], ['--verify']):
        sys.exit('Usage: python3 scripts/solar-future.py de440.bsp de441_part-2.bsp [--verify]')
    short, long = kernels()
    if '--verify' in sys.argv[3:]:
        verify(short, long)
        sys.exit(0)
    # Match the last displayed frame, including the engine's alignment
    # to the Sun. Avoid importing solarCenter, which needs this output.
    first, seed = json.loads(check_output(['node', '--input-type=module', '-e', """
        import { readFileSync } from 'node:fs';
        import { Vector3 } from 'three';
        import { PlanetCalendar, MAX_DAY } from './src/engine/calendar.ts';
        import { solarBodies, KM_PER_UNIT, SPEED_KMS } from './src/engine/solar.ts';
        import { sunState } from './src/engine/sunEphemeris.ts';
        const b = solarBodies().map(p=>({...p,acc:new Vector3()}));
        new PlanetCalendar(readFileSync('src/engine/planetEpochs.bin')).set(b,MAX_DAY);
        const sun=sunState(MAX_DAY), dp=sun.pos.sub(b[0].pos), dv=sun.vel.sub(b[0].vel);
        console.log(JSON.stringify([MAX_DAY,b.flatMap(p=>[
          ...p.pos.add(dp).multiplyScalar(KM_PER_UNIT).toArray(),...p.vel.add(dv).multiplyScalar(SPEED_KMS).toArray()
        ])]));
    """]))
    # Signed 40-bit fixed point, chosen separately for each body's range.
    # Store the Moon relative to Earth to preserve the short orbit.
    pos = [18, 12, 12, 11, 11, 9, 8, 7, 6, 20]
    vel = [44, 33, 33, 34, 34, 35, 35, 36, 36, 38]
    stride = 1584
    count = 1
    data = bytearray()
    while (day := first + count * stride) < long.end:
        row = (short if day < short.end else long).row(day)
        for i, x in enumerate(row):
            if i >= 54:
                x -= row[i - 36]
            bits = (pos if i % 6 < 3 else vel)[i // 6]
            data.extend(round(x * 2**bits).to_bytes(5, 'little', signed=True))
        count += 1
    output = dict(first=first, stride=stride, count=count, seed=seed, pos=pos, vel=vel,
                  data=base64.b64encode(data).decode())
    Path('src/engine/futureAnchors.json').write_text(json.dumps(output, separators=(',', ':')) + '\n')
    print(count, 'records including the handoff,', len(data), 'bytes')
