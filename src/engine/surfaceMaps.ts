/// <reference types="vite/client" />
import * as THREE from 'three';
import mercury from '../maps/2k_mercury.jpg';
import venus from '../maps/2k_venus_atmosphere.jpg';
import earth from '../maps/2k_earth_daymap.jpg';
import mars from '../maps/2k_mars.jpg';
import jupiter from '../maps/2k_jupiter.jpg';
import saturn from '../maps/2k_saturn.jpg';
import uranus from '../maps/2k_uranus.jpg';
import neptune from '../maps/2k_neptune.jpg';
import moon from '../maps/lroc_color_2k.jpg';

import pluto from '../maps/pluto.jpg';
import charon from '../maps/charon.jpg';

// North up, longitude zero at the center except on Pluto. Vite embeds the same JPEGs
// in the offline build. Each body owns and disposes its own texture.
const maps = [null, mercury, venus, earth, mars, jupiter, saturn, uranus, neptune, moon];
export const solarMap = (index: number) => maps[index];

export function loadSurfaceMap(solarIndex?: number, catalogName?: string): THREE.Texture | null {
  const url =
    solarIndex !== undefined
      ? maps[solarIndex]
      : catalogName === 'Pluto'
        ? pluto
        : catalogName === 'Charon'
          ? charon
          : undefined;
  if (!url) return null;
  const texture = new THREE.TextureLoader().load(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
