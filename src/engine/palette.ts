import * as THREE from 'three';

export const TOY_COLORS = [
  '#FF5E5B', // Coral Pop
  '#FFCA3A', // Sunny Yellow
  '#00C49A', // Mint Fresh
  '#3A86FF', // Sky Toy Blue
  '#9B5DE5', // Berry Purple
  '#FF8C42', // Tangerine
  '#FF66B3', // Bubblegum
  '#6BCB77', // Apple Green
] as const;

export function pickToyColor(index?: number): string {
  if (typeof index === 'number') {
    return TOY_COLORS[((index % TOY_COLORS.length) + TOY_COLORS.length) % TOY_COLORS.length];
  }
  return TOY_COLORS[Math.floor(Math.random() * TOY_COLORS.length)];
}

/** Playful studio tabletop mat texture with crisp dots & subtle tactile grid */
export function createPlaymatTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm cream base
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 0, size, size);

  // Subtle pastel corner accents
  const grad = ctx.createRadialGradient(size / 2, size / 2, 120, size / 2, size / 2, size * 0.7);
  grad.addColorStop(0, 'rgba(255, 253, 247, 0)');
  grad.addColorStop(1, 'rgba(242, 232, 214, 0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Tactile subtle grid lines
  const cells = 16;
  const step = size / cells;
  ctx.strokeStyle = 'rgba(36, 41, 51, 0.055)';
  ctx.lineWidth = 2;
  for (let i = 1; i < cells; i++) {
    const pos = i * step;
    ctx.beginPath();
    ctx.moveTo(pos, 24);
    ctx.lineTo(pos, size - 24);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(24, pos);
    ctx.lineTo(size - 24, pos);
    ctx.stroke();
  }

  // Crisp polka-dots at intersections
  ctx.fillStyle = 'rgba(36, 41, 51, 0.14)';
  for (let x = 1; x < cells; x++) {
    for (let y = 1; y < cells; y++) {
      ctx.beginPath();
      ctx.arc(x * step, y * step, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Center playful target circle
  ctx.strokeStyle = 'rgba(255, 94, 91, 0.22)';
  ctx.lineWidth = 5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 145, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer playful border track
  ctx.strokeStyle = 'rgba(36, 41, 51, 0.12)';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const stripedBallCache = new Map<string, THREE.CanvasTexture>();

/** Glossy striped toy ball texture */
export function createStripedBallTexture(hexColor: string): THREE.CanvasTexture {
  const cached = stripedBallCache.get(hexColor);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, 512, 256);

  // Crisp playful white equator stripe
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 106, 512, 44);

  // Subtle dark accent pin-stripes
  ctx.fillStyle = 'rgba(36, 41, 51, 0.18)';
  ctx.fillRect(0, 102, 512, 4);
  ctx.fillRect(0, 150, 512, 4);

  // Cute playful dots along the equator
  ctx.fillStyle = hexColor;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(32 + i * 64, 128, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  stripedBallCache.set(hexColor, tex);
  return tex;
}

const blockCache = new Map<string, THREE.CanvasTexture>();

/** Tactile wooden painted toy block texture with inset bevel border */
export function createBlockTexture(hexColor: string): THREE.CanvasTexture {
  const cached = blockCache.get(hexColor);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, 256, 256);

  // Lighter inner face
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(22, 22, 212, 212);

  // Subtle chamfer edge highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);

  // Tactile center pip
  ctx.fillStyle = 'rgba(255, 253, 247, 0.55)';
  ctx.beginPath();
  ctx.arc(128, 128, 16, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  blockCache.set(hexColor, tex);
  return tex;
}

let pinTexture: THREE.CanvasTexture | null = null;

/** Classic glossy bowling pin texture with bright red neck stripes */
export function createBowlingPinTexture(): THREE.CanvasTexture {
  if (pinTexture) return pinTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#FF4757';
  ctx.fillRect(0, 62, 256, 18);
  ctx.fillRect(0, 90, 256, 14);

  pinTexture = new THREE.CanvasTexture(canvas);
  pinTexture.colorSpace = THREE.SRGBColorSpace;
  return pinTexture;
}

let bumperTopTexture: THREE.CanvasTexture | null = null;

/** Glowing concentric pinball bumper cap texture */
export function createBumperCapTexture(): THREE.CanvasTexture {
  if (bumperTopTexture) return bumperTopTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFCA3A';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FF5E5B';
  ctx.beginPath();
  ctx.arc(128, 128, 60, 0, Math.PI * 2);
  ctx.fill();

  // Star emblem in center
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 34 : 15;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  bumperTopTexture = new THREE.CanvasTexture(canvas);
  bumperTopTexture.colorSpace = THREE.SRGBColorSpace;
  return bumperTopTexture;
}
