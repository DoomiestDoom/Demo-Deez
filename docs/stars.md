# Stars in Orbitona

The [offline catalog](../src/engine/starCatalog.json) contains 9,285 stars. It combines named stars and stars of visual magnitude 6.5 or brighter from HYG with a dedicated sample of the solar neighborhood and TRAPPIST-1. Orbitona models the Sun separately.

## Sources and license

- David Nash (Astronexus), [HYG Database v4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The [field guide](https://github.com/astronexus/HYG-Database/blob/main/hyg/README.md) describes the J2000 coordinates, identifiers and distance flags.
- C. Reylé, K. Jardine, P. Fouqué, J. A. Caballero, R. L. Smart and A. Sozzetti, [The 10 parsec sample in the Gaia era](https://doi.org/10.1051/0004-6361/202140985) and its [2023 update](https://doi.org/10.5281/zenodo.7576096), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [German Astrophysical Virtual Observatory](https://dc.g-vo.org/10pcsample/q/cone/info) hosts version 2. These data include measurements by ESA's Gaia mission and the Gaia Data Processing and Analysis Consortium.
- The adapted star catalog is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Orbitona selects and cross-matches entries, converts coordinates and distances, supplements names and measurements, and packs the results for offline use.

## How the stars are placed

The neighborhood includes 338 objects classified as stars, low-mass stars or white dwarfs with parallax of at least 100 milliarcseconds. It excludes uncertain classifications, brown dwarfs and planets. Where the catalogs overlap, the generator matches Gliese–Jahreiß and Hipparcos identifiers and takes positions, distances and available photometry from the nearby sample. Alpha Centauri A and B share the orbital parallax of [Akeson et al. (2021)](https://doi.org/10.3847/1538-3881/abfaff). The faint companions of Sirius and Procyon use their primary's distance.

TRAPPIST-1 uses the J2000 direction and Gaia parallax listed by [SIMBAD, CDS, Strasbourg](https://simbad.harvard.edu/simbad/sim-id?Ident=TRAPPIST-1), the [TRAPPIST project's V magnitude](https://www.trappist.one/) and the spectral class from the [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1). Bayer and Flamsteed designations use [IAU constellation names](https://www.iau.org/IAU/IAU/Astronomy-FAQs/Constellations.aspx).

For nearby objects the generator applies the catalog's proper motions back to J2000 at constant angular velocity. These and HYG's J2000 directions use the same ecliptic rotation as the [sky map](sky.md). Stars remain fixed when the simulation date changes. The app doesn't integrate binary orbits, perspective acceleration or the stars' future motion through the Galaxy. The background can blend or omit stars, especially faint companions.

Distances are estimates. Inverse parallaxes can give large errors for distant stars and unresolved binaries. Some companions share a position or have inconsistent individual parallaxes. The catalog omits unknown distances for 209 entries and missing visual magnitudes for 34. Color indices are B−V in magnitudes. The sample is incomplete, especially for dim stars outside 10 parsecs. A shared designation may lead to several components with distinct catalog IDs.

## Comparing positions

The [star finder](../src/engine/stars.ts) measures the angle at the Sun
between two J2000 unit directions with `atan2(|u × v|, u · v)`. It measures
the 3D gap in light-years as `|r₁u − r₂v|`, using each star’s catalog
distance from the Sun. Rotating the map can shorten the line on screen
without changing the reading.

These are estimates for the catalog snapshot. For companions assigned
the same distance, the gap reflects only their angular separation at
that distance. Their depth difference is unknown. Identical positions
appear as unresolved. Missing distances sort last by 3D gap and still
allow a sky angle comparison. Rankings cover only the stars in this sample.

## Rebuild

Use Python with Astropy (tested with Astropy 8.0.3) and Node.js 24. Download the [HYG v4.1 CSV](https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv) and the [10 pc sample v2 FITS file](https://dc.g-vo.org/10pcsample/q/cone/static/The10pcSample_v2.fits). The generator checks both source hashes. With project dependencies installed, run the following commands from the repository root.

```sh
python3 scripts/star-catalog.py /path/to/hygdata_v41.csv /path/to/The10pcSample_v2.fits
node --test tests/stars.test.mjs tests/sky.test.mjs
```
