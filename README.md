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

The sandbox uses softened Newtonian gravity and a substepped velocity Verlet
integrator. The Solar System uses compressed masses, distances, radii and
playback speed chosen to keep the planets visible. The clock shows elapsed
playback time adjusted for the speed control. The visuals, including the black
hole, dust and gravity grid, are illustrative. The system supports 185 simulated
bodies and recycles small bodies first when the limit is reached.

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

Every push to `main` starts the [Pages workflow](https://github.com/DoomiestDoom/Demo-Deez/actions/workflows/pages.yml).
It installs dependencies from the lockfile, runs the unit tests, builds both
editions and tests the standalone file in Chrome. GitHub Pages publishes
`dist/` only after all checks pass.

To redeploy the current `main`, select **Run workflow** on the workflow page.
Check [revision.txt](https://doomiestdoom.github.io/Demo-Deez/revision.txt)
for the commit currently served by Pages.

## Verification

```sh
npm test
npm run build
npm run test:browser
```

The browser test runs the standalone file offline in an isolated Chrome or
Chromium session. Set `CHROME_BIN` if the browser is outside your PATH.
It checks touch selection, orbit completion, rewind, reload persistence and
snapshot import. The unit tests cover gravity, collisions, orbital stability,
the Figure Eight forecast and snapshot validation.
