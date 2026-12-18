"""Build the offline Pluto ephemeris from the original JPL NAIF kernel.

python3 scripts/pluto-series.py /path/to/plu060.bsp   (requires NumPy)
https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/plu060.bsp
https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/plu060.cmt
https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html#Type%202

The SPK contains PLU060 (relative to system 9) and DE440 (9, 10 relative
to the solar system barycenter). Fit a sparse Fourier series to each path.
Only the unwindowed interior is used. Validate between the fitting samples.
"""
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
from struct import unpack_from
from sys import argv

import numpy as np

raw = Path(argv[1]).read_bytes()
if sha256(raw).hexdigest() != 'dfbb102491a26ed41ae08ca3f8963f22f0219df1d8f265ab87b9ad825a826fc6':
    raise ValueError('Expected the original little-endian JPL PLU060 kernel')

start = (unpack_from('<i', raw, 76)[0] - 1) * 1024
segments = {}
for i in range(int(unpack_from('<d', raw, start + 16)[0])):
    _, _, body, parent, frame, kind, lo, hi = unpack_from('<2d6i', raw, start + 24 + i * 40)
    assert kind == 2 and frame == 1
    t0, width, length, count = map(int, unpack_from('<4d', raw, hi * 8 - 32))
    records = np.frombuffer(raw, '<f8', count * length, (lo - 1) * 8).reshape(count, length)
    segments.setdefault(body, []).append((parent, t0, width, records))

epoch = date(2026, 1, 1)
base = (epoch - date(2000, 1, 1)).days - 0.5
first = (date(1850, 1, 1) - epoch).days
end = (date(2150, 1, 1) - epoch).days
angle = np.deg2rad(84381.448 / 3600)
c, s = np.cos(angle), np.sin(angle)


def position(body, days):
    # SPK type 2. Pluto's satellite solutions split at 2013-01-01 TDB.
    times = (base + days) * 86400
    out = np.full((len(days), 3), np.nan)
    for parent, t0, width, records in segments[body]:
        assert parent == (0 if body in (9, 10) else 9)
        index = ((times - t0) // width).astype(int)
        keep = (index >= 0) & (index < len(records))
        # Limit the peak memory when evaluating hundreds of thousands of points.
        for ids in np.array_split(np.flatnonzero(keep), 10):
            rows = records[index[ids]]
            u = (times[ids] - rows[:, 0]) / rows[:, 1]
            coef = rows[:, 2:].reshape(len(rows), 3, (rows.shape[1] - 2) // 3)
            out[ids] = np.polynomial.chebyshev.chebval(u[:, None], coef.transpose(2, 0, 1), tensor=False)
    assert np.isfinite(out).all()
    # Equatorial J2000 to ecliptic J2000, then [X, Z, -Y] for Three.js.
    return out @ np.array([[1, 0, 0], [0, -s, -c], [0, c, -s]])


# In each orthonormal frame the first two components form one complex series
# and the last a real series. Orient the local frame along Charon's average
# angular momentum to minimize the number of significant out-of-plane terms.
z = np.array([-0.67804237, -0.38896030, -0.62367333])
z /= np.linalg.norm(z)
x = np.array([1., 0., 0.]) - z[0] * z
x /= np.linalg.norm(x)
axes = np.array([x, np.cross(z, x), z])
sun_axes = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]])

span = 144000
rate = 4  # samples per TDB day
size = span * rate
days = np.arange(size) / rate - span / 2 - base
# Smoothly taper only the extra 1800s/2100s data. The entire supported
# calendar has weight exactly one, including the first and last days.
edge = span / 2 - abs(days + base)
weight = 0.5 - 0.5 * np.cos(np.pi * np.minimum(1, edge / 16000))
for _ in range(2):
    weight = weight**2 * (3 - 2 * weight)
assert np.all(weight[(days >= first) & (days <= end)] == 1)
zero = int(-days[0] * rate)
# Validation dates interleaved with the input samples at three-hour offsets.
test_days = np.arange(first, end, 1 / rate) + 0.5 / rate


def encode(signal, cutoff, scale, real=False):
    # Phase is measured from the application's epoch, never the window edge.
    spectrum = np.fft.fft(np.roll(signal * weight, -zero)) / size
    if real:
        # Fold the conjugate pair of each positive frequency into one term.
        assert abs(spectrum[size // 2]) < cutoff
        spectrum[size // 2:] = 0
        spectrum[1:size // 2] *= 2
    ids = np.flatnonzero(abs(spectrum) >= cutoff)
    freq = np.where(ids < size // 2, ids, ids - size)
    values = spectrum[ids] * scale
    terms = np.rint(np.column_stack([freq, values.real, values.imag])).astype(np.int64)
    assert np.max(abs(terms)) < 2**53
    # Check the actual quantized series, reconstructing halfway between samples.
    check = np.zeros(size, dtype=complex)
    check[ids] = (terms[:, 1] + 1j * terms[:, 2]) / scale * np.exp(1j * np.pi * freq / size)
    expected = np.fft.ifft(check) * size
    return terms.flatten().tolist(), expected[(test_days * rate - 0.5).astype(int)]


data = dict(first=first, end=end, span=span, axes=axes.tolist(), sunAxes=sun_axes.tolist(), series=[])
# GM values in km^3/s^2 from the PLU060 file comments. Store the five moon
# series only. Recover Pluto by enforcing the six-body center of mass.
gm = {999: 869.3261226311508, 901: 106.1011388236118, 902: 0.001496176095836919,
      903: 0.002007962473606101, 904: 6.038450780269370e-5, 905: 4.045391585487917e-5}
data['plutoGM'] = gm[999]
pluto = np.zeros((len(test_days), 3))


def validate(body, approx, exact, limit):
    error = np.linalg.norm(approx - exact, axis=1)
    print(body, 'max km', error.max(), 'rms km', np.sqrt(np.mean(error**2)))
    assert error.max() < limit


for body in [9, 901, 902, 903, 904, 905]:
    r = position(body, days)
    expected = position(body, test_days)
    if body == 9:
        r -= position(10, days)
        expected -= position(10, test_days)
    frame = sun_axes if body == 9 else axes
    cutoff, scale = (0.00001, 1000000) if body in (9, 901) else (0.003, 10000)
    u, v, h = (r @ frame.T).T
    plane, xy = encode(u + 1j * v, cutoff, scale)
    pole, z = encode(h, cutoff, scale, real=True)
    approx = np.column_stack([xy.real, xy.imag, z.real]) @ frame
    validate(body, approx, expected, 0.001 if body in (9, 901) else 1)
    if body != 9:
        pluto -= approx * (gm[body] / gm[999])
    data['series'].append(dict(id=body, gm=gm.get(body, 0), scale=scale, plane=plane, pole=pole))
validate(999, pluto, position(999, test_days), 0.001)
target = Path('src/engine/plutoSeries.json')
target.write_text(json.dumps(data, separators=(',', ':')) + '\n')
print(len(test_days), 'validation dates;', target.stat().st_size, 'bytes')
