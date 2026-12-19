import { formats, messageLimit, type Format } from './postcard.ts';
import type { SkyMode } from './sky.ts';
import { discoveryIds } from './tourCatalog.ts';

export type SharedPostcard = { id: string; format: Format; message: string; seconds: number; sky: SkyMode };

export const appLink = 'https://orbitona.com/';
const prefix = '#postcard=';
const version = prefix + '1.';
const invalid = 'This postcard link is incomplete or incompatible.';
// Discovery flybys can run continuously. Bound the time sent to the renderer.
const maxSeconds = 365 * 24 * 60 * 60;

function unpack(data: unknown): SharedPostcard {
  if (!Array.isArray(data) || data.length !== 5) throw new Error(invalid);
  const [id, format, message, seconds, sky] = data;
  if (
    !discoveryIds.includes(id) ||
    typeof format !== 'string' || !Object.hasOwn(formats, format) ||
    typeof message !== 'string' || message.length > messageLimit ||
    !Number.isFinite(seconds) || seconds < 0 || seconds > maxSeconds ||
    (sky !== 'Steady' && sky !== 'Rotating' && sky !== 'Off')
  ) throw new Error(invalid);
  return { id, format: format as Format, message, seconds, sky };
}

function fragment(data: unknown[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return version + token;
}

// Stable IDs survive the daily shuffle. Only the five fields needed to
// redraw the postcard travel in the link, even from the standalone file.
export function postcardUrl(card: SharedPostcard): string {
  const data = [card.id, card.format, card.message, card.seconds, card.sky];
  unpack(data);
  return appLink + fragment(data);
}

export function readPostcard(hash: string): SharedPostcard | null {
  if (!hash.startsWith(prefix)) return null;
  // Even a full caption of JSON escape sequences fits in 1 KiB.
  if (hash.length > 1024 || !hash.startsWith(version)) throw new Error(invalid);
  try {
    const token = hash.slice(version.length).replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(token), (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    const card = unpack(data);
    // Reject noncanonical tokens, including padding or whitespace accepted by atob.
    if (fragment(data) !== hash) throw new Error(invalid);
    return card;
  } catch {
    throw new Error(invalid);
  }
}
