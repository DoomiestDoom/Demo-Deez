# The sky from the Solar System

Sky visualization by Ernie Wright, NASA/Goddard Space Flight Center Scientific Visualization Studio, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/). See [NASA's media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). NASA's map combines the positions, brightness and colors of about 1.7 billion stars from Hipparcos-2, Tycho-2, Gaia DR2 and supporting catalogs. Gaia data credit goes to the Gaia team and ESA.

## Projection and limits

Orbitona uses the celestial version of the map. Right ascension increases to the left from zero at the image center. Declination runs from north at the top to south at the bottom. Orbitona rotates these directions from the J2000 equator to the J2000 ecliptic using [JPL's adopted obliquity](https://ssd.jpl.nasa.gov/astro_par.html) of 84,381.448 arcseconds. Looking toward Sagittarius shows the Milky Way's central bulge and lanes of obscuring dust. In **Rotating**, **Our sky** and **Planet paths**, the camera's perspective, orientation and off-center framing also apply to the sky.

The default **Steady** background frames the Galactic center at Sagittarius A* (right ascension 266.417°, declination −29.008°). The background drifts slightly as you turn, using the camera's horizontal and vertical direction components and the original aspect-dependent crop. The sky stays centered on that field to reduce motion. Use **Rotating** for directional alignment. **Off** hides both the stars and the Milky Way in the simulation.

This is a static sky from our neighborhood in the Milky Way. It omits parallax, proper motion, aberration and changes in the sky over geological time. Star colors, intensities and apparent sizes are adjusted for display. Use the map to recognize directions and star patterns. It cannot predict precise stellar positions or brightness for a given date.

## Offline data

The [generator](../scripts/star-map.mjs) reads the [8192 × 4096 NASA OpenEXR](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004800/a004851/starmap_2020_8k.exr). It extracts 44,969 local brightness peaks at full resolution. Each peak stores a direction and color and may combine light from several stars.

The generator makes a separate diffuse layer for the Milky Way. It averages blocks of four samples in linear light and replaces bright outliers with the median-brightness sample from a patch about 1.4° across. This keeps bright stars from also appearing as large spots behind the points. A small smoothing filter reduces grain while retaining the galaxy's dust lanes. The generator compresses the dynamic range and stores the result as a lossless 4096 × 2048 WebP texture. Both layers ship with the offline app.

To rebuild, install the project dependencies with Node.js 24 and make FFmpeg with libwebp available. Download the linked OpenEXR file and run the following commands from the repository root.

```sh
node scripts/star-map.mjs /path/to/starmap_2020_8k.exr
node --test tests/sky.test.mjs
```
