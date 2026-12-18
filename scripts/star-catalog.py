"""Build the offline HYG subset. See docs/stars.md for sources and licensing."""

import csv
import hashlib
import json
import math
from pathlib import Path
import sys

from astropy.coordinates import SkyCoord
from astropy.table import Table
import numpy as np

SOURCE_SHA256 = "d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd"
LY_PER_PC = (648000 / math.pi) * 149597870.7 / (299792.458 * 86400 * 365.25)
OUTPUT = Path(__file__).resolve().parents[1] / "src" / "engine" / "starCatalog.json"

NEARBY_SHA256 = "892f8eead03a55caf041f712ab6507ad2d95e72c352c61437949d20ecfbc7f59"

# IAU abbreviation, Latin name and genitive for Bayer and Flamsteed designations.
CONSTELLATIONS = {
    "And": ("Andromeda", "Andromedae"),
    "Ant": ("Antlia", "Antliae"),
    "Aps": ("Apus", "Apodis"),
    "Aql": ("Aquila", "Aquilae"),
    "Aqr": ("Aquarius", "Aquarii"),
    "Ara": ("Ara", "Arae"),
    "Ari": ("Aries", "Arietis"),
    "Aur": ("Auriga", "Aurigae"),
    "Boo": ("Boötes", "Boötis"),
    "Cae": ("Caelum", "Caeli"),
    "Cam": ("Camelopardalis", "Camelopardalis"),
    "Cap": ("Capricornus", "Capricorni"),
    "Car": ("Carina", "Carinae"),
    "Cas": ("Cassiopeia", "Cassiopeiae"),
    "Cen": ("Centaurus", "Centauri"),
    "Cep": ("Cepheus", "Cephei"),
    "Cet": ("Cetus", "Ceti"),
    "Cha": ("Chamaeleon", "Chamaeleontis"),
    "Cir": ("Circinus", "Circini"),
    "CMa": ("Canis Major", "Canis Majoris"),
    "CMi": ("Canis Minor", "Canis Minoris"),
    "Cnc": ("Cancer", "Cancri"),
    "Col": ("Columba", "Columbae"),
    "Com": ("Coma Berenices", "Comae Berenices"),
    "CrA": ("Corona Australis", "Coronae Australis"),
    "CrB": ("Corona Borealis", "Coronae Borealis"),
    "Crt": ("Crater", "Crateris"),
    "Cru": ("Crux", "Crucis"),
    "Crv": ("Corvus", "Corvi"),
    "CVn": ("Canes Venatici", "Canum Venaticorum"),
    "Cyg": ("Cygnus", "Cygni"),
    "Del": ("Delphinus", "Delphini"),
    "Dor": ("Dorado", "Doradus"),
    "Dra": ("Draco", "Draconis"),
    "Equ": ("Equuleus", "Equulei"),
    "Eri": ("Eridanus", "Eridani"),
    "For": ("Fornax", "Fornacis"),
    "Gem": ("Gemini", "Geminorum"),
    "Gru": ("Grus", "Gruis"),
    "Her": ("Hercules", "Herculis"),
    "Hor": ("Horologium", "Horologii"),
    "Hya": ("Hydra", "Hydrae"),
    "Hyi": ("Hydrus", "Hydri"),
    "Ind": ("Indus", "Indi"),
    "Lac": ("Lacerta", "Lacertae"),
    "Leo": ("Leo", "Leonis"),
    "Lep": ("Lepus", "Leporis"),
    "Lib": ("Libra", "Librae"),
    "LMi": ("Leo Minor", "Leonis Minoris"),
    "Lup": ("Lupus", "Lupi"),
    "Lyn": ("Lynx", "Lyncis"),
    "Lyr": ("Lyra", "Lyrae"),
    "Men": ("Mensa", "Mensae"),
    "Mic": ("Microscopium", "Microscopii"),
    "Mon": ("Monoceros", "Monocerotis"),
    "Mus": ("Musca", "Muscae"),
    "Nor": ("Norma", "Normae"),
    "Oct": ("Octans", "Octantis"),
    "Oph": ("Ophiuchus", "Ophiuchi"),
    "Ori": ("Orion", "Orionis"),
    "Pav": ("Pavo", "Pavonis"),
    "Peg": ("Pegasus", "Pegasi"),
    "Per": ("Perseus", "Persei"),
    "Phe": ("Phoenix", "Phoenicis"),
    "Pic": ("Pictor", "Pictoris"),
    "PsA": ("Piscis Austrinus", "Piscis Austrini"),
    "Psc": ("Pisces", "Piscium"),
    "Pup": ("Puppis", "Puppis"),
    "Pyx": ("Pyxis", "Pyxidis"),
    "Ret": ("Reticulum", "Reticuli"),
    "Scl": ("Sculptor", "Sculptoris"),
    "Sco": ("Scorpius", "Scorpii"),
    "Sct": ("Scutum", "Scuti"),
    "Ser": ("Serpens", "Serpentis"),
    "Sex": ("Sextans", "Sextantis"),
    "Sge": ("Sagitta", "Sagittae"),
    "Sgr": ("Sagittarius", "Sagittarii"),
    "Tau": ("Taurus", "Tauri"),
    "Tel": ("Telescopium", "Telescopii"),
    "TrA": ("Triangulum Australe", "Trianguli Australis"),
    "Tri": ("Triangulum", "Trianguli"),
    "Tuc": ("Tucana", "Tucanae"),
    "UMa": ("Ursa Major", "Ursae Majoris"),
    "UMi": ("Ursa Minor", "Ursae Minoris"),
    "Vel": ("Vela", "Velorum"),
    "Vir": ("Virgo", "Virginis"),
    "Vol": ("Volans", "Volantis"),
    "Vul": ("Vulpecula", "Vulpeculae"),
}


def optional_number(value):
    return int(value) if value else None


def check(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected data in {path}. See docs/stars.md")


def light_years(pc):
    # 100,000 pc flags absent or unreliable parallaxes in HYG.
    return round(pc * LY_PER_PC, 5) if 0 < pc < 100000 else None


def hyg_row(row, pc):
    return [
        int(row["id"]), optional_number(row["hip"]), optional_number(row["hd"]),
        optional_number(row["hr"]), row["gl"], row["proper"], row["bayer"],
        optional_number(row["flam"]), row["con"], round(float(row["ra"]) * 15, 6),
        float(row["dec"]), light_years(pc), float(row["mag"]),
        " ".join(row["spect"].split()) or None, float(row["ci"]) if row["ci"] else None,
    ]


def gliese(code):
    return code.replace("Gl", "GJ").replace(" ", "")


def nearby_stars(path, by_hip, by_gj):
    # The 10 pc sample v2, excluding planets, brown dwarfs and uncertain entries.
    sample = Table.read(path, format="fits")
    nearby = [s for s in sample if s["OBJ_CAT"] in ("*", "LM", "WD") and s["PARALLAX"] >= 100]
    used = set()
    hip_ids = set()
    for s in nearby:
        def field(key):
            return None if np.ma.is_masked(s[key]) else s[key]

        # Back-propagate at constant angular velocity over at most 19 years.
        # The catalog's PMRA includes cos(dec), in milliarcseconds per year.
        dt = (2000 - float(s["EPOCH"])) / 3600000
        dec = float(s["DEC"])
        ra = float(s["RA"]) + dt * float(s["PMRA"]) / math.cos(math.radians(dec))
        dec += dt * float(s["PMDEC"])
        gj = field("GJ") or ""
        hip = optional_number((field("HIP") or "").removeprefix("HIP "))
        row = by_gj.get(gliese(gj)) or by_hip.get(hip)
        # A single HIP identifier can refer to a whole multiple system.
        if row and row["id"] in used:
            row = None
        if row:
            used.add(row["id"])
        pc = 1000 / float(s["PARALLAX"])
        if hip in (71681, 71683):
            pc = 1000 / 750.81  # Alpha Centauri AB orbital parallax, Akeson et al. (2021)
        if gliese(gj) in ("GJ244B", "GJ280B"):
            # Keep the faint companion at the distance of the bright primary.
            pc = 1000 / float(next(t["PARALLAX"] for t in nearby if t["NB_SYS"] == s["NB_SYS"]))
        if row:
            data = hyg_row(row, pc)
            # Restore IDs omitted from some GJ rows of HYG. A system HIP
            # number belongs to the first component, not each companion.
            if data[1] is None and hip not in hip_ids:
                data[1] = hip
            hip_ids.add(data[1])
        else:
            name = s["OBJ_NAME"].replace("Scholtz's Star", "Scholz's Star")
            con = SkyCoord(ra, dec, unit="deg").get_constellation(short_name=True)
            data = [f"near-{s['NB_OBJ']}", None, None, None, gj, name, "", None,
                    con, None, None, light_years(pc), None, None, None]
        data[9:11] = [round(ra % 360, 6), round(dec, 6)]
        if field("V") is not None:
            data[12] = round(float(s["V"]), 3)
            if field("B") is not None:
                data[14] = round(float(s["B"]) - float(s["V"]), 3)
        data[13] = field("SP_TYPE") or data[13]
        yield data


def star_rows(path, nearby_path):
    check(path, SOURCE_SHA256)
    check(nearby_path, NEARBY_SHA256)
    bright, by_gj, by_hip = {}, {}, {}
    with path.open(encoding="utf-8", newline="") as source:
        for row in csv.DictReader(source):
            if row["id"] == "0":  # Sol has its own dynamics and rendering.
                continue
            pc = float(row["dist"])
            if float(row["mag"]) <= 6.5 or row["proper"]:
                bright[int(row["id"])] = hyg_row(row, pc)
            # Wider than the current 10 pc sample to allow older distances
            # to disagree, particularly for unresolved binaries.
            if pc <= 20:
                if row["gl"]:
                    by_gj[gliese(row["gl"])] = row
                if row["hip"]:
                    by_hip[int(row["hip"])] = row

    for nearby in nearby_stars(nearby_path, by_hip, by_gj):
        bright.pop(nearby[0], None)
        yield nearby
    yield from bright.values()

    # SIMBAD ICRS at epoch J2000.0, Gaia DR3 parallax, V and spectral class.
    ra = 15 * (23 + 6 / 60 + 29.368495 / 3600)
    dec = -(5 + 2 / 60 + 29.037302 / 3600)
    yield [
        "trappist-1", None, None, None, "", "TRAPPIST-1", "", None, "Aqr",
        round(ra, 6), round(dec, 6), round(1000 / 80.2123 * LY_PER_PC, 5),
        18.8, "M8.0 V", None,
    ]


def encode(data):
    return json.dumps(data, separators=(",", ":"), ensure_ascii=False, allow_nan=False)


if __name__ == "__main__":
    stars = sorted(star_rows(Path(sys.argv[1]), Path(sys.argv[2])),
                   key=lambda s: s[12] if s[12] is not None else math.inf)
    data = '{"constellations":' + encode(CONSTELLATIONS) + ',"stars":[\n'
    data += ",\n".join(encode(row) for row in stars) + "\n]}\n"
    OUTPUT.write_text(data, encoding="utf-8")
    print(f"Wrote {len(stars):,} stars to {OUTPUT}")
