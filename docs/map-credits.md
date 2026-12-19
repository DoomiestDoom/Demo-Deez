# Planet and Moon map credits

Orbitona includes nine unmodified 2048 × 1024 JPEGs and two 1024 × 512 JPEGs. Orbitona shades the
maps as the bodies rotate. Colors and cloud contrast are adjusted at
render time, particularly on Venus, Uranus and Neptune. Cloud patterns,
polar caps and snow cover do not track the selected date.

## Planets

[Solar System Scope](https://www.solarsystemscope.com/textures/) created
the following maps from NASA imagery and elevation data, with adjustments
to color and contrast and illustrative detail where coverage was incomplete.
All eight maps are licensed under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

- [Mercury](https://www.solarsystemscope.com/textures/download/2k_mercury.jpg)
- [Venus atmosphere](https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg)
- [Earth Day Map](https://www.solarsystemscope.com/textures/download/2k_earth_daymap.jpg)
- [Mars](https://www.solarsystemscope.com/textures/download/2k_mars.jpg)
- [Jupiter](https://www.solarsystemscope.com/textures/download/2k_jupiter.jpg)
- [Saturn](https://www.solarsystemscope.com/textures/download/2k_saturn.jpg)
- [Uranus](https://www.solarsystemscope.com/textures/download/2k_uranus.jpg)
- [Neptune](https://www.solarsystemscope.com/textures/download/2k_neptune.jpg)

The ice giant colors follow the [Oxford reconstruction of visible light
images](https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0).
The Earth map is a cloud-free composite with a separate simulated cloud layer.

## Moon

Ernie Wright (USRA) created the [CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/)
for NASA Goddard's Scientific Visualization Studio. Its
[lunar color map](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg)
uses the Lunar Reconnaissance Orbiter Camera mosaic from NASA, GSFC and
Arizona State University. NASA filled the polar regions with laser
altimeter reflectance data and adjusted the color for visualization.

See [NASA's image and media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).
Use of these images does not imply NASA endorsement.

## Pluto and Charon

NASA / Johns Hopkins University Applied Physics Laboratory / Southwest
Research Institute, New Horizons LORRI and MVIC instruments. The USGS
Astrogeology Science Center hosts the July 2017 global mosaics of
[Pluto](https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_mosaic_300m)
and [Charon](https://astrogeology.usgs.gov/search/map/charon_new_horizons_lorri_mvic_global_mosaic_300m).
Orbitona uses the unmodified 1024-pixel grayscale previews. Pluto spans
0° to 360° east and Charon spans −180° to 180° east. Color, shading
and the fill over unobserved southern latitudes are illustrative.

## Flyby gallery

The [gallery previews](../src/maps/discoveries.webp) are cropped, reduced
renders from Orbitona’s 3D flybys. They use the same maps credited above
and the [NASA SVS sky background](sky.md). Distant stars, exoplanets and
unmapped moons are artists’ impressions. After changing the featured
destinations, run `node scripts/discovery-previews.mjs` from the project
root with Chrome or Chromium installed to regenerate the previews.
