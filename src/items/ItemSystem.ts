import * as T from 'three';
import type { Collider, PlayerState } from '../core/types';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import { createItemModel, type ItemKind } from './ItemModels';
export interface ItemDefinition { id: string; name: string; kind: ItemKind; spawn: T.Vector3; hint: string }
export type ItemStatus = 'placed' | 'carried' | 'collected';
export interface CarryItem {
  definition: ItemDefinition; mesh: T.Mesh; collider: Collider; size: T.Vector3; radius: number;
  status: ItemStatus; locked: boolean; moved: boolean; version: number; lastSafe: T.Vector3;
}
export class ItemSystem {
  readonly group = new T.Group();
  readonly items: CarryItem[];
  held: CarryItem | null = null;
  onMessage = (_text: string) => {};
  constructor(definitions: ItemDefinition[], private physics: PhysicsWorld, private playBounds: T.Box3) {
    this.group.name = '運べる小物';
    this.items = definitions.map(definition => {
      const mesh = createItemModel(definition.kind); mesh.name = definition.name; this.group.add(mesh);
      mesh.geometry.computeBoundingBox(); const size = mesh.geometry.boundingBox!.getSize(new T.Vector3());
      const item: CarryItem = { definition, mesh, collider: { id: definition.name, box: new T.Box3(), camera: true, occluder: true, climbable: false, shape: mesh, stepHeight: definition.kind === 'toy' ? .055 : undefined }, size, radius: Math.max(size.x, size.z) / 2 + .001, status: 'placed', locked: false, moved: false, version: 0, lastSafe: definition.spawn.clone() };
      return item;
    });
    this.reset();
  }
  get carryRadius() { return this.held ? this.held.radius + .025 : 0; }
  get(id: string) { const item = this.items.find(i => i.definition.id === id); if (!item) throw new Error(`Unknown item ${id}`); return item; }
  private unregister(item: CarryItem) { const i = this.physics.colliders.indexOf(item.collider); if (i >= 0) this.physics.colliders.splice(i, 1); }
  private register(item: CarryItem) { if (!this.physics.colliders.includes(item.collider)) this.physics.colliders.push(item.collider); }
  private bounds(item: CarryItem) { item.mesh.updateMatrixWorld(true); item.collider.box.setFromObject(item.mesh); }
  private support(item: CarryItem, at: T.Vector3, low: number, high: number): T.Vector3 | null {
    const halfX = item.size.x / 2 + .001, halfZ = item.size.z / 2 + .001;
    const supports = this.physics.colliders.filter(c => c !== item.collider && c.box.max.y >= low && c.box.max.y <= high && at.x + halfX > c.box.min.x && at.x - halfX < c.box.max.x && at.z + halfZ > c.box.min.z && at.z - halfZ < c.box.max.z);
    const heights = [...new Set(supports.map(c => c.box.max.y))].sort((a, b) => b - a);
    for (const y of heights) {
      if (!supports.some(c => Math.abs(c.box.max.y - y) < .003 && at.x - halfX >= c.box.min.x && at.x + halfX <= c.box.max.x && at.z - halfZ >= c.box.min.z && at.z + halfZ <= c.box.max.z)) continue;
      const point = new T.Vector3(at.x, y + .0001, at.z);
      const box = new T.Box3(new T.Vector3(point.x - halfX, point.y + .00001, point.z - halfZ), new T.Vector3(point.x + halfX, point.y + item.size.y, point.z + halfZ));
      if (!this.playBounds.containsBox(box)) continue;
      const overlaps = this.physics.colliders.some(c => c !== item.collider && box.min.x < c.box.max.x - .00001 && box.max.x > c.box.min.x + .00001 && box.min.y < c.box.max.y - .00001 && box.max.y > c.box.min.y + .00001 && box.min.z < c.box.max.z - .00001 && box.max.z > c.box.min.z + .00001);
      if (!overlaps) return point;
    }
    return null;
  }
  resetOne(item: CarryItem) {
    if (this.held === item) this.held = null;
    this.unregister(item); item.mesh.visible = true; item.status = 'placed'; item.locked = false; item.moved = false; item.version++;
    const point = this.support(item, item.definition.spawn, -.05, item.definition.spawn.y + .025);
    if (!point) throw new Error(`No safe spawn for ${item.definition.id}`);
    item.mesh.position.copy(point); this.bounds(item); item.lastSafe.copy(point); this.register(item); this.physics.rebuildRayIndex();
  }
  reset() { this.items.forEach(item => this.unregister(item)); this.items.forEach(item => this.resetOne(item)); }
  recoverHeld() { if (this.held) this.resetOne(this.held); }
  nearby(player: PlayerState) {
    const hand = player.position.clone().add(new T.Vector3(0, player.height * .6, 0));
    return this.items.filter(item => {
      if (item.locked || item.status !== 'placed' || item.collider.box.distanceToPoint(hand) > .15) return false;
      const center = item.collider.box.getCenter(new T.Vector3());
      return this.physics.segment(hand, center, 'occluder', 0, item.collider) === null;
    }).sort((a, b) => a.collider.box.distanceToPoint(hand) - b.collider.box.distanceToPoint(hand))[0] ?? null;
  }
  placement(player: PlayerState) {
    const item = this.held; if (!item || !player.grounded || player.climbing) return null;
    const hand = player.position.clone().add(new T.Vector3(0, player.height * .5, 0));
    for (const angle of [0, -.4, .4, -.8, .8]) for (const distance of [.075 + item.radius, .045 + item.radius]) {
      const at = player.position.clone().add(new T.Vector3(Math.sin(player.yaw + angle) * distance, 0, Math.cos(player.yaw + angle) * distance));
      const point = this.support(item, at, player.position.y - .18, player.position.y + player.height * .6);
      if (!point || this.physics.segment(hand, point.clone().add(new T.Vector3(0, item.size.y / 2, 0))) !== null) continue;
      return point;
    }
    return null;
  }
  hint(player: PlayerState) {
    if (this.held) return this.placement(player) ? `${this.held.definition.name}を置く` : `${this.held.definition.name}を持っている（置ける足場へ）`;
    const item = this.nearby(player); return item ? `${item.definition.name}を拾う` : '';
  }
  interact(player: PlayerState) {
    if (this.held) {
      const point = this.placement(player); if (!point) { this.onMessage('ここには安全に置けません'); return false; }
      const item = this.held; item.mesh.position.copy(point); item.status = 'placed'; item.moved = true; item.version++;
      item.lastSafe.copy(point); this.bounds(item); this.register(item); this.held = null; this.physics.rebuildRayIndex(); return true;
    }
    const item = this.nearby(player); if (!item || player.climbing) return false;
    this.unregister(item);
    if (!this.physics.clear(player.position, item.radius + .025, player.height)) { this.register(item); this.onMessage('少し広い場所から拾ってください'); return false; }
    item.status = 'carried'; item.version++; this.held = item; this.physics.rebuildRayIndex(); this.update(player); return true;
  }
  collect(item: CarryItem) {
    if (item.status !== 'placed') return false;
    this.unregister(item); item.status = 'collected'; item.mesh.visible = false; item.version++; this.physics.rebuildRayIndex(); return true;
  }
  update(player: PlayerState) {
    const item = this.held;
    if (item) {
      const height = Math.max(.001, (player.height - item.size.y) * .5);
      item.mesh.position.copy(player.position).add(new T.Vector3(Math.sin(player.yaw) * .025, height, Math.cos(player.yaw) * .025));
      this.bounds(item);
    }
    // Defensive recovery: no item can disappear beneath the house or outside the playable area.
    for (const loose of this.items) if (loose.status === 'placed' && (!Number.isFinite(loose.mesh.position.lengthSq()) || !this.playBounds.containsPoint(loose.mesh.position))) this.resetOne(loose);
  }
}
