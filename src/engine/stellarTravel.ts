import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Points,
  ShaderMaterial,
  Vector3,
  AdditiveBlending,
} from 'three';
import type { PerspectiveCamera } from 'three';
import { skyDirection } from './skyCoordinates.ts';
import { STARS, type Star } from './stars.ts';
import { hostForStar, starForHost, type Host, type Planet } from './exoplanets.ts';
import { anchorFor, multipleFor } from './multipleSystems.ts';
import type { Multiple } from './multipleTypes.ts';

export type Destination = { host: Host; star?: Star; planet?: Planet };
export const SYSTEM_EPOCH_JD = 2461041.5; // 1 Jan 2026, 00:00 TDB

export function destination(host: Host): Destination {
  return { host, star: starForHost(host) };
}

export function multipleDestination(system: Multiple): Destination {
  const origin = anchorFor(system);
  return 'planets' in origin ? destination(origin) : fromStar(origin);
}

export function fromStar(star: Star): Destination {
  const host = hostForStar(star);
  if (host) return { host, star };
  return {
    star,
    host: {
      name: star.name,
      aliases: star.aliases,
      stars: 1,
      raDeg: star.raDeg,
      decDeg: star.decDeg,
      distanceLy: star.distanceLy,
      mass: null,
      radius: null,
      temperature: null,
      spectral: star.spectral,
      planets: [],
    },
  };
}

export function coordinates({ host, star }: Destination) {
  const dir =
    star?.direction ??
    (host.raDeg !== null && host.decDeg !== null ? skyDirection(host.raDeg, host.decDeg) : null);
  const distance = star?.distanceLy ?? host.distanceLy;
  return dir && distance !== null && distance > 0 ? dir.clone().multiplyScalar(distance) : null;
}

// Express catalog positions in the system's local frame. An observer on
// Earth is on +Z, so orbital inclinations keep their conventional meaning.
export function travelFrame(point: Vector3) {
  const z = point.clone().normalize().negate();
  const pole = skyDirection(0, 90);
  if (Math.abs(z.dot(pole)) > 0.9999) pole.copy(skyDirection(0, 0));
  const x = pole.cross(z).normalize();
  const y = z.clone().cross(x);
  return new Matrix4().makeBasis(x, y, z).transpose();
}

export const AU_PER_LY = (365.25 * 86400 * 299792.458) / 149597870.7;

export class TravelSky {
  readonly field: Points<BufferGeometry, ShaderMaterial>;
  readonly distance: number | null;
  readonly approach: Vector3;
  private basis = new Matrix4();
  private end = new Vector3();
  private start = new Vector3();
  private projection = new Matrix4();
  private view = new Matrix4();
  private steady = false;
  private offset = new Vector3();

  constructor(to: Destination, from?: Destination) {
    const multiple = multipleFor(to.host.name);
    const target = coordinates(to);
    const source = from ? coordinates(from) : new Vector3();
    this.distance = target && source ? target.distanceTo(source) : null;
    if (target) {
      this.end.copy(target);
      this.start.copy(source ?? target);
      const reference = multiple && coordinates(multipleDestination(multiple));
      this.basis.copy(travelFrame(reference ?? target));
    }
    this.approach = this.start.clone().sub(this.end).applyMatrix4(this.basis).normalize();
    if (!this.approach.lengthSq()) this.approach.set(0, 0, 1);
    const pos: number[] = [],
      photometry: number[] = [];
    if (target) {
      for (const s of STARS) {
        if (s.id === to.star?.id || !s.distanceLy || s.magnitude === null) continue;
        if (multiple && multipleFor(hostForStar(s)?.name ?? s.name) === multiple) continue;
        const p = s.direction.clone().multiplyScalar(s.distanceLy);
        if (p.distanceToSquared(target) < 1e-10) continue;
        p.toArray(pos, pos.length);
        photometry.push(s.magnitude - 5 * Math.log10(s.distanceLy), s.bv ?? 0.65);
      }
      pos.push(0, 0, 0);
      photometry.push(4.83 - 5 * Math.log10(3.26156 * 10), 0.65);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geometry.setAttribute('photometry', new Float32BufferAttribute(photometry, 2));
    const material = new ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
      toneMapped: false,
      uniforms: {
        observer: { value: this.offset },
        frame: { value: this.projection },
        pixel: { value: Math.min(2, devicePixelRatio) },
      },
      vertexShader: `
      uniform vec3 observer;
      uniform mat4 frame;
      uniform float pixel;
      attribute vec2 photometry;
      varying vec3 tint;
      void main(){
        vec3 d=position-observer;
        float mag=photometry.x+2.17147241*log(max(.0001,length(d)));
        float light=(1.-smoothstep(-1.,8.8,mag))*smoothstep(.0001,.01,length(d));
        tint=light*mix(vec3(.53,.74,1.),vec3(1.,.67,.42),smoothstep(-.15,1.8,photometry.y));
        vec4 p=frame*vec4(d/max(length(d),.0001),1.);
        gl_Position=p.xyww;
        gl_PointSize=pixel*(3.5+4.5*light);
      }`,
      fragmentShader: `varying vec3 tint;
      void main(){
        vec2 offset=gl_PointCoord-.5;
        float r=dot(offset,offset);
        gl_FragColor=vec4(tint*(exp(-72.*r)+.05*exp(-13.*r)),1.);
      }`,
    });
    this.field = new Points(geometry, material);
    this.field.frustumCulled = false;
    this.field.renderOrder = -10;
  }
  update(camera: PerspectiveCamera, remaining: number, rotating: boolean) {
    this.offset.copy(this.end).lerp(this.start, remaining);
    if (rotating || !this.steady) this.view.copy(camera.matrixWorldInverse).setPosition(0, 0, 0);
    this.steady = !rotating;
    this.projection.copy(camera.projectionMatrix).multiply(this.view).multiply(this.basis);
  }
  dispose() {
    this.field.geometry.dispose();
    this.field.material.dispose();
  }
}
