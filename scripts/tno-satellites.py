"""Refresh the offline companion catalog with Python 3.10+. See docs/tno-sources.md."""

import html
import json
import re
from pathlib import Path
from urllib.request import urlopen

ARCHIVE = "https://www.johnstonsarchive.net/astro/"
JPL = "https://ssd-api.jpl.nasa.gov/sb_sat.api"
OUTPUT = Path(__file__).resolve().parents[1] / "src/engine/tnoSatellites.json"

# Keep host keys in ASCII for exact matches to SBDB. Include searchable variants.
NAMES = {"Hi'iaka": "Hiʻiaka", "Ilmare": "Ilmarë", "G!o'e !Hu": "GǃòʼéǃHú", "!Haunu": "ǃHãunu"}
ALIASES = {
    "79360": ["Sila"],
    "136472": ["MK 2", "MK2"],
    "229762": ["Gǃkúnǁʼhòmdímà", "G!o'e!Hu"],
    "307261": ["Máni"],
    "341520": ["Mors"],
    "385446": ["Manwë"],
    "469705": ["ǂKá̦gára"],
}
# SBDB orbit class CEN at the catalog epoch, distinct from the broader dynamical
# use of "Centaur" in Johnston's classification. Typhon and Ceto are SBDB TNOs.
CENTAURS = {"459865", "501214"}

# Prefer the individual system pages (reference E20a) over the older summary
# estimates. The Makemake solution is preliminary, https://arxiv.org/abs/2509.05880.
ORBIT_UPDATES = {
    "80806": (4303, 25.04),
    "182933": (3370, 24.58),
    "612578": (1336, 3.89),
    "136472": (22250, 18.023),
}
# Match the heliocentric catalog values documented in scripts/update-belts.mjs.
PRIMARY_DIAMETERS = {"50000": 1094.4, "225088": 1230}


def download(url):
    with urlopen(url, timeout=60) as response:
        return response.read().decode("utf-8")


def rows(page):
    """Johnston's designation and summary tables have one row per line."""
    for line in page.splitlines():
        cells = re.findall(r"<td[^>]*>(.*?)</td>", line)
        if cells:
            yield [html.unescape(re.sub(r"<[^>]+>", "", cell)).strip() for cell in cells], line


def detection_groups():
    page = download(ARCHIVE + "asteroidmoonslist3.html")
    section = page.split("<td><b>trans-Neptunian objects</b></td>", 1)[1]
    groups = re.findall(r"<td[^>]*><ul>(.*?)</ul></td>", section, re.S)
    if len(groups) != 4:
        raise ValueError("Review changes to Johnston's confirmation categories")
    # Permanent designations, orbital solutions, other confirmations, probable.
    return [set(re.findall(r"<li><a href=(astmoons/[^>]+)", group)) for group in groups]


def measurements():
    data = {}
    for cells, line in rows(download(ARCHIVE + "astmoontable.html")):
        link = re.search(r"href=(astmoons/[^>]+)", line)
        if link is None or not cells[2].startswith(("TNO", "CEN")):
            continue
        number = re.match(r"^\((\d+)\)", cells[0])
        key = (number[1] if number else cells[0], cells[1])
        if key in data:
            raise ValueError(f"Duplicate summary entry {key}")
        data[key] = (link[1], cells)
    return data


def jpl_satellites():
    result = {}
    for entry in json.loads(download(JPL))["data"]:
        sat = entry["sat"]
        if sat["class"] not in {"TNO", "CEN"} or sat["pdes"] == "134340":
            continue
        key = (sat["pdes"], sat["iau_name"] or "")
        if key in result:
            raise ValueError(f"Duplicate JPL entry {key}")
        result[key] = sat
    return result


def value(raw):
    # Lower limits and upper limits are not measurements.
    if raw == "?" or raw.startswith(("<", ">")):
        return None
    number = float(raw.removeprefix("~").replace(",", ""))
    if not number > 0:
        raise ValueError(raw)
    return int(number) if number.is_integer() else number


def catalog():
    groups = detection_groups()
    data = measurements()
    jpl = jpl_satellites()
    result = []
    for cells, _ in rows(download(ARCHIVE + "binastnames.html")):
        # Pluto has a separate model. Chariklo's row describes rings.
        if len(cells) < 8 or cells[3] != "TNO" or cells[0] in {"134340", "10199"}:
            continue
        number, name, designation = cells[:3]
        roman, raw_name, provisional = cells[5:8]
        pdes = number or designation
        # Match by identity, independent of source ordering. [B] is a component label.
        label = "" if raw_name == "[B]" else raw_name
        summary_name = "G!o'e!Hu" if pdes == "229762" else label
        link, stats = data.pop((pdes, summary_name or provisional))
        group = [i for i, links in enumerate(groups) if link in links]
        if group == [0, 3] and pdes == "50000":
            # Weywot and an additional, tentative occultation candidate.
            group = [0 if label == "Weywot" else 3]
        if len(group) != 1:
            raise ValueError(f"Check the detection status for {pdes}")
        jpl_name = {"229762": "GǃòʼéǃHú", "469705": ""}.get(pdes, label)
        sat = jpl.pop((pdes, jpl_name), None)
        jpl_confirmed = sat["confirmed"] == "Y" if sat else None
        # 2001 QG298 is a likely contact binary, not a confirmed separate moon.
        confirmed = (group[0] < 3 or jpl_confirmed is True) and pdes != "139775"
        moon = NAMES.get(label, label or provisional or "Companion")
        if pdes == "139775":
            moon = sat["sat_fullname"]
        aliases = [raw_name, provisional, *ALIASES.get(pdes, [])]
        if roman:
            aliases.append(f"{name or pdes} {roman}")
        if sat:
            aliases.append(sat["sat_fullname"])
        aliases = [a for a in dict.fromkeys(aliases) if a and a != moon and a != "[B]"]

        # Do not turn a projected separation, photometric rotation, or a
        # density-based guess into a fitted orbit. Require both a and P.
        axis, period = None, None
        if pdes in ORBIT_UPDATES:
            axis, period = ORBIT_UPDATES[pdes]
        elif confirmed and (group[0] <= 1 or pdes == "554099"):
            if any(field.startswith("~") for field in stats[8:10]):
                raise ValueError(f"Review estimated orbit for {pdes}")
            axis, period = map(value, stats[8:10])
            if not axis or not period:
                raise ValueError(f"Missing orbital data for {pdes}")

        # Volume-equivalent radius 73 ± 5 km, https://arxiv.org/abs/2610.11988.
        diameter = 146 if moon == "Weywot" else value(stats[10])
        result.append(dict(
            host=name or pdes, designation=designation, number=number, moon=moon,
            aliases=aliases, centaur=pdes in CENTAURS,
            primaryDiameterKm=PRIMARY_DIAMETERS.get(pdes, value(stats[6])),
            diameterKm=diameter, periodDays=period, axisKm=axis,
            status="confirmed" if confirmed else "probable",
            johnstonStatus=("permanent", "well-observed", "confirmed", "probable")[group[0]],
            jplConfirmed=jpl_confirmed,
            source=ARCHIVE + link,
        ))

    if jpl:
        raise ValueError(f"JPL satellites missing from Johnston's table: {list(jpl)}")
    if len({(r['host'], r['moon']) for r in result}) != len(result):
        raise ValueError("Duplicate companion keys")
    if len(result) < 159:
        raise ValueError("Review missing satellites before replacing the snapshot")
    return result


if __name__ == "__main__":
    records = catalog()
    lines = [json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in records]
    OUTPUT.write_text("[\n" + ",\n".join(lines) + "\n]\n", encoding="utf-8")
    print(f"{len(records)} companions, {len({r['host'] for r in records})} systems, "
          f"{sum(r['status'] == 'confirmed' for r in records)} confirmed, "
          f"{sum(r['axisKm'] is not None for r in records)} with orbital scales")
