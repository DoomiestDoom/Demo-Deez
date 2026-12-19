import { memo, useEffect, useRef, useState } from 'react';
import type { MoonPhase } from './engine/moonPhase';
import moonMap from './maps/lroc_color_2k.jpg';

// The terminator projects to a half ellipse. Its signed width determines
// the lit area, with waxing shown on the right throughout.
export function MoonDisc({ phase }: { phase: MoonPhase }) {
  const edge = 2 * phase.illuminated - 1;
  const litFace = 'M0 -1 A1 1 0 0 1 0 1 A' + Math.abs(edge) + ' 1 0 0 ' + (edge > 0 ? 1 : 0) + ' 0 -1Z';
  return (
    <svg aria-hidden="true" className="moon-disc" viewBox="-1 -1 2 2">
      <path d={litFace} fill="#e7edf5" transform={phase.waxing ? undefined : 'scale(-1 1)'} />
    </svg>
  );
}

const size = 192;
let texture: Promise<ImageData> | undefined;

async function sampleMap() {
  const source = new Image();
  source.src = moonMap;
  await source.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

// Orthographic view centered at lunar longitude zero. Keep the lit limb
// vertical for comparison across dates. The night side is lifted for contrast.
function paint(ctx: CanvasRenderingContext2D, map: ImageData, phase: MoonPhase) {
  const image = ctx.createImageData(size, size);
  const sunZ = phase.illuminated * 2 - 1;
  const sunX = Math.sqrt(1 - sunZ ** 2) * (phase.waxing ? 1 : -1);
  for (let row = 0; row < size; row++) {
    const y = (2 * row + 1) / size - 1;
    const v = Math.floor(map.height * (0.5 + Math.asin(y) / Math.PI));
    for (let col = 0; col < size; col++) {
      const x = (2 * col + 1) / size - 1;
      const z2 = 1 - x * x - y * y;
      if (z2 < 0) continue;
      const z = Math.sqrt(z2);
      const u = Math.floor(map.width * (0.5 + Math.atan2(x, z) / (2 * Math.PI)));
      const i = (v * map.width + u) * 4;
      const j = (row * size + col) * 4;
      const incidence = sunX * x + sunZ * z;
      const brightness = incidence > 0 ? 0.64 + 0.56 * Math.sqrt(incidence) : 0.14;
      for (let c = 0; c < 3; c++) {
        image.data[j + c] = map.data[i + c] * brightness + (incidence > 0 ? 0 : c * 6);
      }
      image.data[j + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

export const MoonPortrait = memo(function MoonPortrait({ phase }: { phase: MoonPhase }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    let active = true;
    texture ??= sampleMap();
    texture.then((map) => {
      const ctx = active && ref.current?.getContext('2d');
      if (ctx) paint(ctx, map, phase);
      else if (active) setFallback(true);
    }).catch(() => { if (active) setFallback(true); });
    return () => { active = false; };
  }, [phase]);
  if (fallback) return <i className="moon-surface"><MoonDisc phase={phase} /></i>;
  return <canvas ref={ref} aria-hidden="true" className="moon-surface" width={size} height={size} />;
});
