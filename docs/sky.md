# The sky from the Solar System

Sky visualization by Ernie Wright, NASA/Goddard Space Flight Center Scientific Visualization Studio, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/). See [NASA's media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). NASA's map combines the positions, brightness and colors of about 1.7 billion stars from Hipparcos-2, Tycho-2, Gaia DR2 and supporting catalogs. Gaia data credit goes to the Gaia team and ESA.

## Projection and limits

Orbita uses the celestial version of the map. Right ascension increases to the left from zero at the image center. Declination runs from north at the top to south at the bottom. Orbita rotates these directions from the J2000 equator to the J2000 ecliptic using [JPL's adopted obliquity](https://ssd.jpl.nasa.gov/astro_par.html) of 84,381.448 arcseconds. Looking toward Sagittarius shows the Milky Way's central bulge and lanes of obscuring dust. The camera's perspective, orientation and off-center framing also apply to the sky.

This is a static sky from our neighborhood in the Milky Way. It omits parallax, proper motion, aberration and changes in the sky over geological time. Star colors, intensities and apparent sizes are adjusted for display. Use the map to recognize directions and star patterns. It cannot predict precise stellar positions or brightness for a given date.

## Offline data

The [generator](../scripts/star-map.mjs) reads the [8192 × 4096 NASA OpenEXR](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004800/a004851/starmap_2020_8k.exr). It averages blocks of four samples and compresses the dynamic range for a 4096 × 2048 WebP texture. It also computes 44,969 local brightness peaks from the full-resolution data to keep stars sharp at high magnification. Each peak stores its direction and color. A peak may combine light from several stars. Both layers ship with the offline app.

To rebuild, install the project dependencies with Node.js 24 and make FFmpeg with libwebp available. Download the linked OpenEXR file and run the following commands from the repository root.

```sh
node scripts/star-map.mjs /path/to/starmap_2020_8k.exr
node --test tests/sky.test.mjs
```
