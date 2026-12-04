import { Box3, Raycaster, Vector3 } from 'three';
import type { Collider } from '../core/types';
const EPS = 0.00001;
const AXES = ['x', 'y', 'z'] as const;
interface RayNode { box: Box3; items?: Collider[]; left?: RayNode; right?: RayNode }
function buildRayTree(items: Collider[]): RayNode | null {
  if (!items.length) return null;
  const box = new Box3(); for (const item of items) box.union(item.box);
  if (items.length <= 6) return { box, items };
  let axis: 'x' | 'y' | 'z' = 'x', spread = -Infinity;
  for (const coordinate of AXES) {
    let min = Infinity, max = -Infinity;
    for (const item of items) { const center = item.box.min[coordinate] + item.box.max[coordinate]; min = Math.min(min, center); max = Math.max(max, center); }
    if (max - min > spread) { spread = max - min; axis = coordinate; }
  }
  items.sort((a, b) => a.box.min[axis] + a.box.max[axis] - b.box.min[axis] - b.box.max[axis]);
  const middle = Math.floor(items.length / 2);
  return { box, left: buildRayTree(items.slice(0, middle))!, right: buildRayTree(items.slice(middle))! };
}
function segmentEntry(box: Box3, from: Vector3, direction: Vector3, padding: number, limit: number) {
  let near = 0, far = Math.min(1, limit);
  for (const axis of AXES) {
    const min = box.min[axis] - padding, max = box.max[axis] + padding;
    if (Math.abs(direction[axis]) < 1e-9) { if (from[axis] < min || from[axis] > max) return null; }
    else {
      let a = (min - from[axis]) / direction[axis], b = (max - from[axis]) / direction[axis];
      if (a > b) [a, b] = [b, a]; near = Math.max(near, a); far = Math.min(far, b);
      if (near > far) return null;
    }
  }
  return near <= far && far >= 0 ? near : null;
}
function overlaps(a: Box3, b: Box3) {
  return a.min.x < b.max.x - EPS && a.max.x > b.min.x + EPS && a.min.y < b.max.y - EPS && a.max.y > b.min.y + EPS && a.min.z < b.max.z - EPS && a.max.z > b.min.z + EPS;
}
export class PhysicsWorld {
  private visionRay = new Raycaster();
  private rayRoot: RayNode | null;
  private rayStack: RayNode[] = [];
  constructor(public readonly colliders: Collider[]) { this.rayRoot = buildRayTree([...colliders]); }
  rebuildRayIndex() { this.rayRoot = buildRayTree([...this.colliders]); }
  bounds(p: Vector3, radius: number, height: number) {
    return new Box3(new Vector3(p.x - radius, p.y + EPS, p.z - radius), new Vector3(p.x + radius, p.y + height - EPS, p.z + radius));
  }
  clear(p: Vector3, radius: number, height: number) {
    const body = this.bounds(p, radius, height);
    return !this.colliders.some(c => overlaps(body, c.box));
  }
  move(p: Vector3, delta: Vector3, radius: number, height: number) {
    const hit = { x: false, y: false, z: false, grounded: false };
    // Resolve vertical motion first, then slide along horizontal surfaces.
    for (const axis of ['y', 'x', 'z'] as const) {
      const amount = delta[axis];
      if (amount === 0) continue;
      p[axis] += amount;
      let body = this.bounds(p, radius, height);
      for (const c of this.colliders) {
        if (!overlaps(body, c.box)) continue;
        hit[axis] = true;
        const extent = axis === 'y' ? height : radius;
        p[axis] = amount > 0 ? c.box.min[axis] - extent : c.box.max[axis] + (axis === 'y' ? 0 : radius);
        body = this.bounds(p, radius, height);
        if (axis === 'y' && amount < 0) hit.grounded = true;
      }
    }
    return hit;
  }
  supportHeight(p: Vector3, radius: number, stepUp = .04, drop = .08) {
    let height = -Infinity;
    for (const { box } of this.colliders) {
      if (box.max.y > p.y + stepUp || box.max.y < p.y - drop) continue;
      if (p.x + radius <= box.min.x + EPS || p.x - radius >= box.max.x - EPS || p.z + radius <= box.min.z + EPS || p.z - radius >= box.max.z - EPS) continue;
      height = Math.max(height, box.max.y);
    }
    return Number.isFinite(height) ? height : p.y;
  }
  segment(from: Vector3, to: Vector3, filter: 'occluder' | 'camera' = 'occluder', padding = 0, ignore?: Collider): number | null {
    const direction = to.clone().sub(from);
    const length = direction.length();
    if (filter === 'occluder' && length > 0) { this.visionRay.set(from, direction.clone().normalize()); this.visionRay.near = .0001; this.visionRay.far = length; }
    let nearest = Infinity;
    this.rayStack.length = 0; if (this.rayRoot) this.rayStack.push(this.rayRoot);
    while (this.rayStack.length) {
      const node = this.rayStack.pop()!;
      if (segmentEntry(node.box, from, direction, padding, nearest) === null) continue;
      if (!node.items) {
        const a = node.left, b = node.right;
        const da = a ? segmentEntry(a.box, from, direction, padding, nearest) : null;
        const db = b ? segmentEntry(b.box, from, direction, padding, nearest) : null;
        if (da !== null && db !== null && a && b) { if (da < db) this.rayStack.push(b, a); else this.rayStack.push(a, b); }
        else if (da !== null && a) this.rayStack.push(a); else if (db !== null && b) this.rayStack.push(b);
        continue;
      }
      for (const collider of node.items) {
        if (collider === ignore || !collider[filter]) continue;
        const near = segmentEntry(collider.box, from, direction, padding, nearest);
        if (near === null) continue;
        // Vision must pass through the empty corners around round or rotated objects.
        // Keep conservative expanded bounds for camera collision, but use actual
        // triangles for sight after the cheap broad-phase box check.
        if (filter === 'occluder' && collider.shape && length > 0) {
          const intersection = this.visionRay.intersectObject(collider.shape, false)[0];
          if (intersection) nearest = Math.min(nearest, intersection.distance / length);
        } else nearest = Math.min(nearest, Math.max(0, near));
      }
    }
    return nearest === Infinity ? null : nearest;
  }
}
