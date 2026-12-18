# Exoplanets in Orbitona

Orbitona includes all 6,488 planets in the NASA Exoplanet Archive's confirmed inventory for 17 December 2026. This snapshot has 4,877 distinct host names. It includes 59 entries the archive flags as controversial. A confirmed entry can have too little information to draw a reliable orbit. Orbitona keeps those planets in the catalog.

## Sources and acknowledgment

Orbitona uses the [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/), operated by Caltech under contract with NASA through the Exoplanet Exploration Program. See [Christiansen et al. (2025)](https://doi.org/10.3847/PSJ/ade3c2), the [Planetary Systems table](https://doi.org/10.26133/NEA12), the [Planetary Systems Composite Parameters table](https://doi.org/10.26133/NEA13) and the [column definitions](https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html). The data were retrieved on 18 December 2026. Each planet retains the archive's reference to its default publication.

## Measurements and missing values

- The generator uses one Planetary Systems (PS) row per planet with `default_flag = 1`. It groups rows by the archive's host name. For several publications about one host, it uses the stellar solution with the most available mass, radius and temperature fields. A newer publication wins a tie.
- The archive [explains the composite table](https://exoplanetarchive.ipac.caltech.edu/docs/pscp_about.html) and its mix of publications and modeled values. The generator uses individually referenced composite values to fill missing host distances, spectral types, stellar properties, planet masses, radii, equilibrium temperatures and orbital sizes. It excludes upper and lower limits, values marked as calculated and estimates from the archive's mass–radius relation. A field that contains only a limit remains unknown. `sources` records the publication for supplemental values.
- Orbital periods are in days, distances from the host in AU, and angles in degrees. For some imaging and microlensing discoveries, the archive's orbital size can be a projected separation. Planetary sizes and masses use Earth units. Stellar sizes and masses use solar units. `Msini` denotes a minimum mass. Planet temperatures in kelvin describe estimated radiative equilibrium. They do not predict surface conditions.
- By default, one PS fit supplies the orbital clock, inclination, eccentricity and periastron angle. The generator never pairs a composite epoch with a default period. It accepts a period from the composite table only if the default has neither period nor phase reference. Dates are full Julian dates with the published time convention when available. The listed error for a period or epoch is the larger absolute reported uncertainty in days. The epoch error refers to conjunction when available, otherwise periastron.
- The archive retains different conventions for the argument of periastron. Orbital planes, viewing geometry and phase may be poorly constrained. In this snapshot 54 planets are circumbinary and 498 have the transit timing variation flag. A simple Keplerian orbit cannot reproduce perturbations or guarantee future transit times.

## Filling missing orbital clocks

For 285 transiting planets whose defaults lack a period or reference epoch, the generator takes the period, transit time, errors, time standard and orbital angles together from another published, confirmed PS fit. It also uses that fit's orbital size when present. Planetary and stellar properties still come from the default and any referenced supplements. Each alternate fit must retain the default's constrained orbital fields and agree within 1% of any reported period. A circular default with no eccentricity error counts as a modeling assumption. The generator skips circumbinary planets, planets flagged for transit timing variations and defaults with orbital limits.

To compare eligible fits, the generator combines the transit error and the accumulated period error in quadrature at the catalog date and picks the smallest result. This is an approximate ranking because it omits parameter covariance. For example, HD 209458 b uses the period and transit time of Kokori et al. (2023) together. WASP-108 b has no published, confirmed fit with both values, so its period remains unknown.

## Two checks against the original publications

**TRAPPIST-1.** The default solution for all seven planets is [Agol et al. (2021), Table 2](https://ntrs.nasa.gov/api/citations/20210000129/downloads/Agol_2021_Planet._Sci._J._2_1_Refining.Trappist1.pdf#page=10). The generator verifies the reference and each period before filling the missing initial transit time and its error from that table. It recovers eccentricity and the planet's periastron angle from the two reported components of the eccentricity vector. These are osculating Jacobi elements at BJD TDB 2457257.93115525. They describe the initial state of a strongly interacting system. Timing predictions drift if the subsequent interactions are omitted.

**Proxima Centauri.** [Suárez Mascareño et al. (2025), section 4.5 and Table 3](https://arxiv.org/html/2507.21751v1#S4.SS5) identify the reference times for planets b and d as inferior conjunctions. The archive places these times in the periastron field of circular fits. The generator checks the publication, periods, circular solutions and epochs before using them as conjunctions in BJD. Neither time establishes an observed transit.

## Matching stars

The [local stellar catalog](stars.md) and this archive share 306 matched hosts, including 63 within 10 parsecs. Matching requires an unambiguous shared identifier or name and a positional check. The maximum separation is 30 arcseconds, relaxed to 210 arcseconds within 40 light-years for high proper motion. Nearby members of a multiple system can have distinct host identities. An angular coincidence alone never links them.

Matched hosts use the star's J2000 direction. Within 10 parsecs they also use the distance from the local stellar catalog. That catalog supplies an otherwise missing distance or spectral type when possible. Other hosts keep the archive's sky coordinates, which can have different astrometric epochs. Distances are estimates and 26 hosts have no usable distance.

Additional identifiers were checked against the literature and astronomical databases for [CD Cet](https://www.aanda.org/articles/aa/pdf/2020/08/aa38031-20.pdf#page=6), [G 192-15](https://exoplanet.eu/catalog/g_192_15_b--10929/), [G 268-110](https://simbad.idia.ac.za/simbad/sim-id?Ident=%401296877&Name=G+268-110&submit=submit), [GJ 2030](https://exoplanet.eu/catalog/gj_2030_ab--8379/), [GJ 9066](https://simbad.harvard.edu/simbad/sim-id?Ident=GJ+83.1), [HD 115404 A](https://simbad.harvard.edu/simbad/sim-id?Ident=HD+115404), [Wolf 1069](https://simbad.harvard.edu/simbad/sim-id?Ident=GJ+1253) and [b Cen](https://simbad.harvard.edu/simbad/sim-id?Ident=%2A+b+Cen). SIMBAD is provided by CDS, Strasbourg.

## Rebuild or update

The [generator](../scripts/exoplanets.py) uses Python 3 and the standard library. To fetch a fresh snapshot, download both [TAP](https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html) tables in the same session. These endpoints change as the archive grows. Check the count against the archive's home page, review any changes in sources and flags, and update snapshot assertions when the inventory changes.

```sh
curl -fL 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+*+from+ps&format=csv' -o /tmp/ps.csv
curl -fL 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+*+from+pscomppars&format=csv' -o /tmp/pscomppars.csv
python3 scripts/exoplanets.py /tmp/ps.csv /tmp/pscomppars.csv
node --test tests/exoplanets.test.mjs
```

The app reads the checked-in [offline snapshot](../src/engine/exoplanets.json) without querying the archive at runtime. The input PS table had 40,442 rows including the 6,488 defaults. The composite table had 6,488 rows. The generated snapshot has SHA-256 `148a2a7a6fb08b835554f0f8eef429d11d084c6cf52f012747d4a563b7df0f13`.
