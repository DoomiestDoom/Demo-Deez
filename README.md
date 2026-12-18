# Orbita

[Launch Orbita](https://doomiestdoom.github.io/Demo-Deez/) · [Standalone edition](https://doomiestdoom.github.io/Demo-Deez/Orbita.html)

Orbita is a 3D gravity sandbox for desktop and touch screens. Launch a planet,
watch its path change as the stars move, then rewind and try a different speed.

![Solar System in Orbita](docs/solar-system.png)

[Portrait preview](docs/portrait.png)

## Open Orbita

Open `dist/Orbita.html` in a WebGL 2 browser to play offline. That single file
contains the renderer, procedural textures, interface and fonts. If you're
starting from source, use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For the optimized site and standalone file,
run `npm run build`. Use `npm run preview` to serve the site locally.

## Explore the Solar System

The Sun, eight planets and Moon start at **1 January 2026, 00:00 TDB**.
At 1× speed the simulation advances four days per second of playback. The
date on screen is the simulated date. Reset returns to the starting epoch.

- **Full system** frames Neptune's orbit. Choose **Inner planets** to see
  Mercury through Mars. Both views use a single distance scale.
- **Enlarged** makes distant bodies visible without changing their positions,
  gravitational pull or collision radii. Click it for **True sizes**. At this
  scale, even Earth can be smaller than a pixel.
- Open **View options** and choose a body for a close look. **Earth & Moon**
  frames the lunar orbit. Click a name to see speed, radius, distance and
  orbital estimates. Inclinations use the J2000 ecliptic as their reference.
- **Orrery** keeps the original compressed layout and loads older Solar System
  saves. Use it to see the eight planets together at larger apparent sizes.

## Try a first orbit

Choose **Orbit Challenge** from the Solar System menu. Tap a short distance
from the Sun to start a near-circular orbit, or drag to aim a launch. Watch
the forecast color and speed as you drag. Complete one revolution to win.
Try changing gravity or sending a rogue star through the system.

The other scenes include Solar System, Binary Stars, Black Hole, Figure Eight,
Trojans and Galaxy Collision. Try Figure Eight with trails enabled to see three
stars trace the same path.

| Control | Action |
| --- | --- |
| Explore · 3 | Select a body or its name, follow it, inspect its orbit or change its velocity. |
| Slingshot · 1 | Choose a body, mass, radius and name. Drag to set the launch velocity. |
| Orbit drop · 2 | Place a body in orbit around the strongest nearby attractor. |
| Gravity well · 4 | Hold to attract bodies or switch to repel. |
| Asteroid belt · 5 | Drag outward to set the size of a ring. |
| Supernova · 6 | Select a body to detonate it. |
| Space · Z · R | Pause or resume, rewind one checkpoint, reset the current scene. |
| E · Q | Trigger a comet shower or a rogue star. |
| G · T · V · L | Toggle the gravity grid, motion trails, vectors and names. |
| C · H · Esc | Center the view, hide or show the interface, close a panel or return to Explore. |

Drag in Explore to rotate. Right-drag rotates with any tool, middle-drag pans,
and scrolling or pinching zooms. Hold Shift to invert orbit, belt or gravity
well direction. On touch screens use the direction controls instead.

## Save, rewind and share

- **Save and load** stores named snapshots in the current browser. A snapshot
  includes the camera, settings, body positions, velocities and challenge progress.
  Loading pauses the scene. Motion trails and short-lived visual effects start fresh.
- **Rewind** keeps up to 60 checkpoints in memory. It records about once per
  second during playback and before actions such as launching or clearing bodies.
  Continuing from a checkpoint starts a new timeline.
- **Share** encodes a snapshot in a URL fragment when served over HTTP. The
  recipient needs access to the same site. Links to localhost only work with
  a matching local server. Large systems can produce long links.
- The standalone file shares a snapshot code instead. Paste a code or a link
  into **Save and load → Open a link or snapshot code**. No account or upload
  is required.

## Model and implementation

The Solar System starts with [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/manual.html)
positions and velocities relative to the Solar System barycenter. The
[initial data](src/engine/solarData.ts) include the exact query settings,
[gravitational parameters](https://ssd.jpl.nasa.gov/astro_par.html) and
[mean radii](https://ssd.jpl.nasa.gov/planets/phys_par.html). Earth and the
Moon move separately. Mars and the four giant planets each represent a
planetary system at its center of mass. Their displayed radii describe the
planets alone. [Rotation axes and rates](src/engine/solarRotation.ts) use
[JPL's planetary constants](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc).
Axes stay fixed at the epoch. Surface textures and atmospheres are illustrative.

The [integrator](src/engine/physics.ts) advances all ten bodies together.
It uses a fourth-order composition of velocity Verlet for Newtonian gravity,
the leading solar relativistic correction and Earth's quadrupole term for
the Moon. Steps span at most 36 simulated minutes. An [independent check](tests/solar.test.mjs)
compares Sun-relative positions against Horizons on 1 January 2027. At
that date, all eight planet positions were within 1 km and the Moon within
5 km. Errors vary with time. Asteroids, higher-order terms and most
individual satellites are omitted. Editing the system changes its future.

The sandbox scenes use softened gravity, velocity Verlet and a playback
clock in model units. The black hole, dust and gravity grid are illustrative.
The engine supports 185 bodies and recycles small bodies first at the limit.

Orbital paths are instantaneous two-body estimates. Trails record actual motion.
The slingshot predicts moving bodies through the first contact using a copy of
the simulation. In dense systems it simplifies interactions between the lightest
bodies. It approximates other bodies' shattering by their combined center of mass.

- [Physics and forecasts](src/engine/physics.ts)
- [Initial conditions and framing](src/engine/presets.ts)
- [Planet and star materials](src/engine/bodyArt.ts), [textures](src/engine/celestialTextures.ts) and [sky](src/engine/sky.ts)
- [Snapshots and history](src/engine/snapshots.ts)
- [Scene controller](src/engine/orbitalEngine.ts) and [audio](src/engine/sound.ts)
- [App](src/App.tsx) and [control panels](src/controls.tsx)

## Publish to GitHub Pages

Run `npm run deploy` from the project root after pushing the source. It runs
the unit tests, builds both editions and pushes the contents of `dist/` to
`origin/gh-pages`. GitHub Pages serves the root of that branch. Pushing
`main` alone leaves the live site unchanged.

## Verification

```sh
npm test
npm run build
npm run test:browser
```

The browser test runs the standalone file offline in an isolated Chrome or
Chromium session. Set `CHROME_BIN` if the browser is outside your PATH.
It checks true sizes, planetary readings, lunar distance, touch selection,
orbit completion, rewind, reload persistence and snapshot import. The unit
tests cover gravity, collisions, orbital stability, the solar ephemeris,
the Figure Eight forecast and snapshot validation.
