import { Euler, Vector3 } from 'three';
import { dishAxis, dishRim } from './battleStation.ts';
import { worlds, type WorldName } from './starChart.ts';

export type Subject = WorldName | 'Death Star';
type Relay = {
  site: string;
  latitude: number;
  longitude: number;
  message: string;
  next: WorldName;
};

// The relays form a loop, so a pilot can pick up the trail on any world.
// Each clue can be solved from the destination notes on the chart.
export const relays: Record<WorldName, Relay> = {
  Tatooine: {
    site: 'Mos Eisley antenna', latitude: 16, longitude: 42,
    message: 'They’re following my ship. I split the route across twelve relays. Find the city on stilts in a sea without shores.',
    next: 'Kamino',
  },
  Kamino: {
    site: 'Storm buoy', latitude: -31, longitude: -74,
    message: 'The waves took my landing lights. Next stop, a city with no ground beneath it. Look between the cloud bands.',
    next: 'Bespin',
  },
  Bespin: {
    site: 'Cloud City weather vane', latitude: 28, longitude: 119,
    message: 'I traded my spare fuel for a mining code. It opens a platform over a river of molten rock.',
    next: 'Mustafar',
  },
  Mustafar: {
    site: 'Ore skimmer', latitude: -21, longitude: 84,
    message: 'My engines are running hot. I need snow, deep ice and a way into the old Rebel tunnels.',
    next: 'Hoth',
  },
  Hoth: {
    site: 'Echo Base repeater', latitude: 43, longitude: -107,
    message: 'The tunnels are empty. A map on the wall points to a temple in the jungle, under a red giant planet.',
    next: 'Yavin 4',
  },
  'Yavin 4': {
    site: 'Temple lookout', latitude: 5, longitude: -137,
    message: 'Something huge just blotted out the stars. I’ll lose my tail in the capital, where the streets light up the entire night side.',
    next: 'Coruscant',
  },
  Coruscant: {
    site: 'Traffic control tower', latitude: -34, longitude: 66,
    message: 'Too many eyes in these towers. Meet me under a protective dome in a desert scarred by war.',
    next: 'Mandalore',
  },
  Mandalore: {
    site: 'Dome transmitter', latitude: 38, longitude: 146,
    message: 'A Wookiee mechanic fixed my drive. I owe a delivery to the village in the wroshyr branches.',
    next: 'Kashyyyk',
  },
  Kashyyyk: {
    site: 'Canopy landing pad', latitude: -15, longitude: -91,
    message: 'A seed keeper came aboard. We’re flying low into fog so thick you can’t tell water from solid ground.',
    next: 'Dagobah',
  },
  Dagobah: {
    site: 'Sunken beacon', latitude: 34, longitude: 98,
    message: 'Swamp water flooded the seed vault. The Gungans can help. Look for bubbles of light beneath the lakes.',
    next: 'Naboo',
  },
  Naboo: {
    site: 'Lake hydrophone', latitude: -37, longitude: -123,
    message: 'The seeds are dry. They’re closing in again. I’m heading for a forest moon where rope bridges run between the trees.',
    next: 'Endor',
  },
  Endor: {
    site: 'Treetop listening post', latitude: 22, longitude: -62,
    message: 'I’ve gone silent above the trees. The trail starts under twin suns. Put all twelve pieces together to get my position.',
    next: 'Tatooine',
  },
};

export const rescue = {
  site: 'Courier found',
  message: 'Your signal led us out of the station’s shadow. The seed keeper just opened the vault. A tiny wroshyr has sprouted.',
};

export function readSignalLog(raw: string | null): Subject[] {
  try {
    const saved = JSON.parse(raw ?? 'null');
    if (!Array.isArray(saved)) return [];
    const log: Subject[] = [];
    for (const name of saved) {
      if (log.includes(name)) continue;
      if (worlds.some((world) => world.name === name) ||
          (name === 'Death Star' && log.length === worlds.length)) log.push(name);
    }
    return log;
  } catch {
    return [];
  }
}

export function nextClue(log: readonly Subject[]) {
  if (log.includes('Death Star')) return { ...rescue, from: 'Death Star' as const, next: null };
  if (log.length === worlds.length) {
    return {
      site: 'Final transmission',
      message: 'Look just above the forest moon, to the right. Find the small grey sphere and scan its dish.',
      from: null,
      next: 'Endor' as const,
    };
  }
  // Following a clue out of order must never strand the player at a
  // previously cleared relay. Resume the most recent unfinished lead.
  for (let i = log.length - 1; i >= 0; i--) {
    const name = log[i];
    if (name === 'Death Star') continue;
    const relay = relays[name];
    if (!log.includes(relay.next)) return { ...relay, from: name };
  }
  return {
    site: 'Missing courier',
    message: 'A courier has vanished. Trace the first signal where every antenna casts two shadows.',
    from: null,
    next: 'Tatooine' as const,
  };
}

export const initialRotation = { pitch: -0.12, yaw: 0 };
export const globeTilt = 0.18;
export const cameraDistance = 4;
export const globeFov = 32;
const radians = Math.PI / 180;
const scale = 50 / Math.tan(globeFov * radians / 2);
const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));

export function turnGlobe(rotation: typeof initialRotation, dx: number, dy: number) {
  return {
    pitch: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotation.pitch + dy)),
    yaw: wrap(rotation.yaw + dx),
  };
}

// Work in the same tilted local frame as the rendered globe. The final
// Y rotation brings the relay onto the meridian, then X centers it.
export function signalBearing(name: Subject, { pitch, yaw }: typeof initialRotation) {
  let point: Vector3;
  if (name === 'Death Star') {
    point = new Vector3(...dishAxis).normalize();
  } else {
    const { latitude, longitude } = relays[name];
    const lat = latitude * radians, lon = longitude * radians;
    point = new Vector3(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat));
  }
  point.applyEuler(new Euler(0, 0, globeTilt));
  const dx = wrap(-Math.atan2(point.x, point.z) - yaw);
  const dy = Math.asin(point.y) - pitch;
  const distance = Math.hypot(dx, dy);
  const locked = distance < 0.16;
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const direction = horizontal ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  // A tap on the direction control makes a bounded turn without overshooting.
  const step = distance < 0.64 ? 1 : 0.48 / distance;
  point.applyEuler(new Euler(pitch, yaw, 0, 'XYZ'));
  // The shader reflects the cap across its rim. Project the recessed
  // emitter and check that its line of sight clears the near lip.
  const station = name === 'Death Star';
  const radius = station ? 2 * dishRim - 1 : 1;
  const projection = scale * radius / (cameraDistance - radius * point.z);
  const lip = station ? (1 - dishRim) * Math.hypot(point.x, point.y) / Math.sqrt(1 - dishRim ** 2) : 0;
  return {
    locked,
    direction,
    angle: Math.atan2(dy, dx),
    stepX: dx * step,
    stepY: dy * step,
    strength: locked ? 100 : Math.max(1, 100 - Math.round(distance * 29)),
    // Hide the marker beyond the limb, even when it projects inside the disk.
    visible: point.z > radius / cameraDistance + lip,
    left: 50 + projection * point.x,
    top: 50 - projection * point.y,
  };
}

export type Bearing = ReturnType<typeof signalBearing>;
