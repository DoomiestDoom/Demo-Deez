"""Build compact single-star tracks for Orbitona. Python 3, standard library only.

Download the two original files listed below. Run
python3 scripts/stellar-tracks.py MIST_v2.5_feh_p000_afe_p0_vvcrit0.0_EEPS.txz BHAC15_tracks+structure

https://mist.science/data/tarballs_v2.5/eeps/MIST_v2.5_feh_p000_afe_p0_vvcrit0.0_EEPS.txz
https://perso.ens-lyon.fr/isabelle.baraffe/BHAC15dir/BHAC15_tracks+structure

See docs/stellar-tracks.md for references and assumptions.
"""
from base64 import b64encode
from hashlib import sha256
import json
from math import log10
from pathlib import Path
from struct import pack
from sys import argv
import tarfile

MIST_HASH = '8ea4c859cddbaff27d457540bcb8745043c43270a5104a04e4a957ec207fb800'
BHAC_HASH = 'b95474c5d4284373a2fed3f06d969a44bcd925ac0e5b226cc0235acb7e068d2a'


def validate(rows, points):
    """Check the packed precision and time interpolator at all supplied ages."""
    i = 0
    for _, age, mass, radius, luminosity, _, temperature in rows:
        while points[i + 1][1] < age:
            i += 1
        a, b = points[i:i + 2]
        u = (age - a[1]) / (b[1] - a[1])
        x, r, l = [(a[j] + u * (b[j] - a[j])) / scale for j, scale in [(2, 1e7), (3, 1e5), (4, 1e5)]]
        assert abs(10 ** (x - mass) - 1) < .0012
        assert abs(10 ** (r - radius) - 1) < .007
        assert abs(10 ** (l - luminosity) - 1) < .014
        assert abs(5772 * 10 ** ((l - 2 * r) / 4) / temperature - 1) < .01


def simplify(rows, keep):
    """Bound linear reconstruction errors at every source age on each stored track.

    Columns: knot number, Gyr, log10(M/Minit), log10(R), log10(L), phase, Teff.
    Always retain phase boundaries and geometric extrema used by the orbit view.
    """
    keep.update([0, len(rows) - 1])
    for i, row in enumerate(rows):
        if i and row[5] != rows[i - 1][5]:
            keep.add(i)
    for col in (3, 4):
        keep.add(max(range(len(rows)), key=lambda i: rows[i][col]))
    knots = sorted(keep)
    pending = list(zip(knots, knots[1:]))
    while pending:
        left, right = pending.pop()
        a, b = rows[left], rows[right]
        worst, split = 1, None
        for i in range(left + 1, right):
            p = rows[i]
            f = (p[1] - a[1]) / (b[1] - a[1])
            # Log tolerances correspond to ~0.12%, 0.7% and 1.4%.
            err = max(abs(p[j] - (a[j] + f * (b[j] - a[j]))) / tol
                      for j, tol in [(2, .0005), (3, .003), (4, .006)])
            if err > worst:
                worst, split = err, i
        if split is not None:
            keep.add(split)
            pending.extend([(left, split), (split, right)])
    # Preserve sub-year intervals in post-AGB and late-burning models.
    points = [[k, age, round(m * 1e7), round(r * 1e5), round(l * 1e5), phase]
              for k, age, m, r, l, phase, _ in (rows[i] for i in sorted(keep))]
    assert all(a[1] < b[1] and a[2] >= b[2] for a, b in zip(points, points[1:]))
    validate(rows, points)
    return points


def mist(lines, mass):
    columns = lines[11].split()[1:]
    names = ['star_age', 'star_mass', 'log_R', 'log_L', 'phase', 'log_Teff']
    indices = [columns.index(name.encode()) for name in names]
    landmarks = {int(i) - 1 for i in lines[8].split()[2:]}
    landmarks.update(range(201, 454, 20))
    rows = []
    for eep, line in enumerate(lines[12:], 1):
        fields = line.split()
        age, m, r, l, phase, teff = (float(fields[j]) for j in indices)
        # MIST assigns phase 6 to both post-AGB and the cooling sequence.
        # Its final flag is a sentinel. Use the v2.5 WD-start landmark instead.
        if eep >= 1420:
            phase = 7
        elif len(lines) - 12 == 454 and eep == 454:
            phase = 0
        elif mass >= 700 and phase != 9:
            phase = {2: 10, 4: 11, 5: 11}.get(phase, phase)
        rows.append([eep, age / 1e9, log10(m * 100 / mass), r, l, int(phase), 10 ** teff])
    return simplify(rows, landmarks)


def bhac(lines, mass):
    data = [list(map(float, line.split()[:6])) for line in lines
            if line.startswith(f' {mass / 100:.3f} ')]
    # BHAC15 supplies no phase flags. Mark the end of contraction when
    # luminosity has settled to within 1% of its late-time minimum.
    limit = min(p[3] for p in data) + log10(1.01)
    settled = next(i for i, p in enumerate(data) if p[3] <= limit)
    rows = []
    for i, (_, t, teff, l, _, r) in enumerate(data):
        # Align the two segments at the contraction/plateau boundary.
        k = round(1000 * i / settled) if i <= settled else (
            1000 + round(1000 * (i - settled) / (len(data) - 1 - settled)))
        rows.append([k, 10 ** (t - 9), 0, log10(r), l, -1 if i < settled else 0, teff])
    return simplify(rows, {settled})


def encode(samples):
    # Store each mass independently for on-demand decoding. Transpose the
    # 23-byte records so the high bytes of successive ages, etc. compress well.
    rows = [pack('<diiiHb', age, m, r, l, k, phase) for k, age, m, r, l, phase in samples]
    return b64encode(b''.join(bytes(column) for column in zip(*rows))).decode('ascii')


def generate(mist_path, bhac_path):
    if sha256(mist_path.read_bytes()).hexdigest() != MIST_HASH:
        raise ValueError('Expected MIST v2.5 non-rotating, solar composition')
    if sha256(bhac_path.read_bytes()).hexdigest() != BHAC_HASH:
        raise ValueError('Expected original BHAC15_tracks+structure')
    tracks = {}
    with tarfile.open(mist_path, 'r|xz') as archive:
        for entry in archive:
            if entry.name.endswith('M.track.eep'):
                mass = int(Path(entry.name).name[:5])
                tracks[mass] = mist(archive.extractfile(entry).read().splitlines(), mass)
    assert len(tracks) == 171 and min(tracks) == 10 and max(tracks) == 30000
    lines = bhac_path.read_text().splitlines()
    grids = {'MIST': {m: encode(t) for m, t in tracks.items()},
             'BHAC15': {m: encode(bhac(lines, m)) for m in [8, 9, 10]}}
    out = Path(__file__).resolve().parents[1] / 'src/engine/stellarGrid.json'
    out.write_text(json.dumps(grids, sort_keys=True, indent=2) + '\n')
    print(sum(len(track) for track in tracks.values()), 'MIST samples,', out.stat().st_size, 'total bytes')


if __name__ == '__main__':
    generate(Path(argv[1]), Path(argv[2]))
