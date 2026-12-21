import { messageLimit, type Format } from './postcard.ts';
import type { SkyMode } from './sky.ts';
import { discoveryIds, tourDestination } from './tourCatalog.ts';

export type SharedPostcard = { id: string; format: Format; message: string; seconds: number; sky: SkyMode };

export const appLink = 'https://orbitona.com/';
const rootVersion = '#postcard=1.';
const version = '#c1';
const invalid = 'This postcard link is incomplete or incompatible.';
// Discovery flybys can run continuously. Bound the time sent to the renderer.
const maxSeconds = 365 * 24 * 60 * 60;

// These orders are part of the link format, independent of the editor UI.
const formats: readonly Format[] = ['Portrait', 'Square', 'Landscape'];
const skies: readonly SkyMode[] = ['Steady', 'Rotating', 'Off'];
const hasTime = 16;
const hasMessage = 32;

export function postcardPath(id: string): string {
  if (!discoveryIds.includes(id)) throw new Error(invalid);
  const slug = id.slice(id.lastIndexOf('/') + 1).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return '/p/' + slug + '/';
}

function unpack(data: unknown): SharedPostcard {
  if (!Array.isArray(data) || data.length !== 5) throw new Error(invalid);
  const [id, format, message, seconds, sky] = data;
  if (
    !tourDestination(id) || !formats.includes(format) || !skies.includes(sky) ||
    typeof message !== 'string' || message.length > messageLimit ||
    !Number.isFinite(seconds) || seconds < 0 || seconds > maxSeconds
  ) throw new Error(invalid);
  return { id, format, message, seconds, sky };
}

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(token: string) {
  const raw = atob(token.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const utf8 = new TextEncoder();
function readJson(bytes: Uint8Array) {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

// Destinations without a static preview page use the original link format.
// The full catalog ID in the fragment distinguishes objects with the same name.
function rootFragment(fields: unknown) {
  return rootVersion + encode(utf8.encode(JSON.stringify(fields)));
}

// The public path alone selects the default postcard. Keep edits in the
// fragment so preview crawlers receive only the destination. The first byte
// holds two bits each for format and sky, then flags for an exact float64
// time and a UTF-8 JSON string (including an explicitly blank caption).
function fragment({ id, format, message, seconds, sky }: SharedPostcard, custom = message !== tourDestination(id)?.fact) {
  const header = formats.indexOf(format) | (skies.indexOf(sky) << 2) |
    (seconds ? hasTime : 0) | (custom ? hasMessage : 0);
  if (!header) return '';
  const text = custom ? utf8.encode(JSON.stringify(message)) : new Uint8Array();
  const offset = seconds ? 9 : 1;
  const bytes = new Uint8Array(offset + text.length);
  bytes[0] = header;
  if (seconds) new DataView(bytes.buffer).setFloat64(1, seconds);
  bytes.set(text, offset);
  return version + encode(bytes);
}

export function postcardUrl(card: SharedPostcard): string {
  const { id, format, message, seconds, sky } = card;
  const fields = [id, format, message, seconds, sky];
  const checked = unpack(fields);
  if (!discoveryIds.includes(id)) return appLink + rootFragment(fields);
  return new URL(postcardPath(id), appLink).href + fragment(checked);
}

export function readPostcard(hash: string, pathname = ''): SharedPostcard | null {
  const destination = pathname.startsWith('/p/');
  if (!destination && !hash.startsWith('#postcard=')) return null;
  // Even a full caption of JSON escape sequences fits in 1 KiB.
  if (hash.length > 1024) throw new Error(invalid);
  try {
    if (!destination) {
      if (!hash.startsWith(rootVersion)) throw new Error(invalid);
      const data = readJson(decode(hash.slice(rootVersion.length)));
      const card = unpack(data);
      if (rootFragment(data) !== hash) throw new Error(invalid);
      return card;
    }

    const directory = pathname.replace(/\/index\.html$/, '/');
    const path = directory.endsWith('/') ? directory : directory + '/';
    const id = discoveryIds.find((entry) => postcardPath(entry) === path);
    if (!id || (hash && !hash.startsWith(version))) throw new Error(invalid);
    const bytes = hash ? decode(hash.slice(version.length)) : Uint8Array.of(0);
    const header = bytes[0];
    const seconds = header & hasTime ? new DataView(bytes.buffer).getFloat64(1) : 0;
    const custom = !!(header & hasMessage);
    const message = custom ? readJson(bytes.subarray(header & hasTime ? 9 : 1)) : tourDestination(id)?.fact;
    const card = unpack([id, formats[header & 3], message, seconds, skies[(header >> 2) & 3]]);
    // Preserve the original flag if a later catalog fact matches a custom
    // caption. Reject extra fields, unsupported flags and noncanonical data.
    if (fragment(card, custom) !== hash) throw new Error(invalid);
    return card;
  } catch {
    throw new Error(invalid);
  }
}
