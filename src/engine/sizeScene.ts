import { Group, OrthographicCamera, PerspectiveCamera, Scene, Vector3, type WebGLRenderer } from 'three';
import { createBodyArt, disposeBodyArt, updateBodyArt } from './bodyArt';
import { makePlanet, makeStar } from './exoArt';
import { sizeBody } from './sizeCatalog';
import type { Disk } from './sizeComparison';
import { spinPose } from './spinComparison';
import { Sky } from './sky';
import type { BodyClass } from '../types';

function world(index: number, light: Vector3) {
  const body = sizeBody(index);
  if (body.kind === 'planet' || body.kind === 'star') {
    const art = body.kind === 'planet' ? makePlanet(body.planet) : makeStar(body.star);
    const { group, dispose } = art;
    // ExoArt adds an opaque unit sphere followed by a luminous billboard.
    // Keep only the sphere visible so the measured limb stays exact.
    const [coreMesh, halo] = group.children;
    halo.visible = false;
    art.update(0, light);
    const bodyClass: BodyClass = body.kind;
    return { index, group, coreMesh, bodyClass, pos: group.position, mass: 0, dispose };
  }
  const solar = body.kind === 'solar';
  const bodyClass: BodyClass =
    !solar || index === 9 ? 'moon' : index === 0 ? 'star' : index >= 5 ? 'giant' : 'planet';
  // Use the catalog for materials only. A unit sphere avoids the small-rock
  // vertex displacement used on flybys. The layout applies the actual radius.
  const { group, coreMesh } = createBodyArt(bodyClass, 1, 0, {
    name: solar ? body.name : body.rawName,
    solarIndex: solar ? index : undefined,
    catalog: solar ? undefined : body.kind === 'moon' ? 'moon' : 'belt',
    flyby: true,
    hasRings: false,
  });
  // Compare spheres at mean radius with north up. Remove axial stretching
  // and hide rings, atmosphere and corona outside the limb.
  group.quaternion.identity();
  coreMesh.scale.setScalar(1);
  for (const child of group.children) child.visible = child === coreMesh;
  return { index, group, coreMesh, bodyClass, pos: group.position, mass: 0, dispose: () => disposeBodyArt(group) };
}

// A separate scene shares Orbitona's renderer. Its units are CSS pixels,
// so the ruler endpoints and both limbs stay aligned on high-DPI displays.
export class SizeScene {
  private scene = new Scene();
  private camera = new OrthographicCamera(0, 1, 0, -1, 1, 200000);
  private sky = new Sky(this.scene);
  private skyCamera = new PerspectiveCamera(31);
  private worlds: ReturnType<typeof world>[] = [];
  private lamp = {
    bodyClass: 'star' as const,
    group: new Group(),
    pos: new Vector3(-0.55, 0.38, 1).multiplyScalar(1e7),
    mass: 1,
  };
  angle = 0;
  spinHours?: number;

  constructor() {
    this.camera.position.z = 100000;
  }

  show(pair: [number, number], disks: [Disk, Disk], left: number, top: number) {
    // Create the new pair before releasing unused worlds so the shared
    // texture library survives switches between catalog objects.
    const next = pair.map((index, i) => {
      const body = this.worlds.find((w) => w.index === index) ?? world(index, this.lamp.pos);
      const { x, y, radius } = disks[i];
      // Put the smaller sphere fully in front. Depth doesn't change
      // apparent size in an orthographic projection.
      const other = disks[1 - i].radius;
      const front = radius < other || (radius === other && i === 0);
      body.pos.set(left + x, -top - y, front ? other + radius + 1 : 0);
      body.group.scale.setScalar(radius);
      if (!body.group.parent) this.scene.add(body.group);
      return body;
    });
    for (const old of this.worlds) {
      if (!next.includes(old)) {
        old.group.removeFromParent();
        old.dispose();
      }
    }
    this.worlds = next;
    updateBodyArt([this.lamp, ...this.worlds], 0);
  }

  render(renderer: WebGLRenderer) {
    const { clientWidth: width, clientHeight: height } = renderer.domElement;
    if (!width || !height || document.hidden) return;
    if (this.camera.right !== width || this.camera.bottom !== -height) {
      this.camera.right = width;
      this.camera.bottom = -height;
      this.camera.updateProjectionMatrix();
      this.skyCamera.aspect = width / height;
      this.skyCamera.updateProjectionMatrix();
    }
    this.sky.update(this.skyCamera, false, undefined, true);
    for (const body of this.worlds) {
      const entry = sizeBody(body.index);
      const pose = this.spinHours === undefined || entry.kind !== 'solar'
        ? null : spinPose(body.index, this.spinHours);
      // Pluto's high-resolution New Horizons hemisphere is centered at 180°.
      const pluto = entry.kind === 'kuiper' && entry.rawName === 'Pluto';
      const longitude = pluto ? Math.PI : body.index === 3 ? -0.3 : 0;
      body.group.rotation.z = pose?.roll ?? 0;
      body.coreMesh.rotation.y = (pose?.phase ?? this.angle) + longitude;
    }
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    for (const body of this.worlds) body.dispose();
    this.sky.dispose();
  }
}
