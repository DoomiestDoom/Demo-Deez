import { destinationLabel, type TourDestination } from './tourCatalog.ts';
import { creditPng } from './postcardPng.ts';

export const formats = {
  Portrait: [1080, 1350],
  Square: [1200, 1200],
  Landscape: [1600, 1000],
} as const;
export type Format = keyof typeof formats;
export const messageLimit = 90;

export function postcardName({ title, category, featured }: TourDestination, format: Format) {
  // Preserve the original downloads and distinguish names shared by
  // multiple bodies, such as Europa the moon and Europa the asteroid.
  const name = featured ? title : title + '-' + category;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return 'orbitona-' + slug + '-' + format.toLowerCase() + '.png';
}

// Keep the full message, including words wider than a line. Prefer breaks
// between words and preserve grapheme clusters in long unspaced scripts.
export function wrapMessage(message: string, width: number, measure: (s: string) => number) {
  const lines: string[] = [];
  let line = '';
  for (const word of message.trim().split(/\s+/)) {
    const candidate = line ? line + ' ' + word : word;
    if (measure(candidate) <= width) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    if (measure(word) <= width) {
      line = word;
      continue;
    }
    line = '';
    const parts = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter().segment(word), (part) => part.segment)
      : Array.from(word);
    for (const segment of parts) {
      if (line && measure(line + segment) > width) {
        lines.push(line);
        line = '';
      }
      line += segment;
    }
  }
  if (line) lines.push(line);
  // Balance two-line facts so a short word isn't stranded on its own.
  // Only move whole words, never insert a space into a split word.
  if (lines.length === 2 && lines.join(' ') === message.trim().replace(/\s+/g, ' ')) {
    let split = lines[0].lastIndexOf(' ');
    while (split > 0) {
      const second = lines[0].slice(split + 1) + ' ' + lines[1];
      if (measure(second) >= measure(lines[0])) break;
      lines[0] = lines[0].slice(0, split);
      lines[1] = second;
      split = lines[0].lastIndexOf(' ');
    }
  }
  return lines;
}

export function credit(d: TourDestination) {
  if (d.title === 'Pluto' || d.title === 'Charon') return 'NASA / JHUAPL / SwRI  ·  Sky by NASA SVS';
  const planet = d.solarIndex === 9 ? d.parentIndex : d.solarIndex ?? d.parentIndex;
  if (planet && planet <= 8) {
    const moon = d.solarIndex === 9 ? 'NASA / GSFC / ASU  ·  ' : '';
    return moon + 'Solar System Scope (CC BY 4.0)  ·  Sky by NASA SVS';
  }
  return 'Sky by Ernie Wright, NASA Goddard SVS';
}

// Use the existing frame as a clean plate. Editing the text does not
// reread WebGL or advance the camera, and the canvas is the export preview.
export function drawPostcard(
  canvas: HTMLCanvasElement,
  frame: ImageData,
  logo: HTMLImageElement,
  subject: TourDestination,
  message: string,
) {
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const { width: w, height: h } = frame;
  ctx.putImageData(frame, 0, 0);
  const wide = w > h;
  const unit = Math.min(w, h);
  const margin = unit * 0.059;
  const available = w - 2 * margin;
  const captionWidth = wide ? w * 0.48 : available;
  const font = (size: number, weight = 500, family = 'Plus Jakarta Sans Variable') => {
    ctx.font = weight + ' ' + size + 'px "' + family + '", sans-serif';
  };
  // Unusually wide glyphs can fill more than four lines even within the
  // message limit. Scale the text down so it stays below the subject.
  let fontSize = unit * 0.029;
  let lines: string[];
  for (;;) {
    font(fontSize);
    lines = wrapMessage(message, captionWidth, (s) => ctx.measureText(s).width);
    if (lines.length * fontSize <= unit * 0.116) break;
    fontSize *= 0.9;
  }
  const lineHeight = fontSize * 1.4;
  const footer = h - unit * 0.047;
  const textBase = footer - unit * 0.073;
  const titleBase = textBase - (lines.length ? lineHeight * lines.length + unit * 0.014 : 0);
  const labelBase = titleBase - unit * 0.104;

  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#0009');
  shade.addColorStop(0.2, '#0000');
  shade.addColorStop(Math.max(0.2, (labelBase - unit * 0.26) / h), '#0000');
  shade.addColorStop((labelBase - unit * 0.18) / h, '#0001');
  shade.addColorStop(labelBase / h, wide ? '#0005' : '#000a');
  shade.addColorStop(1, '#000f');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
  if (wide) {
    const corner = ctx.createRadialGradient(0, h, 0, 0, h, w * 0.82);
    corner.addColorStop(0, '#000b');
    corner.addColorStop(1, '#0000');
    ctx.fillStyle = corner;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.fillStyle = '#f7f9ff';
  const icon = unit * 0.048;
  ctx.drawImage(logo, margin, margin, icon, icon);
  font(unit * 0.027, 650, 'Space Grotesk Variable');
  ctx.letterSpacing = unit * 0.004 + 'px';
  ctx.fillText('ORBITONA', margin + 1.31 * icon, margin + 0.71 * icon);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = '#ffc17e';
  font(unit * 0.021, 650);
  ctx.fillText(destinationLabel(subject), margin, labelBase, available);
  ctx.fillStyle = '#fcfcff';
  font(unit * 0.091, 550, 'Space Grotesk Variable');
  ctx.fillText(subject.title, margin - unit * 0.003, titleBase, wide ? w * 0.56 : available);
  ctx.fillStyle = '#e4e9f2';
  font(fontSize);
  lines.forEach((line, i) => {
    ctx.fillText(line, margin, textBase - (lines.length - 1 - i) * lineHeight, captionWidth);
  });

  ctx.fillStyle = '#ffffff3d';
  ctx.fillRect(margin, footer - unit * 0.04, available, 1);
  ctx.fillStyle = '#ced6e4';
  font(unit * 0.017, 500, 'JetBrains Mono Variable');
  ctx.fillText('orbitona.com', margin, footer);
  font(unit * 0.014);
  ctx.textAlign = 'right';
  ctx.fillText(credit(subject), w - margin, footer, available - unit * 0.18);
  ctx.textAlign = 'left';
}

export async function postcardBlob(canvas: HTMLCanvasElement, subject: TourDestination, message: string) {
  const png = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png'),
  );
  const description = [destinationLabel(subject), message.trim()].filter(Boolean).join('\n');
  const bytes = creditPng(new Uint8Array(await png.arrayBuffer()), subject.title, description);
  return new Blob([bytes], { type: 'image/png' });
}
