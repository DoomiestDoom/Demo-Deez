# Present-day stellar inputs

Stellar evolution uses the [track grid](stellar-tracks.md) and a separate set of current stellar properties. An age in a catalog is itself a model estimate. Different ages, chemical compositions, rotation rates and binary histories can produce similar present-day stars. Published error bars describe the input age only. They do not measure the uncertainty in a predicted engulfment time.

## Host stars and companions

The [solar reference](https://arxiv.org/pdf/2506.09572#page=12) uses 4.57 Gyr, one solar mass, one solar radius and 5,772 K. For other systems, stellar masses, radii and effective temperatures come first from the [binary component solutions](visualPairs.md), including [planet-hosting pairs](planetPairs.md) and [circumbinary systems](circumbinaries.md), or the [exoplanet host catalog](exoplanets.md). The mass of one star determines its track even if planets orbit the whole system.

The [NASA Exoplanet Archive composite table](https://doi.org/10.26133/NEA13) supplies 3,473 additional host ages in Gyr. The generator matches both host and planet names, prefers the reference used for stellar mass, then rows with both errors, and breaks ties by planet name. It retains the selected publication and both [uncertainty magnitudes](https://exoplanetarchive.ipac.caltech.edu/docs/API_TD_columns.html). It excludes limits, calculated entries, nonpositive values and estimates older than the approximate [13.8 Gyr age of the Universe](https://arxiv.org/pdf/1807.06209#page=15). For a binary with only one reported age, both components are assumed coeval.

For Alpha Centauri AB we use the 5.3 ± 0.3 Gyr estimate cited by [Sanghi et al. (2025)](https://arxiv.org/pdf/2508.03812#page=2). We assume its [bound companion Proxima](https://arxiv.org/abs/1611.03495) shares that age. We use 242 Myr for [Sirius A](https://arxiv.org/abs/1703.10625), the midpoint of the two model ages, and 2.7 Gyr for [Procyon A](https://arxiv.org/abs/1510.00485).

Pulsars, known white dwarfs including [MOA-2010-BLG-477L](https://arxiv.org/abs/2110.07934), hot subdwarfs and substellar objects require other models. The code also declines unresolved eclipse-timing systems and unclassified lenses with only a mass estimate. Missing data can prevent a track without preventing an ordinary visit.

## Stars in the sky catalog

For other [catalog stars](stars.md), we match Hipparcos identifiers against ESA's Gaia DR3. This work uses data from the [Gaia mission](https://www.esa.int/Science_Exploration/Space_Science/Gaia) processed by the [Gaia Data Processing and Analysis Consortium](https://www.cosmos.esa.int/web/gaia/dpac/consortium). DPAC funding comes from national institutions, particularly those participating in the Gaia Multilateral Agreement.

- The supplement contains 2,564 matches with [FLAME](https://arxiv.org/abs/2206.05864) masses and radii, GSP-Phot temperatures and 1,845 ages with asymmetric errors from the 16th and 84th percentiles. These are solar-metallicity model fits. We require a unique match and [quality flag](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_astrophysical_parameter_tables/ssec_dm_astrophysical_parameters.html) 00 or 10. Following the [Gaia validation study](https://arxiv.org/abs/2206.05989), we restrict flag 10 giants to 1–2 solar masses and ages above 1 Gyr. We use their uncertain masses and omit their ages. Unresolved composite spectra are excluded from this fallback.
- Where only a dwarf spectral type is useful, we interpolate the mass of a typical star of that subtype using [Pecaut & Mamajek (2013)](https://arxiv.org/abs/1307.2657) and [Mamajek’s 2022 sequence](https://www.pas.rochester.edu/~emamajek/EEM_dwarf_UBVIJHK_colors_Teff.txt). We require consistency within 1.25 magnitudes of the sequence in absolute V, or explicit dwarf classification if the magnitude or distance is missing. This heuristic ignores extinction and cannot resolve blended light. It supplies no age.
- Spectral luminosity class I–IV or surface gravity below approximately log g = 3.9 suggests expansion. Very young stars can also have low gravity, so age can suppress that hint. The hint guides the fit without establishing a unique evolutionary stage.

Individual literature fits take precedence for several bright stars. The adopted mass of a supergiant can represent a broad range. The app follows only the brightest component in these unresolved systems.

| Star | Source |
| --- | --- |
| Vega | [Monnier et al. (2012)](https://arxiv.org/abs/1211.6055) |
| Altair | [Bouchaud et al. (2020)](https://arxiv.org/abs/1912.03138) |
| Fomalhaut | [Mamajek (2012)](https://arxiv.org/abs/1206.6353) |
| Arcturus | [Ramírez & Allende Prieto (2011)](https://arxiv.org/abs/1109.4425) |
| Betelgeuse | [Joyce et al. (2020)](https://arxiv.org/abs/2006.09837), 18 solar masses within 16.5–19 |
| Antares | [Ohnaka et al. (2013)](https://arxiv.org/pdf/1304.4800#page=5), 13 solar masses within 11–14.3 |
| Rigel | [Moravveji et al. (2012)](https://arxiv.org/pdf/1201.0843#page=2) |
| Deneb | [Schiller & Przybilla (2008)](https://arxiv.org/abs/0712.0040) |
| Canopus | [Domiciano de Souza et al. (2021)](https://www.aanda.org/articles/aa/pdf/2021/10/aa40478-21.pdf), representative mass of 9.5 solar masses |
| Polaris | [Evans et al. (2024)](https://arxiv.org/abs/2407.09641) |

## Rebuild the supplement

The data were retrieved on 18 December 2026. Queries of the live NASA archive may yield newer values. From the repository root, with Python 3 and Node.js 24 installed, run the following commands.

```sh
curl -fsSG 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync' \
  --data-urlencode 'query=select hostname,pl_name,st_age,st_ageerr1,st_ageerr2,st_agelim,st_age_reflink from pscomppars where st_age is not null' \
  --data-urlencode format=csv -o ages.csv
curl -fsSG 'https://gea.esac.esa.int/tap-server/tap/sync' \
  --data-urlencode 'QUERY=SELECT h.original_ext_source_id AS hip,h.source_id,ap.mass_flame,ap.age_flame,ap.age_flame_lower,ap.age_flame_upper,ap.radius_flame,ap.teff_gspphot,ap.flags_flame FROM gaiadr3.hipparcos2_best_neighbour h JOIN gaiadr3.astrophysical_parameters ap ON h.source_id=ap.source_id WHERE ap.mass_flame IS NOT NULL AND h.number_of_neighbours=1' \
  --data-urlencode REQUEST=doQuery --data-urlencode LANG=ADQL \
  --data-urlencode FORMAT=csv --data-urlencode MAXREC=130000 -o gaia.csv
curl -fsSL 'https://www.pas.rochester.edu/~emamajek/EEM_dwarf_UBVIJHK_colors_Teff.txt' -o spectral.txt
python3 scripts/stellar-parameters.py ages.csv gaia.csv spectral.txt
node --test tests/stellarParameters.test.mjs
```
