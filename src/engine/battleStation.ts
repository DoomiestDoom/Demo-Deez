import { Mesh, ShaderMaterial, SphereGeometry } from 'three';

export const dishAxis = [-0.3, 0.4, 0.866] as const;
export const dishRim = 0.948;
const dish = `const vec3 axis = normalize(vec3(${dishAxis.join(', ')}));`;

// Reflect a spherical cap into the hull. The dish and the equatorial
// groove keep their depth when the station turns into profile.
export function battleStation() {
  const geometry = new SphereGeometry(1, 224, 192);
  const material = new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 local, facing;
      varying vec2 grid;
      ${dish}
      void main() {
        local = position;
        grid = uv;
        vec3 p = position, n = normal;
        float cap = dot(p, axis);
        if (cap > ${dishRim}) {
          p -= 2. * (cap - ${dishRim}) * axis;
          n = 2. * cap * axis - n;
        }
        p.xz *= .98 + .02 * smoothstep(0., .016, abs(p.y));
        facing = normalMatrix * n;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 local, facing;
      varying vec2 grid;
      ${dish}
      float panel(vec2 cell) {
        vec3 a = fract(floor(cell).xyx * vec3(.1031, .103, .0973));
        a += dot(a, a.yzx + 33.33);
        return fract((a.x + a.y) * a.z);
      }
      void main() {
        vec3 p = normalize(local);
        float light = dot(normalize(facing), normalize(vec3(-.75, .52, .45)));
        float day = sqrt(max(0., light));
        // Offset armor plates, maintenance channels and tiny hangar lights.
        vec2 tile = grid * vec2(40., 36.);
        tile.x += .5 * mod(floor(tile.y), 2.);
        float plate = panel(tile), decks = panel(tile * vec2(4., 7.));
        float steel = .42 + .16 * plate + .17 * decks + .12 * panel(tile * 19.);
        steel *= .71 + .29 * smoothstep(.0, .045, min(fract(tile.x), fract(tile.y)));
        float trench = abs(p.y);
        steel *= mix(.065, 1., smoothstep(.013, .018, trench));
        steel += .19 * (1. - smoothstep(.001, .006, abs(trench - .022)));
        float lamps = step(.963, panel(tile * vec2(21., 14.))) * step(.55, decks);
        if (trench < .012) lamps = step(.72, panel(tile * vec2(11., 3.))) * step(.0, p.y);
        float r = length(p - axis) / .3225;
        if (r < 1.) {
          float rings = smoothstep(.04, .12, fract(r * 8.));
          float rays = cos(36. * atan(p.y - axis.y, p.x - axis.x));
          steel = (.41 + .16 * rings + .05 * rays + .09 * decks) * smoothstep(.08, .22, r);
          steel *= 1. - .75 * smoothstep(.88, 1., r);
          lamps = 0.;
        } else if (r < 1.04) steel = .8;
        vec3 hull = vec3(.88, .93, 1.) * steel * (.105 + day);
        hull += vec3(.87, .94, 1.) * lamps * (.9 - .61 * day);
        hull += vec3(.32, 1., .63) * (1. - smoothstep(.01, .065, r));
        gl_FragColor = vec4(hull, 1.);
      }
    `,
  });
  return new Mesh(geometry, material);
}
