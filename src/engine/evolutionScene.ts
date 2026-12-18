import { PerspectiveCamera, Scene, Vector3, type WebGLRenderer } from 'three';
import { makeStar } from './exoArt';
import { Sky } from './sky';
import type { StellarSample } from './stellarTracks';

// Stage a magnified stellar portrait on the same WebGL/HDR output as
// the live scene. The adjacent orbit diagram uses the physical radius.
export class EvolutionScene {
  private scene = new Scene();
  private sky = new Sky(this.scene);
  private camera = new PerspectiveCamera(32, 1, 0.1, 100);
  private star: ReturnType<typeof makeStar>;
  private light = new Vector3();
  private size = 1;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(
    private frame: HTMLElement,
    name: string,
    sample: StellarSample,
  ) {
    this.camera.position.z = 10;
    this.star = makeStar({ name, spectral: null, ...sample });
    this.scene.add(this.star.group);
    this.show(sample);
  }
  show(s: StellarSample) {
    this.star.setSurface(s.temperature, s.radius, s.stage === 'White dwarf');
    this.size = Math.min(0.44, Math.max(0.075, 0.316 * Math.pow(s.radius, 0.18)));
  }
  render(renderer: WebGLRenderer, now: number) {
    const { clientWidth: w, clientHeight: h } = renderer.domElement;
    if (!w || !h) return;
    const box = this.frame.getBoundingClientRect();
    const x = box.left + box.width / 2,
      y = box.top + box.height / 2;
    const pixels = this.size * Math.min(box.width, box.height);
    const focal = (0.5 * h) / Math.tan((this.camera.fov * Math.PI) / 360);
    this.camera.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h);
    this.star.group.scale.setScalar((10 * pixels) / Math.hypot(focal, pixels));
    const seconds = this.reduced ? 0 : now / 1000;
    this.star.group.rotation.set(0.14, seconds * 0.015, -0.17);
    this.star.update(seconds, this.light);
    this.sky.update(this.camera);
    renderer.render(this.scene, this.camera);
  }
  dispose() {
    this.star.dispose();
    this.sky.dispose();
  }
}
