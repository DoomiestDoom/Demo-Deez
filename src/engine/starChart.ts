import { randomStream } from './galaxy.ts';

// Generate a face-on spiral once. The smooth field bends the arms, the finer
// scales break the blue ridges into star clouds and carve out the dust lanes.
export function drawSpiral(canvas: HTMLCanvasElement) {
  const random = randomStream(1977);
  const size = canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(size, size);
  const grid = Float32Array.from({ length: 256 * 256 }, () => random() - 0.5);
  function noise(x: number, y: number) {
    const i = Math.floor(x), j = Math.floor(y);
    const a = (i + j * 256) & 65535;
    const u = x - i, v = y - j;
    return (grid[a] * (1 - u) + grid[(a + 1) & 65535] * u) * (1 - v) +
      (grid[(a + 256) & 65535] * (1 - u) + grid[(a + 257) & 65535] * u) * v;
  }
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size - 0.5, y = Math.floor(i / size) / size - 0.5;
    const r = Math.sqrt(x * x + y * y);
    if (r > 0.5) continue;
    const swell = noise(x * 12, y * 12);
    const cloud = noise(x * 30, y * 30) + 0.6 * noise(x * 81, y * 81) +
      0.42 * noise(x * 190, y * 190) + 0.3 * noise(x * 460, y * 460);
    const phase = Math.atan2(y, x) + 2.65 * Math.log(r + 0.045) + 0.38 * swell + 0.15 * cloud;
    const arms = Math.cos(phase * 3) + 0.44 * Math.sin(phase * 5 + 9 * r);
    const dust = clamp(0.8 * Math.sin(phase * 3) + cloud - 0.25);
    const fade = clamp((0.5 - r) * 7 + swell * 0.35);
    const light = fade * (1 - 0.82 * dust) * (0.75 + 0.87 * random());
    const disk = Math.max(0, 0.43 + 0.38 * arms + cloud * 0.48);
    const stars = light * (disk * disk + 3 * random() ** 36 * (0.3 + disk)) * (1 - 1.5 * r);
    const knots = stars * Math.max(0, noise(x * 45, y * 45) + cloud * 0.26 - 0.28);
    const core = Math.exp(-r * 17) * (0.55 + light) + 2 * Math.exp(-r * 75);
    image.data[4 * i] = 50 * stars + 216 * core + 350 * knots;
    image.data[4 * i + 1] = 101 * stars + 162 * core;
    image.data[4 * i + 2] = 167 * stars + 121 * core + 58 * knots;
    image.data[4 * i + 3] = 255 * clamp((0.5 - r) * 18);
  }
  ctx.putImageData(image, 0, 0);
}

export function drawStars(canvas: HTMLCanvasElement) {
  const random = randomStream(1980);
  const ctx = canvas.getContext('2d')!;
  const size = canvas.width = canvas.height = 1024;
  for (let i = 0; i < 3200; i++) {
    const x = random() * size, y = random() * size;
    const radius = 0.45 + random() ** 7 * 1.3;
    ctx.fillStyle = random() < 0.8 ? '#b0d9ff' : '#ffdbaf';
    ctx.globalAlpha = 0.25 + random() * 0.68;
    ctx.fillRect(x, y, radius, radius);
    if (radius > 1.65) {
      ctx.globalAlpha = 0.1;
      ctx.fillRect(x - 3, y, 8, 1);
      ctx.fillRect(x, y - 3, 1, 8);
    }
  }
}

// Schematic locations in percent of the chart. The markers are spread out
// so even the neighboring worlds in the south are usable on a phone.
export const worlds = [
  {
    name: 'Coruscant', x: 40, y: 39, terrain: 'City planet',
    note: 'The capital fills an entire planet. Even on the night side, whole districts glow like daylight.',
  },
  {
    name: 'Tatooine', x: 79, y: 71, terrain: 'Desert planet',
    note: 'Two suns beat down on the dunes. Beyond Mos Eisley, farmers pull water straight from the air.',
  },
  {
    name: 'Kamino', x: 90, y: 48, terrain: 'Ocean planet',
    note: 'Storms sweep across an ocean without shores. The cities stand on stilts above the waves.',
  },
  {
    name: 'Kashyyyk', x: 68, y: 38, terrain: 'Forest planet',
    note: 'On the Wookiee homeworld, entire settlements perch in the branches of towering wroshyr trees.',
  },
  {
    name: 'Yavin 4', x: 69, y: 13, terrain: 'Jungle moon',
    note: 'A red gas giant hangs over the jungle. Beneath the canopy, ancient temples sheltered a Rebel base.',
  },
  {
    name: 'Mandalore', x: 40, y: 12, terrain: 'Scarred planet',
    note: 'Generations of war left vast deserts on Mandalore. Its people built cities beneath protective domes.',
  },
  {
    name: 'Endor', x: 10, y: 32, terrain: 'Forest moon',
    note: 'High above the forest floor, rope bridges link villages hidden among the giant trees.',
  },
  {
    name: 'Bespin', x: 14, y: 56, terrain: 'Gas giant',
    note: 'There’s a narrow layer of breathable air in these clouds. That’s where Cloud City floats.',
  },
  {
    name: 'Hoth', x: 24, y: 75, terrain: 'Ice planet',
    note: 'Snow hides the entrances to Echo Base, a network of Rebel tunnels cut into the ice.',
  },
  {
    name: 'Mustafar', x: 42, y: 87, terrain: 'Volcanic planet',
    note: 'Lava cuts bright channels through the crust. Mining platforms skim the molten rivers for minerals.',
  },
  {
    name: 'Dagobah', x: 62, y: 84, terrain: 'Swamp planet',
    note: 'Look for a landing site through the fog. What seems like solid ground may be a pool of dark water.',
  },
  {
    name: 'Naboo', x: 51, y: 64, terrain: 'Lake planet',
    note: 'Cities line the riverbanks above the falls. Beneath the lakes, Gungan homes sit inside bubbles.',
  },
] as const;

export type WorldName = typeof worlds[number]['name'];
