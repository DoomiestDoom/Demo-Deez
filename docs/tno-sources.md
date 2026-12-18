# Moons and binary companions beyond Neptune

The December 18, 2026 snapshot covers 159 companion records in 156 systems outside the Pluto model. Some are near-equal binaries. The word “companion” identifies the second component without implying a small mass. The inventory includes all 120 non-Pluto entries returned for trans-Neptunian objects and Centaurs by the [JPL Small-Body Satellites API](https://ssd-api.jpl.nasa.gov/doc/sb_sat.html), plus 39 entries from [Johnston’s Archive](https://www.johnstonsarchive.net/astro/asteroidmoons.html).

## What the counts mean

| Evidence | Companions | App status |
| --- | ---: | --- |
| Permanent designation, computed orbit or unambiguous detection per Johnston | 77 | Confirmed |
| JPL reports confirmation, Johnston lists a probable detection | 46 | Confirmed |
| Neither source confirms the detection | 35 | Probable |
| Likely contact binary 2001 QG298 | 1 | Probable |

These are catalog classifications. JPL’s confirmation flag follows each cited reference. [Johnston’s classification](https://www.johnstonsarchive.net/astro/asteroidmoonslist3.html) separates single sets of observations from follow-up detections. Each row retains both classifications in `jplConfirmed` and `johnstonStatus`. A null JPL flag means JPL had no matching entry. The [light curve of 2001 QG298](https://arxiv.org/abs/1107.3507) is compatible with touching components, so the app excludes it from the 123 confirmed separate companions despite JPL’s flag.

Two probable records belong to Centaurs according to JPL’s orbital classes, (459865) 2013 XZ8 and (501214) 2013 TC146. The unidentified [Hubble candidate hst5](https://www.johnstonsarchive.net/astro/astmoons/amND-hst5.html) lacks a cataloged heliocentric orbit. Chariklo’s rings and reports outside the two satellite inventories are excluded. The Pluto system is handled separately.

## Which data can determine a position?

- [Designation data](https://www.johnstonsarchive.net/astro/binastnames.html) supplies names, numbers and provisional designations. The catalog uses the JPL host name or primary designation together with the companion name as a unique pair. `Companion` is a display label for unnamed components.
- [Summary data](https://www.johnstonsarchive.net/astro/astmoontable.html) and the individual system pages linked in `source` supply nominal diameters, relative semimajor axes in kilometers and periods in days. Many diameters depend on assumed albedos. Null values indicate unavailable data. The diameter estimates for [Quaoar](https://doi.org/10.3847/1538-4357/ae907e) and [Gonggong](https://doi.org/10.1016/j.icarus.2019.03.013) follow the heliocentric catalog. [Weywot’s volume-equivalent radius](https://arxiv.org/abs/2610.11988) gives a diameter of about 146 km.
- Sixty records have at least an orbital scale and period. These include [Makemake’s preliminary fit](https://arxiv.org/abs/2509.05880) and the individual fits for [(80806)](https://www.johnstonsarchive.net/astro/astmoons/am-80806.html), [(182933)](https://www.johnstonsarchive.net/astro/astmoons/am-182933.html), [(612578)](https://www.johnstonsarchive.net/astro/astmoons/am-612578.html) and [(554099)](https://www.johnstonsarchive.net/astro/astmoons/am-554099.html). The other 99 have both fields set to null. The generator discards single projected separations, lower limits and periods estimated from assumed density.
- A period and semimajor axis alone cannot locate a moon at a chosen date. Where available, the simulation uses the separately sourced orbital fits in `src/engine/tnoOrbits.json` in preference to the inventory values. Each solution includes its own source. Sparse observations can admit multiple orbits, including mirror solutions. These fits have finite precision and should not be used to plan observations.

## Refreshing the inventory

The app ships the JSON catalogs and makes no live catalog requests. To refresh the inventory with Python 3.10+ and regenerate the matching heliocentric rows, run the following from the repository root with an internet connection.

```sh
python3 scripts/tno-satellites.py
node scripts/update-belts.mjs --satellite-hosts
npm test
```

The snapshot uses Johnston’s December 8, 2026 tables and JPL data retrieved December 18. Upstream tables can change. Review additions, removals, aliases, SBDB class changes and any differences between the two confirmation flags before updating counts. The inventory generator checks that every JPL companion is matched, that component keys are unique and that classification and orbit data are usable before writing the file.
