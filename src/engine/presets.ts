import * as THREE from 'three';
import type { BodyClass, ScenePresetId, CameraPreset } from '../types';
import { DAYS_PER_SECOND, DAYS_PER_UNIT, solarBodies } from './solar.ts';
import type { OrbitalEngine } from './orbitalEngine';

export function pace(id: ScenePresetId) {
  if (id === 'solar') return DAYS_PER_SECOND / DAYS_PER_UNIT;
  return id === 'orrery' ? 0.045 : 0.38;
}

const distance: Record<ScenePresetId, number> = {
  solar: 1780,
  orrery: 132,
  binary: 122,
  figure8: 62,
  blackhole: 102,
  trojans: 93,
  galaxy: 115,
  challenge: 92,
};

// Fit the orbital plane across the screen without rolling the camera. On
// tall displays a higher vantage point separates the near and far arcs.
function portraitWeight(aspect: number) {
  return 1 - THREE.MathUtils.smoothstep(aspect, 0.5, 1);
}

function overviewFit(id: ScenePresetId, aspect: number) {
  const width = id === 'solar' ? 1.59 - 0.14 * portraitWeight(aspect) : 1.59;
  return Math.max(1, width / Math.max(0.32, aspect));
}

export function framing(id: ScenePresetId, aspect: number, view: CameraPreset | 'inner' = 'angled') {
  const pitch =
    view === 'top'
      ? 1.566
      : view === 'ecliptic'
        ? 0.09
        : id === 'figure8'
          ? 1.12
          : id === 'solar' || id === 'orrery'
            ? 0.42 + 0.52 * portraitWeight(aspect)
            : 0.62;
  const fit = overviewFit(id, aspect);
  const offset = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch));
  if (id === 'solar') {
    const span = view === 'top' ? 3000 : view === 'inner' ? 105 : distance.solar;
    const yaw = view === 'inner' ? 1.1 : -0.86;
    return offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiplyScalar(span * fit);
  }
  return offset.multiplyScalar(distance[id] * fit);
}

// Only an untouched preset follows the display's preferred viewing angle.
// A drag selects a custom direction that should survive folding or turning.
export function resizeOverview(offset: THREE.Vector3, id: ScenePresetId, from: number, to: number) {
  const length = offset.length() * (overviewFit(id, to) / overviewFit(id, from));
  if (id === 'solar' || id === 'orrery') {
    for (const view of ['angled', 'inner'] as const) {
      if (offset.angleTo(framing(id, from, view)) < 1e-6) {
        return offset.copy(framing(id, to, view)).setLength(length);
      }
    }
  }
  return offset.setLength(length);
}

// Distances, masses and radii are compressed independently for a readable toy system.
// Name, orbit, phase, mass, visual radius, texture, inclination
const planets: [string, number, number, number, number, number, number][] = [
  ['Mercury', 9, 2.65, 0.002, 0.67, 3, 0.055],
  ['Venus', 14.5, -2.75, 0.011, 1.1, 5, 0.012],
  ['Earth', 20, 0.62, 0.014, 1.44, 0, 0.0],
  ['Mars', 26, -0.66, 0.004, 0.98, 1, -0.025],
  ['Jupiter', 36, 2.58, 0.43, 2.98, 0, -0.01],
  ['Saturn', 45, 0.79, 0.18, 2.55, 1, 0.017],
  ['Uranus', 55, -2.51, 0.05, 1.96, 4, 0.018],
  ['Neptune', 65, -1.07, 0.047, 1.85, 2, -0.018],
];

export function populate(preset: ScenePresetId, G: number, spawn: OrbitalEngine['spawnBody']) {
  if (preset === 'solar') {
    const palettes = [0, 3, 5, 0, 1, 0, 1, 4, 2, 6];
    for (const { pos, vel, ...body } of solarBodies()) {
      const i = body.solarIndex;
      spawn(i === 0 ? 'star' : i <= 4 ? 'planet' : i === 9 ? 'moon' : 'giant', pos, vel, {
        ...body,
        paletteIdx: palettes[i],
        starVariant: 0,
        hasRings: i === 6,
      });
    }
  } else if (preset === 'orrery' || preset === 'challenge') {
    const sun = spawn('star', new THREE.Vector3(), new THREE.Vector3(), {
      name: 'Sun',
      mass: 460,
      radius: 4,
      starVariant: 0,
    });
    if (preset === 'challenge') return;
    const momentum = new THREE.Vector3();
    for (const [idx, [name, r, a, mass, radius, paletteIdx, tilt]] of planets.entries()) {
      const rotation = new THREE.Euler(tilt, 0, 0.125, 'ZXY');
      const pos = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(r).applyEuler(rotation);
      const speed = Math.sqrt((G * (sun.mass + mass)) / r);
      const vel = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(speed).applyEuler(rotation);
      spawn(idx < 4 ? 'planet' : 'giant', pos, vel, {
        name,
        radius,
        mass,
        paletteIdx,
        hasRings: name === 'Saturn',
      });
      momentum.addScaledVector(vel, mass);
    }
    sun.vel.copy(momentum).divideScalar(-sun.mass);
  } else if (preset === 'binary') {
    const m1 = 360;
    const m2 = 300;
    const M = m1 + m2;
    const sep = 15;
    const r1 = (sep * m2) / M;
    const r2 = (sep * m1) / M;
    const omega = Math.sqrt((G * M) / Math.pow(sep, 3));

    spawn('star', new THREE.Vector3(-r1, 0, 0), new THREE.Vector3(0, 0, -omega * r1), {
      name: 'Helios A',
      mass: m1,
      radius: 2.35,
      starVariant: 0,
    });
    spawn('star', new THREE.Vector3(r2, 0, 0), new THREE.Vector3(0, 0, omega * r2), {
      name: 'Rigel B',
      mass: m2,
      radius: 2.1,
      starVariant: 1,
    });

    // Circumbinary planets orbiting the twin stars!
    const rings = [24, 32, 42, 52];
    rings.forEach((r, idx) => {
      const a = idx * 1.55 + 0.4;
      const pos = new THREE.Vector3(Math.cos(a) * r, (idx - 1.5) * 1.2, Math.sin(a) * r);
      const spd = Math.sqrt((G * M) / r);
      const vel = new THREE.Vector3(-Math.sin(a) * spd, 0, Math.cos(a) * spd);
      spawn(idx % 2 === 0 ? 'planet' : 'giant', pos, vel, {
        paletteIdx: idx,
        hasRings: idx === 1,
      });
    });

    // Ring of circumbinary asteroids
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = 36.5 + Math.random() * 2.5;
      const pos = new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 1.6, Math.sin(a) * r);
      const spd = Math.sqrt((G * M) / r);
      spawn('asteroid', pos, new THREE.Vector3(-Math.sin(a) * spd, 0, Math.cos(a) * spd));
    }
  } else if (preset === 'blackhole') {
    const bhMass = 1200;
    spawn('blackhole', new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0), {
      name: 'Gargantua',
      mass: bhMass,
      radius: 2.2,
    });

    // Relativistic swirling accretion stream of luminous planetoids & comets
    const streamColors = ['#FFB703', '#FF6B35', '#ffd7a5', '#C084FC', '#FDE047'];
    for (let i = 0; i < 48; i++) {
      const a = i * 2.39996; // Golden-angle spiral spacing so particles never start overlapping
      const r = 11.5 + (i / 48) * 26;
      const y = (Math.random() - 0.5) * (r * 0.06);
      const pos = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const spd = Math.sqrt((G * bhMass) / r);
      const vel = new THREE.Vector3(-Math.sin(a) * spd, 0, Math.cos(a) * spd);
      spawn(i % 7 === 0 ? 'moon' : 'asteroid', pos, vel, {
        color: streamColors[i % streamColors.length],
        mass: 0.08,
        radius: i % 7 === 0 ? 0.34 : 0.22,
        isComet: i % 12 === 0,
      });
    }

    // 3 fast orbiting stars / rogue worlds
    [
      { r: 22, a: 0.5, cls: 'planet' as BodyClass, name: 'Miller', pal: 2 },
      { r: 34, a: 2.8, cls: 'giant' as BodyClass, name: 'Mann', pal: 3 },
      { r: 46, a: -1.4, cls: 'star' as BodyClass, name: 'S2-Star', pal: 1 },
    ].forEach((item) => {
      const pos = new THREE.Vector3(Math.cos(item.a) * item.r, 0, Math.sin(item.a) * item.r);
      const spd = Math.sqrt((G * bhMass) / item.r) * (item.cls === 'star' ? 0.85 : 1.0);
      const vel = new THREE.Vector3(-Math.sin(item.a) * spd, 0, Math.cos(item.a) * spd);
      spawn(item.cls, pos, vel, {
        name: item.name,
        mass: item.cls === 'star' ? 140 : item.cls === 'giant' ? 16 : 3,
        radius: item.cls === 'star' ? 1.65 : item.cls === 'giant' ? 1.3 : 0.8,
        starVariant: item.pal,
        paletteIdx: item.pal,
      });
    });
  } else if (preset === 'figure8') {
    // Exact Chenciner-Montgomery 3-Body Figure-8 Choreography!
    const L = 18;
    const M = 260;
    const vScale = Math.sqrt((G * M) / L);

    const x1 = 0.97000436 * L;
    const z1 = -0.24308753 * L;
    const vx3 = -0.93240737 * vScale;
    const vz3 = -0.86473146 * vScale;

    spawn('star', new THREE.Vector3(-x1, 0, -z1), new THREE.Vector3(-vx3 / 2, 0, -vz3 / 2), {
      name: 'Alpha',
      mass: M,
      radius: 1.75,
      starVariant: 0,
    });
    spawn('star', new THREE.Vector3(x1, 0, z1), new THREE.Vector3(-vx3 / 2, 0, -vz3 / 2), {
      name: 'Beta',
      mass: M,
      radius: 1.75,
      starVariant: 1,
    });
    spawn('star', new THREE.Vector3(0, 0, 0), new THREE.Vector3(vx3, 0, vz3), {
      name: 'Gamma',
      mass: M,
      radius: 1.75,
      starVariant: 2,
    });
  } else if (preset === 'trojans') {
    const sunMass = 500;
    const jupMass = 22;
    const R = 24;
    const omega = Math.sqrt((G * (sunMass + jupMass)) / Math.pow(R, 3));
    const rSun = (R * jupMass) / (sunMass + jupMass);
    const rJup = (R * sunMass) / (sunMass + jupMass);

    spawn('star', new THREE.Vector3(-rSun, 0, 0), new THREE.Vector3(0, 0, -omega * rSun), {
      name: 'Sol',
      mass: sunMass,
      radius: 2.7,
      starVariant: 0,
    });

    spawn('giant', new THREE.Vector3(rJup, 0, 0), new THREE.Vector3(0, 0, omega * rJup), {
      name: 'Jovian',
      mass: jupMass,
      radius: 1.55,
      paletteIdx: 0,
      hasRings: true,
    });

    // Inner rocky planet
    const rIn = 11.5;
    const vIn = Math.sqrt((G * sunMass) / rIn);
    spawn('planet', new THREE.Vector3(0, 0, rIn), new THREE.Vector3(-vIn, 0, 0), {
      name: 'Terra',
      paletteIdx: 0,
    });

    // L4 (+60 deg) and L5 (-60 deg) Trojan asteroid clouds!
    const trojanAngles = [Math.PI / 3, -Math.PI / 3];
    trojanAngles.forEach((baseAngle, groupIdx) => {
      const tint = groupIdx === 0 ? '#ffd7a5' : '#FFB703';
      for (let i = 0; i < 16; i++) {
        const a = baseAngle + (Math.random() - 0.5) * 0.28;
        const r = R + (Math.random() - 0.5) * 1.8;
        const pos = new THREE.Vector3(Math.cos(a) * r - rSun, (Math.random() - 0.5) * 0.8, Math.sin(a) * r);
        const v = omega * r;
        const vel = new THREE.Vector3(-Math.sin(a) * v, 0, Math.cos(a) * v);
        spawn('asteroid', pos, vel, { color: tint, mass: 0.05, radius: 0.25 });
      }
    });
  } else {
    // Galaxy Collision: two rotating miniature star clusters on a grazing encounter!
    const buildMiniGalaxy = (
      center: THREE.Vector3,
      driftVel: THREE.Vector3,
      coreMass: number,
      tiltX: number,
      tiltZ: number,
      tintA: string,
      tintB: string,
      starVariant: number,
      coreName: string,
    ) => {
      spawn('star', center, driftVel, {
        name: coreName,
        mass: coreMass,
        radius: 2.1,
        starVariant,
      });

      const rotQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ));
      const count = 30;
      for (let i = 0; i < count; i++) {
        const arm = i % 2;
        const t = i / count;
        const r = 5.2 + t * 14.5 + Math.random() * 1.4;
        const angle = arm * Math.PI + t * 4.2 + (Math.random() - 0.5) * 0.35;

        const localPos = new THREE.Vector3(
          Math.cos(angle) * r,
          (Math.random() - 0.5) * 0.7,
          Math.sin(angle) * r,
        );
        const spd = Math.sqrt((G * coreMass) / r);
        const localVel = new THREE.Vector3(-Math.sin(angle) * spd, 0, Math.cos(angle) * spd);

        localPos.applyQuaternion(rotQ).add(center);
        localVel.applyQuaternion(rotQ).add(driftVel);

        spawn(i % 6 === 0 ? 'moon' : 'asteroid', localPos, localVel, {
          color: i % 2 === 0 ? tintA : tintB,
          mass: 0.12,
          radius: i % 6 === 0 ? 0.36 : 0.25,
        });
      }
    };

    buildMiniGalaxy(
      new THREE.Vector3(-24, 2, -10),
      new THREE.Vector3(8.5, -0.4, 4.2),
      420,
      0.22,
      0.1,
      '#38BDF8',
      '#818CF8',
      1,
      'Andromeda Core',
    );
    buildMiniGalaxy(
      new THREE.Vector3(24, -2, 10),
      new THREE.Vector3(-8.5, 0.4, -4.2),
      380,
      -0.28,
      -0.15,
      '#FBBF24',
      '#FB7185',
      0,
      'Milky Core',
    );
  }
}
