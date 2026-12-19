import assert from 'node:assert/strict';
import test from 'node:test';
import { LinearMipmapLinearFilter, RepeatWrapping, SphereGeometry, Vector3 } from 'three';
import { createImpactMap, roughen } from '../src/engine/rockyTerrain.ts';

test('impacts stay fixed between visits and filter to a neutral slope at distance', () => {
  const map = createImpactMap();
  const { data, width, height } = map.image;
  assert.deepEqual(data, createImpactMap().image.data);
  assert.equal(map.generateMipmaps, true);
  assert.equal(map.minFilter, LinearMipmapLinearFilter);
  let x = 0, y = 0, floors = 0, rims = 0, plain = 0;
  for (let i = 0; i < data.length; i += 4) {
    x += data[i] - 128;
    y += data[i + 1] - 128;
    if (data[i + 2] > 96) floors++;
    if (data[i + 3] > 96) rims++;
    if (!data[i + 2] && !data[i + 3]) plain++;
  }
  const count = width * height;
  assert.ok(Math.hypot(x, y) / count < 0.5);
  for (const area of [floors, rims, plain]) assert.ok(area > count * 0.05);
});

test('impacts wrap across both texture edges without a jump in relief or color', () => {
  const map = createImpactMap();
  const { data, width, height } = map.image;
  assert.equal(map.wrapS, RepeatWrapping);
  assert.equal(map.wrapT, RepeatWrapping);
  for (const [stride, lines, length] of [[1, height, width], [width, width, height]]) {
    let seam = 0, interior = 0;
    for (let line = 0; line < lines; line++) {
      const first = (line * width) / stride;
      const last = first + (length - 1) * stride;
      for (let c = 0; c < 4; c++) {
        const pixel = (i) => data[4 * i + c];
        seam += Math.abs(pixel(first) - pixel(last));
        interior += Math.abs(pixel(first) - pixel(first + stride));
      }
    }
    assert.ok(seam > 0 && seam < 1.5 * interior);
  }
});

test('seeded asteroid and small moon meshes keep continuous normals at the poles and longitude seam', () => {
  for (const [radius, width, height, strength] of [[0.28, 18, 12, 0.16], [1e-7, 112, 72, 0.045]]) {
    const shape = (seed) => {
      const sphere = new SphereGeometry(radius, width, height);
      roughen(sphere, seed, strength);
      return sphere.attributes;
    };
    const { position, normal } = shape(91);
    assert.deepEqual(position.array, shape(91).position.array);
    assert.notDeepEqual(position.array, shape(92).position.array);
    for (let i = 0; i < position.count; i++) {
      const p = new Vector3().fromBufferAttribute(position, i);
      const n = new Vector3().fromBufferAttribute(normal, i);
      assert.ok(n.dot(p) > 0 && Math.abs(n.length() - 1) < 1e-6);
      const row = Math.floor(i / (width + 1));
      const start = row * (width + 1);
      if (row === 0 || row === height || i === start + width) {
        assert.ok(p.distanceTo(new Vector3().fromBufferAttribute(position, start)) < radius * 1e-6);
        assert.ok(n.equals(new Vector3().fromBufferAttribute(normal, start)));
      }
    }
  }
});
