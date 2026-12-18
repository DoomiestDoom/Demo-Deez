// Convert the NASA SVS 8K J2000 sky into a diffuse layer and bright point
// samples. Both layers retain the source projection. See docs/sky.md.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

const source = readFileSync(process.argv[2]);
assert.equal(
  createHash('sha256').update(source).digest('hex'),
  'dc6c4f413e85707a29a25a9451148154554ecca2c996f84fa8f47b65ef9ff7c4',
  'Expected the original NASA starmap_2020_8k.exr',
);
const { width, height, data } = new EXRLoader().parse(source.buffer);
const pixels = new Float16Array(data.buffer);
assert.equal(pixels.length, width * height * 4);

// EXRLoader reads linear RGBA south to north. Locate local maxima and
// refine the direction to the flux-weighted centroid in a 3 × 3 patch.
const brightness = (i) => 0.25 * pixels[i] + 0.6 * pixels[i + 1] + 0.15 * pixels[i + 2];
const neighbors = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].filter((dx) => dx || dy).map((dx) => [dx, dy]));
const index = (x, y) => y * width + ((x + width) % width);
const peaks = [];
const brightPixels = new Set();
function centroid(x, y, peak) {
  if (peak < 0.65) {
    let u = 0,
      v = 0,
      sum = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const flux = brightness(4 * index(x + dx, y + dy));
        u += flux * dx;
        v += flux * dy;
        sum += flux;
      }
    if (peak - (sum - peak) / 8 < 0.024) return null;
    return [x + u / sum, y + v / sum];
  }
  // Saturated stars can span many pixels, particularly near the poles.
  // Calculate a single centroid over the entire contiguous bright region.
  let u = 0,
    v = 0,
    sum = 0;
  const queue = [y * width + x];
  while (queue.length) {
    const pixel = queue.pop();
    if (brightPixels.has(pixel) || pixel < 0 || pixel >= width * height) continue;
    const flux = brightness(4 * pixel);
    if (flux < 0.35) continue;
    brightPixels.add(pixel);
    const px = pixel % width;
    const py = Math.floor(pixel / width);
    // Average across the ±180° seam in the peak's local longitude.
    u += flux * (px - width * Math.round((px - x) / width));
    v += flux * py;
    sum += flux;
    for (const [dx, dy] of neighbors) queue.push(index(px + dx, py + dy));
  }
  return sum ? [u / sum, v / sum] : null;
}
for (let y = 1; y < height - 1; y++) {
  for (let x = 0; x < width; x++) {
    const i = 4 * (y * width + x);
    const peak = brightness(i);
    if (peak < 0.06) continue;
    // Choose a single winner in a saturated patch.
    if (
      neighbors.some(([dx, dy]) => {
        const j = 4 * index(x + dx, y + dy);
        return j < i ? brightness(j) >= peak : brightness(j) > peak;
      })
    )
      continue;
    const center = centroid(x, y, peak);
    if (!center) continue;
    const px = Math.round(((center[0] + 0.5) * 65536) / width) & 65535;
    const py = Math.round(((center[1] + 0.5) * 65536) / height);
    const color = [0, 1, 2].map((c) => Math.round(255 * Math.sqrt(pixels[i + c])));
    peaks.push(px & 255, px >> 8, py & 255, py >> 8, ...color);
  }
}
writeFileSync('src/maps/starPeaks.bin', Uint8Array.from(peaks));
console.log(peaks.length / 7, 'bright peaks');

// Integrate 2 × 2 samples in linear light and write north first.
const w = width / 2;
const h = height / 2;
const channels = new Float32Array(w * h * 3);
const luminance = new Float32Array(w * h);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = 4 * ((height - 2 - y * 2) * width + x * 2);
    const o = 3 * (y * w + x);
    for (let c = 0; c < 3; c++) {
      const j = i + c;
      channels[o + c] = (pixels[j] + pixels[j + 4] + pixels[j + 4 * width] + pixels[j + 4 * width + 4]) / 4;
    }
    luminance[y * w + x] = 0.25 * channels[o] + 0.6 * channels[o + 1] + 0.15 * channels[o + 2];
  }
}

// Isolated stars already have point sprites. Clip their light against the
// median of a surrounding patch roughly 1.4 degrees across. Replace
// outliers with the median sample's color to avoid leaving a tinted halo.
// Sample farther apart in right ascension toward the poles.
const sample = (x, y) => Math.min(h - 1, Math.max(y, 0)) * w + ((x + w) % w);
const patch = new Float32Array(25);
const indices = new Uint32Array(25);
const clipped = channels.slice();
for (let y = 0; y < h; y++) {
  const step = Math.min(Math.floor(w / 6), Math.round(4 / Math.sin(((y + 0.5) * Math.PI) / h)));
  for (let x = 0; x < w; x++) {
    let n = 0;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        indices[n] = sample(x + dx * step, y + dy * 4);
        patch[n] = luminance[indices[n]];
        n++;
      }
    const median = patch.sort()[12];
    const i = y * w + x;
    if (luminance[i] <= 1.4 * median) continue;
    const j = indices.find((k) => luminance[k] === median);
    for (let c = 0; c < 3; c++) clipped[i * 3 + c] = channels[j * 3 + c];
  }
}

// Smooth the unresolved starlight with a separable binomial filter before
// compressing its dynamic range. Wrap at the right ascension seam.
function smooth(input, horizontal) {
  const output = new Float32Array(input.length);
  const weights = [1, 4, 6, 4, 1];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 3 * (y * w + x);
      for (let k = -2; k <= 2; k++) {
        const j = 3 * (horizontal ? sample(x + k, y) : sample(x, y + k));
        for (let c = 0; c < 3; c++) output[i + c] += (weights[k + 2] * input[j + c]) / 16;
      }
    }
  }
  return output;
}
const diffuse = smooth(smooth(clipped, true), false);
const rgb = Buffer.alloc(diffuse.length);
const base = [1, 3, 7];
for (let i = 0; i < rgb.length; i++) {
  rgb[i] = Math.round(base[i % 3] + 58 * (1 - Math.exp(-18 * diffuse[i])));
}
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    '-s:v',
    '4096x2048',
    '-i',
    'pipe:0',
    '-c:v',
    'libwebp',
    '-lossless',
    '1',
    '-y',
    'src/maps/starmap_2020.webp',
  ],
  { input: rgb },
);
