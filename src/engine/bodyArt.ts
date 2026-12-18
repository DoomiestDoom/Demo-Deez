import * as THREE from 'three';
import type { BodyClass } from '../types';
import { createEarthMask, createNoiseVolume, noiseGLSL, planetGLSL } from './celestialTextures';
import { solarFrame } from './solarRotation';
export { solarSpin } from './solarRotation';

type Palette = [name: string, base: string, shadow: string, atmosphere: string, contrast: number];
const planets: Palette[] = [
  ['Earth', '#3368ad', '#237465', '#61beff', 1],
  ['Mars', '#ff995e', '#93432e', '#ff9266', 0.48],
  ['Ice', '#dbe7ff', '#398dc6', '#88dffe', 0.7],
  ['Mercury', '#d6c9b7', '#70645a', '#d2c5af', 0.1],
  ['Verdant', '#cecc93', '#33876a', '#77e2c1', 0.69],
  ['Venus', '#ffebbd', '#bd7637', '#ffd285', 0.85],
  ['Moon', '#e2dedb', '#797679', '#cad0df', 0.12],
];
const giants: Palette[] = [
  ['Jupiter', '#fff3d9', '#a35c3c', '#efb78e', 1],
  ['Saturn', '#fff3d1', '#bd8b59', '#ffdda2', 0.4],
  ['Neptune', '#499eff', '#2048bd', '#639bff', 0.2],
  ['Violet', '#dcbee8', '#643bc0', '#ba99ff', 0.65],
  ['Uranus', '#b8f4f7', '#6ab9ce', '#86e1ea', 0.14],
];
// Venus has very low visible cloud contrast. Natural-color Neptune is close to
// Uranus, with slightly more blue than its neighbor.
// https://science.nasa.gov/image-article/apod-2012-march-1-multicolor-venus/
// https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0
const solarColors: Partial<Record<number, Palette>> = {
  2: ['Venus', '#fff3d9', '#e0cda4', '#ffe9bf', 0.12],
  8: ['Neptune', '#a4d8e6', '#659ebc', '#84c4eb', 0.17],
};
const stars = [
  ['#fffbd9', '#ffa83f', '#ff5d13'],
  ['#f3ffff', '#65ceff', '#2e62ff'],
  ['#fff2d7', '#ff6e49', '#df2e21'],
  ['#ffffff', '#c4e7ff', '#6da9ff'],
];

const surfaceVertex = /* glsl */ `
  varying vec3 vPosition, vNormal, vEye;
  varying vec2 vUv;
  void main() {
    // Model-view translation is computed in double precision on the CPU.
    // This preserves close-up detail on tiny planets far from the origin.
    vec4 eye = modelViewMatrix * vec4(position,1.);
    vPosition = normalize(position);
    vNormal = normalize(normalMatrix * normal) * mat3(viewMatrix);
    vEye = -eye.xyz * mat3(viewMatrix);
    vUv = uv;
    gl_Position = projectionMatrix * eye;
  }
`;

const starFragment = /* glsl */ `
  ${noiseGLSL}
  varying vec3 vPosition, vNormal, vEye;
  uniform vec3 uCore, uFire, uGlow;
  void main() {
    vec3 p = normalize(vPosition);
    float face = max(0., dot(normalize(vNormal),normalize(vEye)));
    float t = uTime * .29;
    float activity = fbm(p * 5. + t);
    vec3 flow = 1.55 * (vec3(activity,fbm(p * 7.1 - t),fbm(p * 11.)) - .5);
    float cells = fbm(p * 21. + flow * 3.);
    float grain = fbm(p * 104. + 6. * flow + t * 4.);
    float filaments = 1. - smoothstep(.01,.06,abs(cells - .42));
    float heat = (activity - .5) * 1.06 + (cells - .5) * .69 + (grain - .5) * .62 + filaments * .11;
    heat += .23 + face * .65;
    vec3 gas = mix(uGlow, uFire, smoothstep(-.1,.38,heat));
    gas = mix(gas,uCore,smoothstep(.26,1.,heat));
    gas += uFire * .45 * smoothstep(.79,1.2,heat);
    gas += .65 * uCore * (1. - smoothstep(.06,.31,face));
    gl_FragColor = vec4(gas,1.);
  }
`;

// Camera-facing planes for the outer atmosphere and extended star corona.
// Center-plane depth leaves the opaque sphere and foreground objects intact.
const billboardVertex = /* glsl */ `
  uniform float uExtent, uFront, uFlattening;
  varying vec2 vPlane;
  varying vec3 vAxis;
  void main() {
    vec4 center = modelViewMatrix[3];
    float radius = length(modelViewMatrix[0].xyz);
    float distance = max(radius * 1.001,length(center.xyz));
    vec3 eye = -normalize(center.xyz);
    vec3 right = normalize(cross(vec3(0.,1.,0.),eye));
    vec3 up = cross(eye,right);
    center.xyz += eye * (uFront * radius);
    vPlane = position.xy * uExtent;
    float projected = radius * (distance - uFront * radius) / sqrt(distance * distance - radius * radius);
    vec3 offset = right * vPlane.x + up * vPlane.y;
    // Match the projected polar radius of an oblate planet's atmosphere.
    if (uFlattening > 0.) {
      vec3 pole = normalize(modelViewMatrix[1].xyz);
      vec3 projectedPole = pole - eye * dot(pole,eye);
      float d2 = dot(projectedPole,projectedPole);
      float shrink = 1. - sqrt(1. - d2 * uFlattening * (2. - uFlattening));
      offset -= projectedPole * (dot(projectedPole,offset) * shrink / max(d2,1e-6));
    }
    center.xyz += projected * offset;
    vAxis = normalize(mat3(viewMatrix) * vec3(.16,.92,-.36));
    gl_Position = projectionMatrix * center;
  }
`;

const coronaFragment = /* glsl */ `
  ${noiseGLSL}
  varying vec2 vPlane;
  uniform vec3 uCore, uFire, uGlow;
  void main() {
    float r = length(vPlane);
    if (r > 6.5) discard;
    float d = max(.0, r - 1.);
    vec3 glow = uGlow * (.38 * exp(-1.18 * d) + .12 * exp(-.47 * d));
    glow += uFire * .66 * exp(-6. * d) + .7 * uCore * exp(-32. * d);

    if (d < 2.6) {
      vec2 arc = normalize(vPlane);
      float t = uTime * .75;
      vec3 point = vec3(arc * 9.,t + d * 2.);
      float plume = fbm(point);
      float rays = fbm(vec3(arc * 53., t + 7. * d + .9 * plume));
      float sparks = smoothstep(.46,.74,plume * .65 + rays * .35);
      glow += (uGlow * 1.2 + uFire * .96) * sparks * exp(-4.5 * d);
      glow += .19 * uFire * smoothstep(.37,.79, rays) * exp(-1.8 * d);
      float loops = abs(fbm(vec3(vPlane * 18., t)) - .49);
      glow += uFire * .85 * (1. - smoothstep(.01,.12,loops)) * sparks * exp(-7. * d);
    }
    float spike = abs(vPlane.y) * 29. + d * .68;
    glow += uFire * .30 * exp(-spike);
    glow *= 1. - smoothstep(4.,6.5,r);
    gl_FragColor = vec4(glow,1.);
  }
`;

const planetFragment = /* glsl */ `
  ${noiseGLSL}
  ${planetGLSL}
  varying vec3 vPosition, vNormal, vEye;
  uniform vec3 uLight, uAir, uAxis;
  uniform bool uRings;
  void main() {
    vec3 p = normalize(vPosition);
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vEye);
    float view = clamp(dot(n,v),0.,1.);
    float water = 0.;
    vec3 albedo;
    if (uSurface == 0) albedo = earth(p,abs(p.y),water);
    else if (uSurface >= 10 || uSurface == 5) albedo = giant(p);
    else albedo = rocky(p);

    float incidence = dot(n,uLight);
    float day = smoothstep(-.35,.24,incidence);
    float direct = day * (.42 + .49 * sqrt(max(0.,incidence)));
    // Project the lit face onto the ring plane, casting a narrow equatorial shadow.
    float tilt = dot(uAxis,uLight);
    if (uRings && abs(tilt) > .001) {
      float distanceToRing = -dot(n,uAxis) / tilt;
      float r = length(n + uLight * distanceToRing);
      if (distanceToRing > 0.) direct *= 1. - .52 * smoothstep(1.25,1.55,r) * (1. - smoothstep(2.17,2.44,r));
    }
    float rim = pow(1. - view, 2.5);
    float air = uSurface == 0 ? 1. : uSurface >= 10 ? .33 : .56 * uContrast;
    vec3 ambient = vec3(.23,.25,.32) * (.50 + .77 * view);
    if (uSurface == 0) ambient += vec3(.08,.15,.28) * (1. - day);
    vec3 color = albedo * (direct + ambient);
    color += uAir * (.21 + .46 * day) * rim * (.51 + air);
    color += uAir * air * smoothstep(-.26,.02,incidence) * (1. - smoothstep(.02,.46,incidence)) * .19;
    color += vec3(.57,.75,1.) * water * pow(max(.0,dot(reflect(-uLight,n),v)),52.);
    gl_FragColor = vec4(color,1.);
  }
`;

const atmosphereFragment = /* glsl */ `
  varying vec2 vPlane;
  uniform vec3 uAir, uLight;
  uniform float uHaze;
  void main() {
    float d = length(vPlane) - 1.;
    float day = max(0.,dot(normalize(vPlane), (mat3(viewMatrix) * uLight).xy));
    float haze = .55 * exp(-max(0.,d) * 29.) + .24 * exp(-max(0.,d) * 6.);
    gl_FragColor = vec4(uAir * uHaze * (.27 + day) * haze * (1. - smoothstep(.3,.65,d)), 1.);
  }
`;

const ringFragment = /* glsl */ `
  ${noiseGLSL}
  uniform vec3 uAir, uLight;
  uniform bool uSaturn;
  varying vec3 vPoint;
  void main() {
    float r = length(vPoint);
    float edge = max(fwidth(r), .002);
    // Shadow of the giant on the far arc, with a soft penumbra.
    float shadow = smoothstep(.9,1.04,length(vPoint - min(dot(vPoint,uLight),0.) * uLight));
    float band = noise3(vec3(30. * r,.13,.55)) + noise3(vec3(87. * r,.2,.52));
    float inner = smoothstep(1.22,1.63,r);
    float cassini = smoothstep(.032 - edge,.032 + edge,abs(r - 2.04));
    float grain = .82 + .28 * (band - 1.);
    float density = (.4 + .59 * inner) * cassini;
    density *= 1. - .35 * smoothstep(2.04,2.14,r);
    density *= 1. - .7 * (1. - smoothstep(.008,.008 + edge,abs(r - 2.32)));
    density *= 1. - smoothstep(2.4,2.45,r);
    if (uSaturn) {
      // Main ring boundaries and Encke gap, in km from Saturn's center.
      // https://pds-rings.seti.org/saturn/saturn_rings_table.html
      float km = r * 58232.;
      float blur = max(50., .5 * fwidth(km));
      density = .28 * smoothstep(74491. - blur,74491. + blur,km);
      density += .71 * smoothstep(91975. - blur,91975. + blur,km);
      density *= 1. - .92 * smoothstep(117570. - blur,117570. + blur,km);
      density += .62 * smoothstep(122050. - blur,122050. + blur,km);
      density *= smoothstep(161. - blur,161. + blur,abs(km - 133584.));
      density *= 1. - smoothstep(136770. - blur,136770. + blur,km);
    }
    vec3 color = mix(uAir, vec3(1.,.98,.96), .23 + .27 * inner) * grain;
    gl_FragColor = vec4(color * (.19 + .95 * shadow),density);
  }
`;

const holeFragment = /* glsl */ `
  ${noiseGLSL}
  varying vec2 vPlane;
  varying vec3 vAxis;
  void main() {
    vec2 dir = length(vAxis.xy) < .001 ? vec2(.0,1.) : normalize(vAxis.xy);
    vec2 p = vec2(dot(vPlane,vec2(dir.y,-dir.x)),dot(vPlane,dir));
    float r = length(p);
    float tilt = max(.09, abs(vAxis.z));
    float y = vAxis.z < .0 ? -p.y : p.y;
    float discR = length(vec2(p.x,y / tilt));
    float photonR = abs(r - 1.);
    float arcR = 1.26 + (r - 1.) * 2.4;
    float theta = atan(y / tilt,p.x);
    float heat = (1. - smoothstep(1.2,4.6,discR)) * smoothstep(1.16,1.42,discR);
    // Light from behind the horizon bends into two arcs above and below it.
    float arc = exp(-max(.0,arcR - 1.3) * 1.65) * smoothstep(1.,1.1,r);
    float lens = arc * (1. - smoothstep(.32,.92,tilt)) * smoothstep(.03,.4,abs(p.y));
    if (y > 0. && r < 1.) heat = 0.;
    float ring = heat > lens ? discR : arcR;
    float swirl = theta + ring * 2.8 + uTime * .48;
    float grain = fbm(vec3(3. * vec2(cos(swirl),sin(swirl)),ring * 17.));
    float fuel = (grain + .36) * (.97 - .22 * tanh(p.x));
    float light = (heat + lens * 1.45) * fuel;
    vec3 color = vec3(1.,.34,.1) * .35 * exp(-1.9 * photonR) * smoothstep(.9,1.,r);
    color += mix(vec3(1.,.31,.05),vec3(1.,.94,.77),smoothstep(.60,1.33,light)) * light * 1.32;
    color += vec3(1.,.89,.65) * .96 * exp(-28. * photonR);
    gl_FragColor = vec4(color, 1.);
  }
`;

// Each luminous clump carries its own diffuse swarm through the encounter.
// These subpixel grains add depth without becoming separate gravity sources.
function galaxyDust(seed: number, tint: THREE.Color) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cloud = new THREE.BufferGeometry();
  const count = 240;
  const data = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = random() * 2 * Math.PI;
    const r = -Math.log(0.006 + 0.994 * random()) * 3.7;
    data[i * 3] = r * Math.sin(a);
    data[i * 3 + 1] = (random() - 0.5) * (0.42 * r + 0.8);
    data[i * 3 + 2] = r * Math.cos(a);
    sizes[i] = 0.5 + 1.3 * random() ** 3;
  }
  cloud.setAttribute('position', new THREE.BufferAttribute(data, 3));
  cloud.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  return new THREE.Points(
    cloud,
    new THREE.ShaderMaterial({
      uniforms: { uTint: { value: tint } },
      vertexShader: /* glsl */ `
      attribute float size;
      varying float vLight;
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        vLight = size * .52;
        gl_PointSize = clamp(45. * projectionMatrix[1][1] * size / -p.z, 1., 5.);
        gl_Position = projectionMatrix * p;
      }
    `,
      fragmentShader: /* glsl */ `
      varying float vLight;
      uniform vec3 uTint;
      void main() {
        float a = (1. - smoothstep(.0,.5,length(gl_PointCoord - .5))) * vLight;
        gl_FragColor = vec4(mix(uTint, vec3(1.),.32 * vLight), a);
      }
    `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

function cometTail(radius: number) {
  const tail = new THREE.PlaneGeometry(1, 1);
  tail.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 10 * radius), 11 * radius);
  // The engine aims local +Z away from the star. Spread the particles
  // perpendicular to this direction in camera space so the tail stays visible.
  return new THREE.Mesh(
    tail,
    new THREE.ShaderMaterial({
      uniforms: { uRadius: { value: radius } },
      vertexShader: /* glsl */ `
      uniform float uRadius;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 axis = modelViewMatrix[2].xyz;
        vec3 start = modelViewMatrix[3].xyz;
        vec3 side = normalize(cross(start, axis));
        vec3 point = start + uRadius * (20. * uv.y * axis + 7. * position.x * side);
        gl_Position = projectionMatrix * vec4(point,1.);
      }
    `,
      fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float x = 2. * vUv.x - 1., y = vUv.y;
        float ion = exp(-abs(x) / (.07 + .06 * y)) * pow(1. - y,1.4);
        float dust = exp(-abs(x - .62 * y * y) / (.15 + .33 * y)) * pow(1. - y,2.6);
        gl_FragColor = vec4(vec3(.39,.8,1.) * ion + vec3(.65,.55,.47) * dust,1.);
      }
    `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

interface ArtOptions {
  name?: string;
  solarIndex?: number;
  color?: string;
  starVariant?: number;
  paletteIdx?: number;
  hasRings?: boolean;
  isComet?: boolean;
  galaxy?: boolean;
}

interface BodyArt {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  tailMesh?: THREE.Mesh;
  accentColor: string;
}

interface LitBody {
  group: THREE.Group;
  bodyClass: BodyClass;
  pos: THREE.Vector3;
  mass: number;
}

const srgb = (hex: string) => new THREE.Color(hex).convertLinearToSRGB();
const ringAxis = new THREE.Vector3(-0.35, 1, -0.24).normalize();
const fallback = new THREE.Vector3(-0.6, 0.75, 0.55).normalize();
const lighting = new WeakMap<THREE.Group, THREE.Vector3>();
const clock = { value: 0 };
let atlas: { volume: THREE.Data3DTexture; coasts: THREE.CanvasTexture; refs: number } | null = null;

export function createBodyArt(
  bodyClass: BodyClass,
  radius: number,
  seed: number,
  options: ArtOptions = {},
): BodyArt {
  const { name, color, starVariant, paletteIdx, isComet } = options;
  const group = new THREE.Group();
  const frame = options.solarIndex === undefined ? null : solarFrame(options.solarIndex);
  if (frame) group.setRotationFromMatrix(frame.orientation);
  const light = fallback.clone();
  lighting.set(group, light);
  atlas ??= { volume: createNoiseVolume(), coasts: createEarthMask(), refs: 0 };
  atlas.refs++;
  const common = {
    uTime: clock,
    uNoise: { value: atlas.volume },
    uLight: { value: light },
  };

  function sphere(fragmentShader: string, uniforms: THREE.ShaderMaterialParameters['uniforms']) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 64, 40),
      new THREE.ShaderMaterial({ vertexShader: surfaceVertex, fragmentShader, uniforms }),
    );
    if (frame) {
      mesh.scale.set(frame.equatorial, frame.polar, frame.equatorial);
      mesh.rotation.y = frame.meridian;
    }
    group.add(mesh);
    return mesh;
  }

  function billboard(
    extent: number,
    fragmentShader: string,
    uniforms: THREE.ShaderMaterialParameters['uniforms'],
    front = 0,
  ) {
    const plane = new THREE.PlaneGeometry(2, 2);
    const sheet = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({
        vertexShader: billboardVertex,
        fragmentShader,
        uniforms: {
          ...uniforms,
          uExtent: { value: extent },
          uFront: { value: front },
          uFlattening: { value: frame ? 1 - frame.polar / frame.equatorial : 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sheet.scale.setScalar(radius * (frame?.equatorial ?? 1));
    plane.boundingSphere = new THREE.Sphere(new THREE.Vector3(), extent);
    group.add(sheet);
    return sheet;
  }

  function illuminateDust(accentColor: string) {
    const tint = srgb(accentColor);
    if (options.galaxy) group.add(galaxyDust(seed, tint));
    billboard(
      options.galaxy ? 22 : 5,
      /* glsl */ `
      uniform vec3 uTint;
      uniform float uExtent;
      varying vec2 vPlane;
      void main() {
        float d = length(vPlane);
        float glow = .88 * exp(-.82 * d * d) + .16 * exp(-3.1 * d / uExtent);
        vec3 color = mix(uTint, vec3(1.), .32 * glow);
        gl_FragColor = vec4(color * glow * (1. - smoothstep(.72,1.,d/uExtent)), 1.);
      }
    `,
      { uTint: { value: tint } },
      1,
    );
  }

  if (bodyClass === 'star') {
    const [core, fire, glow] = stars[(starVariant ?? seed) % stars.length];
    const uniforms = {
      ...common,
      uCore: { value: srgb(core) },
      uFire: { value: srgb(fire) },
      uGlow: { value: srgb(glow) },
    };
    const coreMesh = sphere(starFragment, uniforms);
    billboard(6.5, coronaFragment, uniforms);
    return { group, coreMesh, accentColor: color ?? fire };
  }

  if (bodyClass === 'blackhole') {
    const coreMesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 64, 40),
      new THREE.MeshBasicMaterial({ color: 0, fog: false }),
    );
    group.add(coreMesh);
    // The front arc of the accretion disk passes in front of the horizon.
    billboard(5, holeFragment, common, 1);
    return { group, coreMesh, accentColor: color ?? '#ffb16b' };
  }

  if (bodyClass === 'asteroid') {
    const accentColor = color ?? '#adbacd';
    if (accentColor !== '#adbacd') illuminateDust(accentColor);
    const coreMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius, 0),
      new THREE.ShaderMaterial({
        uniforms: { uLight: common.uLight, uTint: { value: srgb(accentColor) } },
        vertexShader: surfaceVertex,
        fragmentShader: /* glsl */ `
          uniform vec3 uTint, uLight;
          varying vec3 vNormal;
          void main() {
            gl_FragColor = vec4(uTint * (.32 + .76 * max(0.,dot(normalize(vNormal),uLight))),1.);
          }
        `,
      }),
    );
    group.add(coreMesh);
    return { group, coreMesh, accentColor };
  }

  const giant = bodyClass === 'giant';
  const palette = giant ? giants : planets;
  const named = palette.findIndex(([key]) => key === name);
  const index =
    bodyClass === 'moon' ? 6 : named >= 0 ? named : (paletteIdx ?? seed) % (giant ? giants.length : 6);
  const colors = options.solarIndex === undefined ? undefined : solarColors[options.solarIndex];
  const [, base, bands, air, contrast] = colors ?? palette[index];
  const accentColor = color ?? (isComet ? '#93e9ff' : air);
  const rings =
    giant && (options.hasRings ?? (index === 1 || (name !== palette[index][0] && seed % 3 === 1)));
  const uniforms = {
    ...common,
    uSurface: { value: giant ? index + 10 : index },
    uCoasts: { value: atlas.coasts },
    uBase: { value: srgb(base) },
    uBands: { value: srgb(bands) },
    uAir: { value: srgb(accentColor) },
    uContrast: { value: contrast },
    uRings: { value: rings },
    uAxis: { value: frame?.axis ?? ringAxis },
    uSaturn: { value: options.solarIndex === 6 },
  };
  const coreMesh = sphere(planetFragment, uniforms);
  if (!frame) {
    coreMesh.rotation.order = 'ZXY';
    coreMesh.rotation.z = rings ? 0.337 : giant ? -0.105 : -0.28;
    coreMesh.rotation.x = rings ? -0.223 : 0.08;
  }

  if (rings) {
    const belt = new THREE.Mesh(
      new THREE.RingGeometry(1.22, 2.45, 160),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: /* glsl */ `
          varying vec3 vPoint;
          void main() {
            vPoint = mat3(modelMatrix) * position / length(modelMatrix[0].xyz);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `,
        fragmentShader: ringFragment,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    belt.scale.setScalar(radius);
    if (frame) belt.rotation.x = -Math.PI / 2;
    else belt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ringAxis);
    group.add(belt);
  }

  const tailMesh = isComet ? cometTail(radius) : undefined;
  if (tailMesh) group.add(tailMesh);
  if (bodyClass === 'moon' && accentColor !== air) illuminateDust(accentColor);
  if (isComet || (bodyClass !== 'moon' && options.solarIndex !== 1)) {
    const haze = isComet ? 3 : giant ? 0.54 : contrast;
    billboard(1.65, atmosphereFragment, { ...uniforms, uHaze: { value: haze } });
  }
  return { group, coreMesh, tailMesh, accentColor };
}

export function updateBodyArt(bodies: readonly LitBody[], simTime: number) {
  clock.value = simTime;
  const stars = bodies.filter((b) => b.bodyClass === 'star' || b.bodyClass === 'blackhole');
  // Choose the brightest apparent source independently for each body.
  // This also avoids shader recompilation when the number of stars changes.
  for (const b of bodies) {
    if (b.bodyClass === 'star' || b.bodyClass === 'blackhole') continue;
    const direction = lighting.get(b.group);
    if (!direction) continue;
    direction.copy(fallback);
    let max = 0;
    for (const s of stars) {
      const distance = s.pos.distanceToSquared(b.pos);
      const intensity = distance > 0 ? s.mass / distance : 0;
      if (intensity > max) {
        max = intensity;
        direction.subVectors(s.pos, b.pos).normalize();
      }
    }
  }
}

export function disposeBodyArt(group: THREE.Group) {
  if (!lighting.delete(group)) return;
  group.traverse((node) => {
    if (!(node instanceof THREE.Mesh || node instanceof THREE.Points)) return;
    node.geometry.dispose();
    node.material.dispose();
  });
  if (atlas && --atlas.refs === 0) {
    atlas.volume.dispose();
    atlas.coasts.dispose();
    atlas = null;
  }
}
