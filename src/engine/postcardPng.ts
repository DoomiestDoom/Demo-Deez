// Keep credits with the local download, including after it leaves Orbitona.
// Sources and rendering adjustments are detailed in docs/map-credits.md and docs/sky.md.
const attribution = `Rendered in Orbitona — https://orbitona.com/
Credits for maps used in Orbitona
Planet maps by Solar System Scope, https://www.solarsystemscope.com/textures/
CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
Orbitona projects and shades these maps, adjusts colors and contrast, and adds simulated detail.
Moon map by Ernie Wright (USRA), NASA Goddard Scientific Visualization Studio, NASA/GSFC/Arizona State University.
https://science.nasa.gov/svs/cgi-moon-kit/
Pluto and Charon mosaics from New Horizons, NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute. Orbitona adds illustrative color and shading.
https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_mosaic_300m
https://astrogeology.usgs.gov/search/map/charon_new_horizons_lorri_mvic_global_mosaic_300m
Sky adapted from Deep Star Maps 2020 by Ernie Wright, NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia data by the Gaia team and ESA.
https://svs.gsfc.nasa.gov/4851/`;

// PNG §11.3.3.4 — uncompressed iTXt with empty language and translated keyword.
// https://www.w3.org/TR/png-3/#11iTXt
function textChunk(keyword: string, value: string) {
  const text = value.replaceAll('\0', '').replace(/\r\n?/g, '\n');
  const payload = new TextEncoder().encode('iTXt' + keyword + '\0\0\0\0\0' + text);
  const chunk = new Uint8Array(payload.length + 8);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, payload.length - 4);
  chunk.set(payload, 4);

  // CRC-32 covers just the chunk type and data. Only the short text is new.
  let crc = 0xffffffff;
  for (const byte of payload) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  view.setUint32(4 + payload.length, ~crc);
  return chunk;
}

// The browser's canvas encoder supplies the PNG. Insert the text immediately
// before its fixed IEND chunk, preserving all image data and color profiles.
export function creditPng(png: Uint8Array, title: string, description: string): Uint8Array<ArrayBuffer> {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  const end = [0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130];
  const offset = png.length - end.length;
  if (!signature.every((v, i) => png[i] === v) || !end.every((v, i) => png[offset + i] === v)) {
    throw new Error('Expected a complete canvas PNG');
  }
  const chunks = [
    png.subarray(0, offset),
    textChunk('Title', title),
    textChunk('Description', description),
    textChunk('Attribution', attribution),
    png.subarray(offset),
  ];
  const result = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let cursor = 0;
  for (const chunk of chunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  return result;
}
