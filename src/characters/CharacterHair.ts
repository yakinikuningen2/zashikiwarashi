import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
/** Keep the original hair silhouette; a scalp-fitting inner surface and closed edge attach it to the head. */
export function createHairGeometry(bob: boolean) {
  const columns = 64, rows = 20, stride = columns + 1, layerSize = stride * (rows + 1);
  const positions: number[] = [], indices: number[] = [];
  const radii = [[.145, .145, .1334], [.1219, .1386, .1219]] as const;
  const centres = [{y:.05,z:0},{y:.025,z:.01}] as const;
  const edge = (phi: number) => {
    const original = Math.PI * (bob ? .57 : .48);
    // The cap stops behind the original bangs rather than projecting across the eyes.
    return bob ? original - (original - 1.30) * Math.max(0, Math.cos(phi)) ** 4 : original;
  };
  for (let layer = 0; layer < 2; layer++) {
    const [rx, ry, rz] = radii[layer]!;
    for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
      const phi = -Math.PI + col / columns * Math.PI * 2, theta = edge(phi) * row / rows;
      positions.push(rx * Math.sin(theta) * Math.sin(phi), centres[layer]!.y + ry * Math.cos(theta), centres[layer]!.z + rz * Math.sin(theta) * Math.cos(phi));
      if (row < rows && col < columns) {
        const a = layer * layerSize + row * stride + col, b = a + stride, c = b + 1, d = a + 1;
        if (layer === 0) indices.push(a,b,d,b,c,d); else indices.push(a,d,b,b,d,c);
      }
    }
  }
  // Close the cut edge with a real thickness instead of an open, single-sided hemisphere.
  const rim = positions.length / 3;
  for (let col = 0; col <= columns; col++) for (let layer = 0; layer < 2; layer++) {
    const index = (layer * layerSize + rows * stride + col) * 3;
    positions.push(positions[index]!, positions[index + 1]!, positions[index + 2]!);
  }
  for (let col = 0; col < columns; col++) { const a = rim + col * 2; indices.push(a,a+1,a+2,a+1,a+3,a+2); }
  const geometry = new BufferGeometry(); geometry.setAttribute('position', new Float32BufferAttribute(positions, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal'), normal = new Vector3();
  for (let layer = 0; layer < 2; layer++) {
    const [rx,ry,rz] = radii[layer]!;
    for (let vertex = 0; vertex < layerSize; vertex++) {
      const index = layer * layerSize + vertex, offset = index * 3;
      normal.set(positions[offset]! / (rx * rx), (positions[offset + 1]! - centres[layer]!.y) / (ry * ry), (positions[offset + 2]! - centres[layer]!.z) / (rz * rz)).normalize().multiplyScalar(layer === 0 ? 1 : -1);
      normals.setXYZ(index, normal.x, normal.y, normal.z);
    }
  }
  geometry.computeBoundingBox(); geometry.computeBoundingSphere(); return geometry;
}

/** Keep the five original bangs, but bend each strip along the forehead with its back inside the skin. */
export function createFringeGeometry(centerX: number, height: number) {
  const geometry = new BoxGeometry(.043, height, .020, 6, 6, 1), positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const x = centerX + positions.getX(i), y = .065 + positions.getY(i);
    const skinZ = .01 + .1232 * Math.sqrt(Math.max(0, 1 - (x / .1232) ** 2 - ((y - .025) / .14) ** 2));
    positions.setZ(i, skinZ + .004 + positions.getZ(i));
  }
  geometry.computeVertexNormals(); return geometry;
}
