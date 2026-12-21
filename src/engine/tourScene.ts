import type { BodyClass } from '../types';
import { Group, MathUtils, Matrix4, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { bodyArtReady, createBodyArt, disposeBodyArt, solarSpin, updateBodyArt } from './bodyArt';
import { componentStyle, makePlanet, makeStar, type ExoArt, type StarLight } from './exoArt';
import { Sky, type SkyMode } from './sky';
import { skyDirection } from './skyCoordinates';
import { DAYS_PER_UNIT, KM_PER_UNIT } from './solar';
import { SOLAR_DATA } from './solarData';
import { systemFor } from './tnoSystems';
import { discoveryPhase, flyby } from './tourCamera';
import type { TourDestination } from './tourCatalog';
import { composeSystem } from './tourSystem';
import type { TourQueue } from './tourQueue';

export interface TourOverlay {
  caption: (d: TourDestination) => void;
  pressed: () => boolean;
  frame: (fade: number, opacity: number, tag?: Vector3) => void;
}

function solarModel(title: string, index: number | undefined, belt: boolean, km?: number) {
  const bodyClass: BodyClass =
    index === 0 ? 'star' : index === undefined || index === 9 ? 'moon' : index >= 5 ? 'giant' : 'planet';
  // The geometry generator uses the physical size to decide when to roughen
  // a small world's silhouette. Normalize only after creating the mesh.
  const r = index === undefined ? (km || 50) / KM_PER_UNIT : 1;
  const art = createBodyArt(bodyClass, r, 0, {
    name: title,
    solarIndex: index,
    catalog: index === undefined ? (belt ? 'belt' : 'moon') : undefined,
    hasRings: index === 6,
    flyby: true,
  });
  art.group.scale.setScalar(1 / r);
  return { ...art, bodyClass, pos: art.group.position, mass: 1 };
}

function parentView({ parentIndex, parentName, title, radiusKm, axisKm, kind }: TourDestination) {
  if (kind !== 'moon' || !radiusKm || !axisKm) return;
  // Both distances in the Pluto system refer to its shared center of mass.
  const pluto = title === 'Charon' && parentName === 'Pluto' ? systemFor('Pluto')!.primary : undefined;
  const primary = parentIndex !== undefined ? SOLAR_DATA[parentIndex] : pluto;
  if (!primary?.radiusKm) return;
  const separation = axisKm + (pluto?.axisKm ?? 0);
  const angularScale = primary.radiusKm / separation;
  if (angularScale < 0.002 || separation / radiusKm > 30000) return;
  return {
    name: primary.name,
    radiusKm: primary.radiusKm,
    distance: separation / radiusKm,
    radius: primary.radiusKm / radiusKm,
    rise: radiusKm > 140 && angularScale < 0.14 ? MathUtils.clamp(0.28 / angularScale, 4, 40) : undefined,
  };
}

function shot(scene: Group, target: TourDestination, seed: number, path: number, discovery: boolean) {
  const { solarIndex, kind, title, component, host, star, planet, parentIndex, radiusKm } = target;
  const { transit, companions, sunrise } = composeSystem(target, seed, path);
  const primary = parentView(target);
  const type =
    kind === 'star'
      ? 'star'
      : solarIndex === 6
        ? 'rings'
        : (kind === 'moon' || kind === 'belt') && (!radiusKm || radiusKm < 300)
          ? 'rock'
          : 'world';
  const flight = flyby(seed, path, type, transit, sunrise ?? primary?.rise);
  const extras: ExoArt[] = [];
  const solar: ReturnType<typeof solarModel>[] = [];
  let cameraFrame: Quaternion | undefined;
  const lights: StarLight[] = [];
  const lamp = {
    group: new Group(),
    pos: flight.light.clone().multiplyScalar(1e7),
    mass: 1,
    bodyClass: 'star' as const,
  };
  const add = (art: ExoArt) => {
    extras.push(art);
    scene.add(art.group);
    return art.group;
  };
  if (planet) add(makePlanet(planet));
  else if (component || host || star) {
    add(
      makeStar(
        component
          ? componentStyle(component)
          : (host ?? {
              name: title,
              spectral: star!.spectral,
              temperature: null,
              radius: null,
            }),
      ),
    );
  } else {
    const body = solarModel(title, solarIndex, kind === 'belt', radiusKm);
    solar.push(body);
    scene.add(body.group);
    if (type === 'rings') cameraFrame = body.group.quaternion;
    if (discovery && target.id === 'belt/Pluto') {
      // Look north of Pluto's equator. The default path looks straight at
      // the unobserved south pole instead of the New Horizons mosaic.
      const north = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.5);
      cameraFrame = body.group.quaternion.clone().multiply(north);
    }
    if (cameraFrame) lamp.pos.applyQuaternion(cameraFrame);
    if (primary) {
      const parent = solarModel(primary.name, parentIndex, true, primary.radiusKm);
      parent.group.scale.multiplyScalar(primary.radius);
      if (primary.rise) {
        parent.pos.z = primary.distance;
        lamp.pos.set(seed % 2 ? -1 : 1, 0.45, -0.52).setLength(1e7);
      } else {
        const eye = new PerspectiveCamera();
        flight.sample(eye, 1.6, 0.6);
        parent.pos
          .copy(eye.position)
          .normalize()
          .negate()
          .add(new Vector3(-0.39, 0.12, 0).applyQuaternion(eye.quaternion))
          .setLength(primary.distance);
      }
      solar.push(parent);
      scene.add(parent.group);
    }
  }
  for (const companion of companions) {
    const node = add('planet' in companion ? makePlanet(companion.planet) : makeStar(companion.star));
    node.position.copy(companion.position);
    node.scale.setScalar(companion.radius);
    if ('star' in companion) lights.push({ position: node.position, luminosity: companion.luminosity });
  }

  const lit = [lamp, ...solar];
  const illumination = transit ? new Vector3(0, 0, -1) : flight.light;
  return {
    duration: flight.duration,
    get ready() {
      return solar.every((body) => bodyArtReady(body.group));
    },
    // Vary the field along the Galactic plane, keeping the selected drift
    // mode. The panorama is a backdrop as seen from our Solar System.
    backdrop: new Matrix4()
      .makeRotationAxis(skyDirection(266.41679758, -29.00785482), ((seed % 360) * Math.PI) / 180)
      .multiply(
        new Matrix4().makeRotationAxis(skyDirection(192.85948, 27.12825), (seed / 2 ** 32) * 2 * Math.PI),
      ),
    frame(camera: PerspectiveCamera, aspect: number, seconds: number, discoveryPhase?: number) {
      const tag = flight.sample(camera, aspect, discoveryPhase ?? seconds / flight.duration, discoveryPhase !== undefined);
      if (cameraFrame) {
        // Ring labels are already projected in the equivalent local frame.
        camera.position.applyQuaternion(cameraFrame);
        camera.quaternion.premultiply(cameraFrame);
        camera.updateMatrixWorld();
      }
      if (solar.length) {
        const days = seconds / 86400;
        if (solarIndex !== undefined)
          solar[0].coreMesh.rotation.y = (seed / 2 ** 32) * 2 * Math.PI + solarSpin(solarIndex) * days;
        updateBodyArt(lit, days / DAYS_PER_UNIT);
      }
      for (const art of extras) art.update(seconds, illumination, lights);
      return tag;
    },
    dispose() {
      for (const body of solar) {
        body.group.removeFromParent();
        disposeBodyArt(body.group);
      }
      for (const art of extras) art.dispose();
    },
  };
}

// Both viewers borrow the main renderer and keep their own camera and sky.
// Only the automatic screensaver consumes the saved tour queue.
class FlybyScene {
  private scene: Scene;
  private bodies = new Group();
  private camera = new PerspectiveCamera();
  protected sky: Sky;
  private shot?: ReturnType<typeof shot>;
  protected elapsed = 0;
  private last = 0;
  resetTime = () => {
    this.last = 0;
  };

  constructor(private owner?: FlybyScene) {
    // A gallery camera borrows the live sky, including its large panorama.
    // Each camera draws only its own bodies and keeps its own clock.
    this.scene = owner?.scene ?? new Scene();
    this.sky = owner?.sky ?? new Sky(this.scene);
    this.scene.add(this.bodies);
    this.bodies.visible = false;
    document.addEventListener('visibilitychange', this.resetTime);
  }

  protected advance(now: number, paused: boolean) {
    if (this.last && !paused) this.elapsed += Math.max(0, now - this.last) / 1000;
    this.last = now;
  }

  protected load(target: TourDestination, seed: number, path: number, discovery = false) {
    // Keep shared GPU textures alive across the cut, then release the
    // previous objects before rendering the new frame.
    const next = shot(this.bodies, target, seed, path, discovery);
    this.shot?.dispose();
    this.shot = next;
    this.elapsed = 0;
    return next.duration;
  }

  protected get ready() {
    return this.sky.ready && this.shot?.ready;
  }

  protected draw(renderer: WebGLRenderer, seconds: number, phase?: number) {
    const { width, height } = renderer.getRenderTarget() ?? renderer.domElement;
    const aspect = Math.max(0.1, width / Math.max(1, height));
    const tag = this.shot!.frame(this.camera, aspect, seconds, phase);
    this.sky.update(this.camera, false, this.shot!.backdrop);
    this.bodies.visible = true;
    try {
      renderer.render(this.scene, this.camera);
    } finally {
      this.bodies.visible = false;
    }
    return tag;
  }

  dispose() {
    document.removeEventListener('visibilitychange', this.resetTime);
    this.shot?.dispose();
    this.bodies.removeFromParent();
    if (!this.owner) this.sky.dispose();
  }
}

export class DiscoveryScene extends FlybyScene {
  private subject?: TourDestination;
  paused = false;
  covered = false;

  constructor(private renderer: WebGLRenderer, owner?: DiscoveryScene) {
    super(owner);
  }

  createPreviewScene() {
    return new DiscoveryScene(this.renderer, this);
  }

  get seconds() {
    return this.elapsed;
  }

  get skyMode() {
    return this.sky.mode;
  }

  show(target: TourDestination, seconds?: number) {
    if (target !== this.subject) {
      this.subject = target;
      // Returning to a subject restores its composition, even on another day.
      let seed = 0;
      for (const c of target.id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
      this.load(target, seed, 0, true);
    }
    // An explicit time freezes a shared frame, including at zero. Normal
    // editor and gallery transitions leave the current flyby untouched.
    if (seconds !== undefined) {
      this.elapsed = seconds;
      this.paused = true;
    }
  }

  private drawAt(renderer: WebGLRenderer, seconds: number) {
    this.draw(renderer, seconds, discoveryPhase(seconds, this.subject?.solarIndex === 6));
  }

  render(renderer: WebGLRenderer, now: number) {
    if (document.hidden || !this.subject) return;
    // Keep time current while the gallery or postcard covers the flyby.
    this.advance(now, this.paused || this.covered);
    if (!this.covered) this.drawAt(renderer, this.elapsed);
  }

  // Render the camera, spin and surface effects at the same instant
  // without seeking the live flyby or resizing its canvas.
  capture(width: number, height: number, seconds: number, sky: SkyMode = this.skyMode, scale = 1) {
    return this.sky.forPostcard(sky, scale, () => this.captureFrame(width * scale, height * scale, seconds));
  }

  private captureFrame(width: number, height: number, seconds: number) {
    if (!this.ready) return;
    const renderer = this.renderer;
    const previous = renderer.getRenderTarget();
    const target = new WebGLRenderTarget(width, height);
    const pixels = new Uint8Array(width * height * 4);
    try {
      renderer.setRenderTarget(target);
      this.drawAt(renderer, seconds);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
      if (renderer.getContext().isContextLost()) throw new Error('WebGL unavailable');
    } finally {
      renderer.setRenderTarget(previous);
      target.dispose();
    }
    // WebGL's origin is at the lower left. Export an opaque sky, including
    // true-black regions where no stars or diffuse light were drawn.
    const frame = new ImageData(width, height);
    const stride = width * 4;
    for (let y = 0; y < height; y++) {
      const offset = (height - 1 - y) * stride;
      frame.data.set(pixels.subarray(offset, offset + stride), y * stride);
    }
    for (let i = 3; i < frame.data.length; i += 4) frame.data[i] = 255;
    return frame;
  }
}

export class TourScene extends FlybyScene {
  private pending?: ReturnType<TourQueue['next']>;
  private manual = false;
  private duration = 0;

  constructor(
    private queue: TourQueue,
    private overlay: TourOverlay,
  ) {
    super();
  }

  step(direction: -1 | 1) {
    const stop = direction > 0 ? this.queue.next() : this.queue.previous();
    if (stop) this.pending = stop;
  }

  render(renderer: WebGLRenderer, now: number) {
    if (document.hidden) return;
    // Hold the scene until we can distinguish a tap from a swipe.
    this.advance(now, this.overlay.pressed());
    if (this.pending || this.elapsed >= this.duration) {
      this.manual = !!this.pending;
      const { index, seed, path } = this.pending ?? this.queue.next();
      this.pending = undefined;
      const target = this.queue.subjects[index];
      this.duration = this.load(target, seed, path);
      this.overlay.caption(target);
    }
    const tag = this.draw(renderer, this.elapsed);
    const remaining = this.duration - this.elapsed;
    // Shorten only the entrance fade when browsing by hand.
    const intro = this.manual ? this.elapsed * 3 : this.elapsed;
    this.overlay.frame(
      1 - MathUtils.smoothstep(Math.min(intro, remaining), 0, 0.68),
      MathUtils.smoothstep(intro, 0.22, 0.88),
      tag,
    );
  }
}
