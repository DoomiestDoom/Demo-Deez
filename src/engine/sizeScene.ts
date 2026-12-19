import { Group, OrthographicCamera, PerspectiveCamera, Scene, Vector3, type WebGLRenderer } from 'three';
import { createBodyArt, disposeBodyArt, updateBodyArt } from './bodyArt';
import { SOLAR_DATA } from './solarData';
import type { Disk } from './sizeComparison';
import { spinPose } from './spinComparison';
import { Sky } from './sky';
import type { BodyClass } from '../types';

function world(index: number) {
  const bodyClass: BodyClass = index === 0 ? 'star' : index === 9 ? 'moon' : index >= 5 ? 'giant' : 'planet';
  const { group, coreMesh } = createBodyArt(bodyClass, 1, 0, {
    name: SOLAR_DATA[index].name,
    solarIndex: index,
    flyby: true,
    hasRings: false,
  });
  // Compare spheres at mean radius with north up. Remove the polar
  // flattening and hide rings, atmosphere and corona outside the limb.
  group.quaternion.identity();
  coreMesh.scale.setScalar(1);
  for (const child of group.children) child.visible = child === coreMesh;
  return { index, group, coreMesh, bodyClass, pos: group.position, mass: 0 };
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
    // Reuse loaded textures on swap, resize or switching to overlay.
    for (const old of this.worlds) {
      if (!pair.includes(old.index)) {
        old.group.removeFromParent();
        disposeBodyArt(old.group);
      }
    }
    this.worlds = pair.map((index, i) => {
      const body = this.worlds.find((w) => w.index === index) ?? world(index);
      const { x, y, radius } = disks[i];
      // Put the smaller sphere fully in front. Depth doesn't change
      // apparent size in an orthographic projection.
      const other = disks[1 - i].radius;
      body.pos.set(left + x, -top - y, radius < other ? other + radius + 1 : 0);
      body.group.scale.setScalar(radius);
      if (!body.group.parent) this.scene.add(body.group);
      return body;
    });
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
      const pose = this.spinHours === undefined ? null : spinPose(body.index, this.spinHours);
      body.group.rotation.z = pose?.roll ?? 0;
      body.coreMesh.rotation.y = (pose?.phase ?? this.angle) + (body.index === 3 ? -0.3 : 0);
    }
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    for (const { group } of this.worlds) disposeBodyArt(group);
    this.sky.dispose();
  }
}
