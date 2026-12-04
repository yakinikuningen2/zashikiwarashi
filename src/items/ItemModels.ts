import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export type ItemKind = 'coin' | 'key' | 'toy';
/** Local origins are at the bottom; real dimensions keep objects small next to the 10cm player. */
export function createItemModel(kind: ItemKind): T.Mesh {
  const geometries: T.BufferGeometry[] = [], materials: T.MeshStandardMaterial[] = [];
  const part = (geometry: T.BufferGeometry, color: number, position = new T.Vector3(), rotation = new T.Euler()) => {
    geometry.applyMatrix4(new T.Matrix4().compose(position, new T.Quaternion().setFromEuler(rotation), new T.Vector3(1, 1, 1)));
    geometries.push(geometry); materials.push(new T.MeshStandardMaterial({ color, roughness: kind === 'toy' ? .7 : .35, metalness: kind === 'toy' ? 0 : .5 }));
  };
  if (kind === 'coin') {
    part(new T.CylinderGeometry(.0113, .0113, .0017, 40), 0xbfc5c1, new T.Vector3(0, .00085, 0));
    part(new T.TorusGeometry(.0098, .00025, 6, 40), 0xe0e2d9, new T.Vector3(0, .0018, 0), new T.Euler(Math.PI / 2, 0, 0));
    // Embossed "100" made from geometry rather than external font assets.
    part(new T.BoxGeometry(.00065, .0003, .004), 0xe4e5dc, new T.Vector3(-.004, .0019, 0));
    for (const x of [0, .004]) { const ring = new T.TorusGeometry(.00165, .0003, 6, 20); ring.scale(.75, 1, 1); part(ring, 0xe4e5dc, new T.Vector3(x, .0019, 0), new T.Euler(Math.PI / 2, 0, 0)); }
  } else if (kind === 'key') {
    part(new T.TorusGeometry(.008, .0021, 8, 28), 0xbba86c, new T.Vector3(0, .0022, -.017), new T.Euler(Math.PI / 2, 0, 0));
    part(new T.BoxGeometry(.0042, .0038, .035), 0xcab77d, new T.Vector3(0, .0022, .005));
    for (const z of [.009, .019]) part(new T.BoxGeometry(.010, .0038, .004), 0xcab77d, new T.Vector3(.004, .0022, z));
  } else {
    part(new T.BoxGeometry(.061, .018, .034), 0xc28a55, new T.Vector3(0, .019, 0));
    part(new T.CylinderGeometry(.014, .019, .018, 8), 0x8a9d83, new T.Vector3(0, .035, 0));
    for (const x of [-.022, .022]) for (const z of [-.021, .021]) part(new T.CylinderGeometry(.010, .010, .007, 16), 0x65513c, new T.Vector3(x, .010, z), new T.Euler(Math.PI / 2, 0, 0));
  }
  const merged = mergeGeometries(geometries.map(g => g.index ? g.toNonIndexed() : g), true);
  if (!merged) throw new Error('Cannot create item model');
  const mesh = new T.Mesh(merged, materials); mesh.castShadow = true; mesh.receiveShadow = true;
  for (const geometry of geometries) geometry.dispose();
  return mesh;
}
