"""Regenerate the offline planetary moon catalog with Python 3.10+.

Queries are serial. For the large SPK files only the required byte ranges
are read, following JPL's DAF and Type 2 SPK format specifications.
https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/daf.html
https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html
"""

import collections
import html
import json
import math
import re
import struct
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

JPL = "https://ssd.jpl.nasa.gov"
BSP = JPL + "/ftp/eph/satellites/bsp/"
DAY = 86400
AU = 149597870.7
TDB = (2461041.5 - 2451545.0) * DAY
PLANETS = {"Mars": 4, "Jupiter": 5, "Saturn": 6, "Uranus": 7, "Neptune": 8}


def download(url, ranges=()):
    headers = {}
    if ranges:
        headers["Range"] = "bytes=" + ",".join(f"{off}-{off + size - 1}" for off, size in ranges)
    with urlopen(Request(url, headers=headers), timeout=30) as response:
        if ranges and response.status != 206:
            raise ValueError(f"No range support for {url}")
        data = response.read(4_000_000)
        if len(data) >= 4_000_000:
            raise ValueError(f"Unexpectedly large response from {url}")
    return data


def blocks(url, ranges):
    # Work in byte offsets and lengths. JPL supports multipart byte ranges.
    result = {}
    requested = sorted(set(ranges))
    for i in range(0, len(requested), 64):
        batch = requested[i : i + 64]
        blob = download(url, batch)
        if len(batch) == 1:
            result[batch[0]] = blob
        else:
            for match in re.finditer(rb"Content-Range: bytes (\d+)-(\d+)/\d+\r\n\r\n", blob):
                off, end = map(int, match.groups())
                size = end + 1 - off
                result[off, size] = blob[match.end() : match.end() + size]
        assert all(len(result[key]) == key[1] for key in batch)
    return result


def rows(file):
    raw = download(JPL + "/sats/" + file).decode()
    data = raw.split("<tbody>")[1].split("</tbody>")[0]
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", data, re.DOTALL):
        yield [
            html.unescape(re.sub("<[^>]+>", "", v)).strip()
            for v in re.findall(r"<td[^>]*>(.*?)</td>", row, re.DOTALL)
        ]


def kernel(key):
    return BSP + ("sat441l" if key == "SAT441" else key.lower()) + ".bsp"


def segments(url):
    def read(off):
        return blocks(url, [(off, 1024)])[off, 1024]

    header = read(0)
    assert header[:7] == b"DAF/SPK"
    fmt = {b"LTL-IEEE": "<", b"BIG-IEEE": ">"}[header[88:96]]
    (rec,) = struct.unpack_from(fmt + "i", header, 76)
    result = {}
    while rec:
        raw = read((rec - 1) * 1024)
        nxt, _, count = struct.unpack_from(fmt + "3d", raw)
        for i in range(int(count)):
            t1, t2, code, center, frame, kind, start, stop = struct.unpack_from(
                fmt + "2d6i", raw, 24 + i * 40
            )
            if t1 <= TDB <= t2:
                result[code] = (center, frame, kind, start, stop)
        rec = int(nxt)
    return fmt, result


def groups():
    by_key = collections.defaultdict(dict)
    for row in rows("elem/"):
        # Puck is present in both URA182 and URA184. Use the newer solution.
        if row[1] in PLANETS and not (row[3] == "715" and row[4] == "URA182"):
            by_key[row[4]][int(row[3])] = row
    return by_key


def eval_cheby(data, et):
    # SPK Type 2: Chebyshev polynomials for position with derivative for velocity.
    mid, radius, *coefs = data
    x = (et - mid) / radius
    assert abs(x) <= 1.0000000001
    width = len(coefs) // 3
    t, dt = [1, x], [0, 1]
    while len(t) < width:
        t.append(2 * x * t[-1] - t[-2])
        dt.append(2 * t[-2] + 2 * x * dt[-1] - dt[-2])
    return [
        sum(a * b for a, b in zip(weights, coefs[i : i + width])) / scale
        for weights, scale in ((t, 1), (dt, radius))
        for i in range(0, len(coefs), width)
    ]


def sample(url, ids, epochs):
    fmt, entries = segments(url)
    # One-based DAF words, converted to byte offsets.
    trailers = {code: (8 * (entries[code][4] - 4), 32) for code in ids}
    table = blocks(url, trailers.values())
    queries = {}
    for code, offset in trailers.items():
        center, frame, kind, start, end = entries[code]
        assert frame == 1 and kind == 2 and center == int(str(code)[0])
        initial, step, size, n = struct.unpack(fmt + "4d", table[offset])
        size = int(size)
        assert start - 1 + size * n + 4 == end and (size - 2) % 3 == 0
        for days in epochs:
            i = math.floor((TDB + days * DAY - initial) / step)
            assert 0 <= i < n, (url, code, initial, step * n, days)
            queries[code, days] = 8 * (start - 1 + i * size), 8 * size
    data = blocks(url, queries.values())
    return {
        key: eval_cheby(
            struct.unpack(fmt + str(span[1] // 8) + "d", data[span]), TDB + key[1] * DAY
        )
        for key, span in queries.items()
    }


def kernel_samples(catalog):
    results = {}
    for key, items in catalog.items():
        if key in ("SAT415", "SAT480"):
            continue
        first = next(iter(items.values()))
        code = PLANETS[first[1]] * 100 + 99
        epochs = (0,) if first[5] == "ecliptic" else (0, 20, 280, 2400)
        ids = list(items)
        if key in ("MAR099", "JUP365", "SAT441", "URA182", "NEP098"):
            ids.append(code)
        print(key, len(ids), flush=True)
        results.update(sample(kernel(key), ids, epochs))
    return results


def horizons(code, parent, epochs):
    params = {
        "COMMAND": code,
        "CENTER": f"500@{parent}",
        "OBJ_DATA": "NO",
        "EPHEM_TYPE": "VECTORS",
        "REF_SYSTEM": "ICRF",
        "REF_PLANE": "ECLIPTIC",
        "OUT_UNITS": "KM-S",
        "VEC_CORR": "NONE",
        "VEC_TABLE": "2",
        "CSV_FORMAT": "YES",
        "TIME_TYPE": "TDB",
    }
    params["TLIST"] = "','".join(str(2461041.5 + day) for day in epochs)
    url = (
        JPL + "/api/horizons.api?format=json&" + urlencode({k: f"'{v}'" for k, v in params.items()})
    )
    response = json.loads(download(url))
    if "error" in response:
        raise ValueError(response["error"])
    text = response["result"]
    assert f"({parent})" in text and f"({code})" in text
    rows = text.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()
    states = {}
    for day, row in zip(epochs, rows, strict=True):
        cols = row.split(",")
        assert float(cols[0]) == 2461041.5 + day
        states[day] = list(map(float, cols[2:8]))
    return states


def sub(a, b):
    return [x - y for x, y in zip(a, b)]


def ecliptic(state):
    a = -math.radians(84381.448 / 3600)
    c, s = math.cos(a), math.sin(a)

    def rotate(x, y, z):
        return [x, y * c - z * s, y * s + z * c]

    return rotate(*state[:3]) + rotate(*state[3:])


def states(catalog):
    samples = kernel_samples(catalog)
    values = {}
    for key, items in catalog.items():
        for code, row in items.items():
            parent = PLANETS[row[1]] * 100 + 99
            epochs = (0,) if row[5] == "ecliptic" else (0, 20, 280, 2400)
            if code == 635:
                continue
            if key in ("SAT415", "SAT480"):
                print("horizons", code, flush=True)
                values[code] = horizons(code, parent, epochs)
            else:
                values[code] = {
                    d: ecliptic(sub(samples[code, d], samples[parent, d])) for d in epochs
                }
    return values


def name_of(text):
    # Two spelling discrepancies between JPL's element and discovery catalogs.
    if text == "Magaclite":
        return "Megaclite"
    if text == "Philophrosyn":
        return "Philophrosyne"
    return re.sub(r"^S(\d{4})_([SJNU])_?(\d+)$", r"S/\1 \2 \3", text)


def normalize(text):
    return re.sub("[^a-z0-9]", "", text.lower()).replace("s0", "s")


def diameters():
    # Sheppard's survey tables, "Size" column gives estimated diameter in km.
    estimates = {}
    for planet in ("jupiter", "saturn", "uranus", "neptune"):
        raw = download(
            "https://sites.google.com/carnegiescience.edu/sheppard/moons/" + planet + "moons"
        ).decode()
        for line in re.findall(
            "<font[^>]*>(.*?)</font>", html.unescape(raw), re.DOTALL | re.IGNORECASE
        ):
            line = re.sub("<[^>]+>", "", line).strip()
            if not re.search(r"\d{4}$", line):
                continue
            parts = line.split()
            if len(parts) < 10:
                continue
            radius = float(parts[-2]) / 2
            m = re.search(r"S/\d{4}\s*[JSUN]\s*\d+", line)
            if m:
                estimates[normalize(m[0])] = radius
            for part in parts[:3]:
                if part.istitle():
                    estimates[normalize(part)] = radius
    return estimates


def satellite_gms():
    # Use the full GM values from the satellite ephemerides. The rounded
    # physical-parameters table still uses older masses for Uranus's moons.
    # JUP347 includes Himalia. SAT415 supplies Pan and the inner moons.
    # URA184 includes URA182 for the major moons and its own newer Puck GM
    # in the final SATORBINT table. These are model values in km³/s².
    base = "https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/"
    kernels = ("mar099", "jup347", "jup365", "sat441", "sat415", "ura184_part-1", "nep098_part-1")
    pattern = r"^\s*\S+\s+([4-8]\d\d)\s+([.\dE+-]+)\s+\d+\s+\d+\s+SATORBINT"
    gm = {}
    for key in kernels:
        comments = download(base + key + ".cmt").decode()
        for code, value in re.findall(pattern, comments, re.MULTILINE):
            if not code.endswith("99") and float(value) > 0:
                gm[int(code)] = float(value)
    assert len(gm) == 40 and 506 in gm and 715 in gm
    return gm


def physical():
    known = {}
    gm = {}
    for row in rows("phys_par/"):
        if row[0] in PLANETS:
            code = int(row[2])
            gm[code] = float(row[3].split()[0])
            known[code] = float(row[4].split()[0])
    gm.update(satellite_gms())
    pck = download("https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc").decode()
    for code, triple in re.findall(r"BODY(\d{3})_RADII\s*=\s*\(\s*([.\d ]+)\)", pck):
        known.setdefault(int(code), round(math.prod(map(float, triple.split())) ** (1 / 3), 4))
    return known, gm


def cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def mean_period(samples, p):
    # Refine the sidereal motion of fast, nearly circular moons. Start with
    # JPL's tabulated period and unwrap progressively longer phase baselines.
    if p >= 20 or len(samples) == 1:
        return p
    u = samples[0][:3]
    h = cross(u, samples[0][3:])
    v = [x / math.hypot(*h) for x in cross(h, u)]
    for t in (20, 280, 2400):
        r = samples[t][:3]
        phase = math.atan2(dot(v, r), dot(u, r)) / math.tau
        p = t / (round(t / p - phase) + phase)
    return round(p, 10)


def polar(ra, dec):
    a, d = math.radians(ra), math.radians(dec)
    return [math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d)]


# IAU pole directions at epoch in ICRF, as in solarRotation.ts. Uranus spins backwards.
POLES = {
    4: (317.653199, 52.870354),
    5: (268.057704, 64.49669),
    6: (40.57964, 83.53596),
    7: (77.311, 15.175),
    8: (299.498985, 42.960154),
}


def saturn_estimate(radius, period, phase):
    # Circular Saturnian equatorial orbits, phase from the ascending node.
    pole = polar(*POLES[6])
    node = polar(POLES[6][0] + 90, 0)
    east = cross(pole, node)

    def rotate(phi, scale):
        a = math.radians(phi % 360)
        return [scale * (math.cos(a) * x + math.sin(a) * y) for x, y in zip(node, east)]

    return ecliptic(rotate(phase, radius) + rotate(phase + 90, math.tau * radius / (period * DAY)))


HEADER = """// Generated by scripts/moons.py. JPL Horizons/SPK geometric states at
// 2026-01-01 00:00 TDB in the J2000 ecliptic, relative to each planet's center.
// https://ssd.jpl.nasa.gov/sats/elem/ and https://ssd.jpl.nasa.gov/sats/discovery.html
// https://ssd.jpl.nasa.gov/sats/phys_par/ and JPL NAIF PCK 00011 for sizes.
// Satellite GM from JPL NAIF SPK comments, including the URA184 model for Puck.
// Additional diameters from https://sites.google.com/carnegiescience.edu/sheppard/moons
// GM in km³/s² (zero when unavailable), position in AU and velocity in AU/day.
// IDs match JPL except 0, a local identifier for S/2009 S 1 without an ephemeris.
// Orbital direction is relative to the spin of the host planet.

type Vector = readonly [number, number, number];

function moon(
  id: number, name: string, planet: number, gm: number, radiusKm: number | null,
  estimatedRadius: boolean, semiMajorKm: number, periodDays: number, retrograde: boolean,
  source: 'SPK' | 'Horizons' | 'Estimate', position: Vector, velocity: Vector,
) {
  return Object.freeze({
    id, name, planet, gm, radiusKm, estimatedRadius, semiMajorKm, periodDays, retrograde, source,
    position: Object.freeze(position), velocity: Object.freeze(velocity),
  });
}

export type MoonData = ReturnType<typeof moon>;

export const MOON_DATA: readonly MoonData[] = Object.freeze([
"""


def generate():
    catalog = groups()
    values = states(catalog)
    radii, gm = physical()
    estimates = diameters()
    records = {}
    counts = collections.Counter()
    discovered = {normalize(row[1] or row[2]) for row in rows("discovery.html") if len(row) == 6}

    def add(code, name, planet, source, state, a, p):
        assert normalize(name) in discovered, name
        discovered.remove(normalize(name))
        assert code not in records
        counts[planet] += 1
        r = radii.get(code, estimates.get(normalize(name)))
        if r is None:
            print("No radius available", code, name)
        axis = ecliptic(polar(*POLES[planet]) + [0, 0, 0])[:3]
        retrograde = dot(cross(state[:3], state[3:]), axis) < 0
        row = [
            code,
            name,
            planet,
            gm.get(code, 0),
            r,
            code not in radii and r is not None,
            int(a),
            p,
            retrograde,
            source,
            [v / AU for v in state[:3]],
            [v * DAY / AU for v in state[3:]],
        ]
        records[code] = row

    for key, items in catalog.items():
        for code, row in items.items():
            planet = PLANETS[row[1]]
            a, p = float(row[7]), float(row[13])
            if code == 635:
                # Horizons has no Daphnis state after January 2018. Use JPL's
                # circular mean orbit at J2000 and its approximate phase.
                state = saturn_estimate(a, p, float(row[10]) + 360 * TDB / DAY / p)
                source = "Estimate"
            else:
                source = "Horizons" if key in ("SAT415", "SAT480") else "SPK"
                p = mean_period(values[code], p)
                state = values[code][0]
            add(code, name_of(row[2]), planet, source, state, a, p)
    # S/2009 S 1 is in the discovery list only. IAUC 9091 gives the B ring
    # distance and a diameter inferred from its shadow. Phase is unknown.
    # https://tamkin3.eps.harvard.edu/iauc/09000/09091.html
    period = math.tau * math.sqrt(117000**3 / 37931235) / DAY
    add(0, "S/2009 S 1", 6, "Estimate", saturn_estimate(117000, period, 0), 117000, period)
    assert counts == {4: 2, 5: 115, 6: 293, 7: 29, 8: 16}
    assert discovered == {"charon", "nix", "hydra", "kerberos", "styx"}, discovered
    lines = [HEADER]
    for planet, index in PLANETS.items():
        lines.append(f"  // {planet}\n")
        for r in sorted(records.values(), key=lambda r: r[0]):
            if r[2] == index:
                lines.append("  moon(" + json.dumps(r)[1:-1].replace('"', "'") + "),\n")
    lines.append("]);\n")
    return "".join(lines)


if __name__ == "__main__":
    (Path(__file__).resolve().parents[1] / "src/engine/moonData.ts").write_text(generate())
