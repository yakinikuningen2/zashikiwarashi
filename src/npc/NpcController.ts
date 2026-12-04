import * as T from 'three';
import { CharacterVisual } from '../characters/CharacterVisual';
import type { Activity, NpcDefinition } from '../core/types';
import { PhysicsWorld } from '../physics/PhysicsWorld';
export class NpcController {
  readonly visual: CharacterVisual;
  readonly position = new T.Vector3();
  yaw = 0; activity: Activity = 'idle'; label = ''; speed = 0;
  private index = 0; private waiting = 0;
  readonly eye = new T.Vector3();
  readonly viewDirection = new T.Vector3(0, 0, 1);
  get viewYaw() { return Math.atan2(this.viewDirection.x, this.viewDirection.z); }
  get viewPitch() { return Math.atan2(-this.viewDirection.y, Math.hypot(this.viewDirection.x, this.viewDirection.z)); }
  constructor(public readonly definition: NpcDefinition, private physics: PhysicsWorld) {
    this.visual = new CharacterVisual(false, definition.color, definition.hairStyle); this.reset();
  }
  reset() {
    const first = this.definition.route[0]; if (!first) return;
    this.position.copy(first.position); this.yaw = first.facing; this.index = 0; this.waiting = first.duration;
    this.position.y = this.physics.supportHeight(this.position, .145);
    this.activity = first.action; this.label = first.label; this.speed = 0;
    this.visual.group.position.copy(this.position); this.visual.group.rotation.y = this.yaw;
    this.visual.animate(0, 0, false, true, false, first.action, 0); this.visual.eyePosition(this.eye); this.visual.eyeDirection(this.viewDirection);
  }
  update(dt: number, time: number) {
    const route = this.definition.route;
    const target = route[this.index]; if (!target) return;
    this.speed = 0;
    if (this.waiting > 0) {
      this.waiting -= dt; this.activity = target.action;
      let face = target.facing;
      if (target.action === 'look') face += Math.sin(time * .8) * .65;
      this.turn(face, dt);
      if (this.waiting <= 0) { if (target.seat) { this.position.copy(target.position); this.position.y = this.physics.supportHeight(this.position, .145); } this.index = (this.index + 1) % route.length; }
    } else {
      this.activity = 'walk';
      const delta = target.position.clone().sub(this.position); delta.y = 0;
      const distance = delta.length();
      if (distance < .035) {
        this.waiting = target.duration; this.position.copy(target.seat ?? target.position);
        if (!target.seat) this.position.y = this.physics.supportHeight(this.position, .145);
        this.label = target.label;
      } else {
        delta.normalize(); this.turn(Math.atan2(delta.x, delta.z), dt);
        const before = this.position.clone();
        const ahead = this.position.clone().addScaledVector(delta, Math.min(distance, this.definition.speed * dt));
        this.position.y = this.physics.supportHeight(ahead, .145);
        this.physics.move(this.position, delta.multiplyScalar(Math.min(distance, this.definition.speed * dt)), .145, 1.60);
        this.speed = before.distanceTo(this.position) / dt; this.label = target.label;
      }
    }
    this.visual.group.position.copy(this.position); this.visual.group.rotation.y = this.yaw;
    this.visual.animate(dt, this.speed, false, true, false, this.activity, time);
    this.visual.eyePosition(this.eye);
    this.visual.eyeDirection(this.viewDirection);
  }
  private turn(target: number, dt: number) {
    const delta = T.MathUtils.euclideanModulo(target - this.yaw + Math.PI, Math.PI * 2) - Math.PI;
    this.yaw += delta * (1 - Math.exp(-5 * dt));
  }
}
