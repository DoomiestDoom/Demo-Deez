"""Fit the offline satellite ephemeris. See docs/major-moons.md for usage.

JPL Type 2 SPK, geometric XYZ position, J2000 equatorial, TDB seconds.
https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html#Type%202
"""
from argparse import ArgumentParser
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
from struct import unpack_from
from time import sleep
from urllib.request import Request, urlopen

import numpy as np

kernels = {
    'mar099': [401, 402],
    'jup365': [501, 502, 503, 504, 505, 514, 515, 516],
    'jup347': [506],
    'sat441l': [601, 602, 603, 604, 605, 606, 607, 608, 609, 612, 613, 614, 632, 634],
    'ura184': [701, 702, 703, 704, 705],
    'nep098': [801, 803, 804, 805, 806, 807, 808],
}

# Sampling rate (per day) resolves the dominant harmonics, even for fast
# satellites such as Phobos. Retain weaker terms for the major contributors
# to the barycenter. Each threshold below is a Fourier amplitude in km.
rates = {
    401: 32, 402: 12, 501: 8, 502: 8, 503: 6, 505: 16, 514: 16, 515: 32, 516: 32,
    601: 16, 602: 10, 603: 8, 604: 6, 612: 8, 613: 8, 614: 8, 632: 8, 634: 8,
    701: 8, 702: 6, 705: 8, 803: 32, 804: 32, 805: 32, 806: 24, 807: 16, 808: 12,
}
cutoffs = {
    401: .0002, 402: .0002, 501: .0005, 502: .0005, 503: .0005, 504: .0005,
    505: .005, 506: .05, 514: .005, 515: .005, 516: .005, 606: .0005,
    607: .02, 608: .002, 609: .01, 612: .02, 613: .02, 614: .02, 632: .02, 634: .02,
    801: .0002, 803: .005, 804: .005, 805: .005, 806: .005, 807: .005, 808: .002,
}
cache: Path
source_hashes = {}
span = 144000  # days centered on J2000, with a smooth taper outside 1850-2149
epoch = date(2026, 1, 1)
base = (epoch - date(2000, 1, 1)).days - 0.5
first = (date(1850, 1, 1) - epoch).days
end = (date(2150, 1, 1) - epoch).days
angle = np.deg2rad(84381.448 / 3600)
c, s = np.cos(angle), np.sin(angle)
ecliptic = np.array([[1, 0, 0], [0, -s, -c], [0, c, -s]])


def download(key, offset, length):
    # Cache only the used records, never the multi-GB full-system kernels.
    path = cache / f'{key}.{offset}.{length}'
    if path.exists() and path.stat().st_size == length:
        return path.read_bytes()
    url = f'https://ssd.jpl.nasa.gov/ftp/eph/satellites/bsp/{key}.bsp'
    request = Request(url, headers={'Range': f'bytes={offset}-{offset + length - 1}'})
    for attempt in range(4):
        try:
            with urlopen(request, timeout=60) as response:
                assert response.status == 206
                data = response.read(length + 1)
                assert len(data) == length
                path.write_bytes(data)
                return data
        except OSError:
            if attempt == 3:
                raise
            sleep(2**attempt)


def segments(key, ids):
    def read(offset, length):
        data = download(key, offset, length)
        source_hashes[key, offset, length] = sha256(data).digest()
        return data

    # The first 250 kB include the DAF header, comments and first summary.
    data = read(0, 250001)
    assert data[:7] == b'DAF/SPK'
    fmt = {b'LTL-IEEE': '<', b'BIG-IEEE': '>'}[data[88:96]]
    rec = unpack_from(fmt + 'i', data, 76)[0]
    result = {id: [] for id in ids}
    while rec:
        off = (int(rec) - 1) * 1024
        if off + 1024 > len(data):
            data = read(off, 1024)
            off = 0
        rec, _, count = unpack_from(fmt + '3d', data, off)
        for j in range(int(count)):
            _, _, body, center, frame, kind, lo, hi = unpack_from(fmt + '2d6i', data, off + 24 + j * 40)
            if body not in result:
                continue
            assert frame == 1 and kind == 2 and center == body // 100
            t, width, length, n = map(int, unpack_from(fmt + '4d', read(hi * 8 - 32, 32)))
            i0 = max(0, (-span * 43200 - t) // width)
            i1 = min(n, (span * 43200 - t) // width + 1)
            if i1 <= i0:
                continue
            raw = read((lo - 1 + i0 * length) * 8, (i1 - i0) * length * 8)
            rows = np.frombuffer(raw, fmt + 'f8').reshape(-1, length)
            result[body].append((t + i0 * width, width, rows))
    return result


def position(records, days):
    times = (base + days) * 86400
    out = np.full((len(days), 3), np.nan)
    for t, width, rows in records:
        index = ((times - t) // width).astype(int)
        keep = np.flatnonzero((index >= 0) & (index < len(rows)))
        for batch in np.array_split(keep, len(keep) // 20000 + 1):
            r = rows[index[batch]]
            u = (times[batch] - r[:, 0]) / r[:, 1]
            coef = r[:, 2:].reshape(len(r), 3, (r.shape[1] - 2) // 3)
            out[batch] = np.polynomial.chebyshev.chebval(u[:, None], coef.transpose(2, 0, 1), tensor=False)
    assert np.isfinite(out).all()
    return out @ ecliptic


def encode(signal, cutoff, scale, real=False):
    size = len(signal)
    # The first sample is at -span/2 from J2000. Shift the phase origin to
    # the simulation's TDB epoch. Fold the real signal's negative terms.
    spectrum = np.fft.fft(np.roll(signal, -int((span / 2 + base) * size / span))) / size
    if real:
        spectrum[size // 2:] = 0
        spectrum[1:size // 2] *= 2
    ids = np.flatnonzero(abs(spectrum) >= cutoff)
    freq = np.where(ids < size // 2, ids, ids - size)
    values = spectrum[ids] * scale
    terms = np.rint(np.column_stack([freq, values.real, values.imag])).astype(np.int64)
    assert np.max(abs(terms)) < 2**53
    # Validate the quantized fit halfway between the fitting samples.
    check = np.zeros(size, dtype=complex)
    coeff = (terms[:, 1] + 1j * terms[:, 2]) / scale
    check[ids] = coeff * np.exp(1j * np.pi * freq / size)
    expected = np.fft.ifft(check) * size
    # Delta-encode frequencies. Most are consecutive.
    terms[:, 0] = np.diff(freq, prepend=0)
    return terms.flatten().tolist(), expected, coeff.sum()


def fit(records, body):
    planet = records[body // 100 * 100 + 99]
    moon = records[body]
    rate = rates.get(body, 4)
    cutoff = cutoffs.get(body, .001)
    scale = round(128 / cutoff)
    size = span * rate
    days = np.arange(size) / rate - span / 2 - base
    # A wide smooth taper lies entirely outside the supported dates.
    edge = span / 2 - abs(days + base)
    weight = 0.5 - 0.5 * np.cos(np.pi * np.minimum(1, edge / 16000))
    for _ in range(2):
        weight = weight**2 * (3 - 2 * weight)
    assert np.all(weight[(days >= first) & (days <= end)] == 1)
    r = position(moon, days) - position(planet, days)
    epoch_vector = r[int((span / 2 + base) * rate)]
    # Orient the fitting frame along the plane of least vertical variance.
    _, axes = np.linalg.eigh(r.T @ r)
    axes = axes.T[::-1]
    u, v, h = (r @ axes.T).T
    plane, xy, xy0 = encode((u + 1j * v) * weight, cutoff, scale)
    pole, z, z0 = encode(h * weight, cutoff, scale, real=True)
    offset = np.array([xy0.real, xy0.imag, z0.real]) @ axes - epoch_vector
    # Check one position per day, with rotating subsample phase.
    ids = np.arange(first, end) * rate + np.arange(end - first) % rate
    check = (ids + 0.5) / rate
    approx = np.column_stack([xy[ids].real, xy[ids].imag, z[ids].real]) @ axes
    exact = position(moon, check) - position(planet, check)
    errors = np.linalg.norm(approx - exact, axis=1)
    print(body, 'terms', (len(plane) + len(pole)) // 3, 'km max %.5f rms %.5f epoch %.6f' %
          (errors.max(), np.sqrt(np.mean(errors**2)), np.linalg.norm(offset)), flush=True)
    limit = 0.5 if cutoff <= .002 else 10
    assert errors.max() < limit and np.linalg.norm(offset) < limit
    return dict(id=body, axes=axes.tolist(), scale=scale, plane=plane, pole=pole)


def run(key):
    ids = kernels[key]
    parent = ids[0] // 100 * 100 + 99
    # JUP347 supplies Himalia relative to the system, with Jupiter itself
    # from JUP365. Process the large Neptune files one satellite at a time.
    planets = segments('jup365' if key == 'jup347' else key, [parent])
    if key == 'nep098':
        return [fit(planets | segments(key, [body]), body) for body in ids]
    records = planets | segments(key, ids)
    return [fit(records, body) for body in ids]


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='directory for about 5.5 GB of JPL SPK file ranges')
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    systems = [run(key) for key in kernels]
    # Pin the source bytes without requiring downloads of complete kernels.
    digest = sha256(b''.join(source_hashes[k] for k in sorted(source_hashes))).hexdigest()
    if digest != "6a9244a8223b32dd60f6a935fbbbf5638171b09bbd1e5b9a346843f199ddf901":
        raise ValueError("JPL source data differ from the validated SPK records")
    data = dict(first=first, end=end, span=span, series=sum(systems, []))
    path = Path('src/engine/majorMoonSeries.json')
    path.write_text(json.dumps(data, separators=(',', ':')) + '\n')
