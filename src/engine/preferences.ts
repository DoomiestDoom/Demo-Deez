export type PreferenceStore = Pick<Storage, 'getItem' | 'setItem'>;
export type TourProgressKey = 'tour.v1' | `tour.v1.${string}`;
type Preference = 'guide' | 'hdr' | 'skyMode' | 'screensaver' | TourProgressKey | 'favoriteFlybys' | 'signalLog.v1';

// Read the previous installation's settings in place. A new value always
// wins, including explicitly re-enabling a feature that was off before.
export function readPreference(name: Preference, store?: PreferenceStore | null) {
  try {
    const storage = store === undefined ? localStorage : store;
    return storage?.getItem('orbitona.' + name) ?? storage?.getItem('orbita.' + name) ?? null;
  } catch {
    return null;
  }
}

export function writePreference(name: Preference, value: string, store?: PreferenceStore | null) {
  try {
    const storage = store === undefined ? localStorage : store;
    storage?.setItem('orbitona.' + name, value);
  } catch {
    // Private browsing or a standalone file can deny storage. Keep the
    // selection in memory for this session.
  }
}
