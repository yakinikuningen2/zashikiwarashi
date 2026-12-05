import * as T from 'three';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { ItemSystem, CarryItem } from '../items/ItemSystem';
import type { NpcController } from '../npc/NpcController';
import { createNpcCamera, updateNpcCamera } from '../npc/vision';
import type { TaskContext, TaskDefinition, TaskEvent, TaskRow } from './types';
export class TaskSystem {
  readonly completed = new Set<string>();
  private observed = new Set<string>(); private traversed = new Set<string>();
  private active = new Map<string, NpcController>(); private timer = 0;
  private sight = createNpcCamera();
  onEvent = (_event: TaskEvent) => {};
  constructor(readonly definitions: TaskDefinition[], readonly items: ItemSystem, private npcs: NpcController[], private physics: PhysicsWorld) {
    const ids = new Set(definitions.map(d => d.id));
    if (ids.size !== definitions.length) throw new Error('Duplicate task id');
    for (const definition of definitions) {
      if (definition.kind !== 'activity') items.get(definition.itemId);
      for (const id of definition.prerequisites ?? []) if (!ids.has(id) || id === definition.id) throw new Error(`Invalid task prerequisite ${id}`);
    }
    const visit = (id: string, path: Set<string>) => {
      if (path.has(id)) throw new Error('Task prerequisite cycle');
      const next = new Set(path).add(id); for (const dependency of definitions.find(d => d.id === id)!.prerequisites ?? []) visit(dependency, next);
    };
    ids.forEach(id => visit(id, new Set()));
  }
  private get context(): TaskContext { return { items: this.items, npcs: this.npcs, observed: this.observed, traversed: this.traversed }; }
  private available(definition: TaskDefinition) { return (definition.prerequisites ?? []).every(id => this.completed.has(id)); }
  interrupt() { for (const npc of [...this.active.values()]) npc.cancelReaction(); this.active.clear(); }
  reset() { this.interrupt(); this.completed.clear(); this.observed.clear(); this.traversed.clear(); this.timer = 0; this.definitions.forEach(d => { if (d.kind === 'activity') d.reset(); }); }
  recover(id: string) {
    const definition = this.definitions.find(d => d.id === id); if (!definition || this.completed.has(id)) return;
    if (definition.kind === 'activity') { definition.recover(); return; }
    this.active.get(id)?.cancelReaction(); this.observed.delete(id); this.traversed.delete(id); this.items.resetOne(this.items.get(definition.itemId));
  }
  rows(): TaskRow[] {
    return this.definitions.map(definition => {
      const done = this.completed.has(definition.id);
      if (definition.kind === 'activity') return { id: definition.id, title: definition.title, objective: definition.objective, hint: done ? '' : definition.hint, status: done ? '完了' : !this.available(definition) ? '前のお手伝いを待っています' : definition.status(), done };
      const item = this.items.get(definition.itemId);
      const status = done ? '完了' : !this.available(definition) ? '前のお手伝いを待っています' : item.status === 'carried' ? '運んでいる' : this.active.has(definition.id) ? '住人が気づいています' : this.observed.has(definition.id) ? '住人が通るのを待っています' : definition.ready(this.context) ? '住人が気づくのを待っています' : '探して運ぶ';
      return { id: definition.id, title: definition.title, objective: definition.objective, hint: done ? '' : item.definition.hint + ' → ' + definition.destinationName, status, done };
    });
  }
  destinationHint(point: T.Vector3) {
    const item = this.items.held; if (!item) return '';
    return this.definitions.filter(d => d.kind !== 'activity').find(d => d.itemId === item.definition.id && !this.completed.has(d.id) && d.destination.containsPoint(point))?.destinationName ?? '';
  }
  private canSee(npc: NpcController, item: CarryItem) {
    updateNpcCamera(this.sight, npc.eye, npc.viewYaw, npc.viewPitch);
    const center = item.collider.box.getCenter(new T.Vector3()), projected = center.clone().project(this.sight);
    return Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && projected.z >= -1 && projected.z <= 1 && this.physics.segment(npc.eye, center, 'occluder', 0, item.collider) === null;
  }
  private approach(npc: NpcController, item: CarryItem) {
    const options: T.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const at = item.mesh.position.clone().add(new T.Vector3(Math.sin(angle) * .32, 0, Math.cos(angle) * .32));
      at.y = npc.floorHeight(new T.Vector3(at.x, npc.position.y, at.z));
      if (!this.physics.clear(at, .145, 1.6)) continue;
      // A clear volume alone is insufficient: do not approach on unsupported air above the sunken entrance.
      if (!this.physics.move(at.clone(), new T.Vector3(0, -.003, 0), .145, 1.6).grounded) continue;
      const distance = at.distanceTo(npc.position); if (distance > 3.5) continue;
      let clear = true;
      for (let t = 0; t <= distance; t += .06) {
        const step = npc.position.clone().lerp(at, distance > 0 ? t / distance : 0); step.y = npc.floorHeight(step);
        if (!this.physics.clear(step, .145, 1.6) || !this.physics.move(step.clone(), new T.Vector3(0, -.003, 0), .145, 1.6).grounded) { clear = false; break; }
      }
      if (clear) options.push(at);
    }
    return options.sort((a, b) => a.distanceToSquared(npc.position) - b.distanceToSquared(npc.position))[0] ?? null;
  }
  update(dt: number) {
    this.timer += dt; const checkResidents = this.timer >= .1; if (checkResidents) this.timer = 0;
    for (const definition of this.definitions) {
      if (!this.available(definition)) continue;
      if (definition.kind === 'activity') {
        if (!this.completed.has(definition.id) && definition.complete(this.context)) {
          this.completed.add(definition.id); this.onEvent({ kind: 'complete', text: `${definition.title} — お手伝いできました` });
        }
        continue;
      }
      const item = this.items.get(definition.itemId);
      // Player actions complete immediately; resident reactions happen independently afterwards.
      if (!this.completed.has(definition.id) && definition.complete(this.context)) {
        this.completed.add(definition.id); item.locked = true;
        this.onEvent({ kind: 'complete', text: `${definition.title} — お手伝いできました` });
      }
      if (!checkResidents) continue;
      if (!definition.ready(this.context) && item.status !== 'collected') { this.observed.delete(definition.id); this.traversed.delete(definition.id); }
      if (definition.ready(this.context) && this.observed.has(definition.id) && definition.reaction.passage) {
        const passage = definition.reaction.passage;
        if (this.npcs.some(npc => !npc.reacting && npc.speed > .02 && Math.hypot(npc.position.x - passage.center.x, npc.position.z - passage.center.z) <= passage.radius)) this.traversed.add(definition.id);
      }
      if (!definition.ready(this.context) || this.active.has(definition.id) || this.observed.has(definition.id)) continue;
      const npc = this.npcs.filter(n => !n.reacting && n.activity !== 'sit' && this.canSee(n, item)).sort((a, b) => a.position.distanceToSquared(item.mesh.position) - b.position.distanceToSquared(item.mesh.position))[0];
      if (!npc) continue;
      if (definition.reaction.kind === 'acknowledge') {
        // Notice a cleared passage while walking; do not take over the resident's routine.
        this.observed.add(definition.id);
        this.onEvent({ kind: 'speech', text: definition.reaction.response, npc });
        continue;
      }
      const approach = this.approach(npc, item); if (!approach) continue;
      const version = item.version; let collected = false;
      const started = npc.beginReaction({
        target: item.collider.box.getCenter(new T.Vector3()), approach, label: definition.reaction.label, response: definition.reaction.response,
        valid: () => collected || (item.version === version && definition.ready(this.context)),
        onAct: () => {
          if (!definition.ready(this.context) || item.version !== version) return false;
          collected = this.items.collect(item);
          if (collected) this.onEvent({ kind: 'speech', text: definition.reaction.response, npc });
          return collected;
        },
        onFinish: () => { this.active.delete(definition.id); this.observed.add(definition.id); },
        onCancel: () => { this.active.delete(definition.id); if (collected) this.observed.add(definition.id); },
      });
      if (started) this.active.set(definition.id, npc);
    }
  }
}
