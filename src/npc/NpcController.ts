import * as T from 'three';
import type { NpcReaction, ReactionState } from './NpcReaction';
import { CharacterVisual } from '../characters/CharacterVisual';
import type { Activity, NpcDefinition } from '../core/types';
import { PhysicsWorld } from '../physics/PhysicsWorld';
export class NpcController {
  readonly visual: CharacterVisual;
  readonly position = new T.Vector3();
  yaw = 0; activity: Activity = 'idle'; label = ''; speed = 0;
  private reaction: ReactionState | null = null;
  get reacting() { return this.reaction !== null; }
  private index = 0; private waiting = 0;
  readonly eye = new T.Vector3();
  readonly viewDirection = new T.Vector3(0, 0, 1);
  get viewYaw() { return Math.atan2(this.viewDirection.x, this.viewDirection.z); }
  get viewPitch() { return Math.atan2(-this.viewDirection.y, Math.hypot(this.viewDirection.x, this.viewDirection.z)); }
  constructor(public readonly definition: NpcDefinition, private physics: PhysicsWorld) {
    this.visual = new CharacterVisual(false, definition.color, definition.hairStyle); this.reset();
  }
  reset() {
    this.cancelReaction();
    const first = this.definition.route[0]; if (!first) return;
    this.position.copy(first.position); this.yaw = first.facing; this.index = 0; this.waiting = first.duration;
    this.position.y = this.physics.supportHeight(this.position, .145);
    this.activity = first.action; this.label = first.label; this.speed = 0;
    this.visual.group.position.copy(this.position); this.visual.group.rotation.y = this.yaw;
    this.visual.animate(0, 0, false, true, false, first.action, 0); this.visual.eyePosition(this.eye); this.visual.eyeDirection(this.viewDirection);
  }
  update(dt: number, time: number) {
    if (this.reaction) { this.updateReaction(dt, time); return; }
    const route = this.definition.route;
    const target = route[this.index]; if (!target) return;
    this.speed = 0;
    if (this.waiting > 0) {
      this.waiting -= dt; this.activity = target.action; this.label = target.label;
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
  beginReaction(request: NpcReaction) {
    if (this.reaction || this.activity === 'sit') return false;
    this.reaction = { request, phase: 'approach', elapsed: 0, stalled: 0, acted: false }; return true;
  }
  cancelReaction() { const previous = this.reaction; this.reaction = null; previous?.request.onCancel(); }
  private updateReaction(dt: number, time: number) {
    const state = this.reaction!; const request = state.request;
    if (!request.valid()) { this.cancelReaction(); return; }
    this.speed = 0; state.elapsed += dt;
    if (state.phase === 'approach') {
      const delta = request.approach.clone().sub(this.position); delta.y = 0; const distance = delta.length();
      if (distance < .035) { state.phase = 'inspect'; state.elapsed = 0; }
      else {
        delta.normalize(); this.turn(Math.atan2(delta.x, delta.z), dt); this.activity = 'walk';
        const before = this.position.clone(), ahead = this.position.clone().addScaledVector(delta, Math.min(distance, this.definition.speed * dt));
        this.position.y = this.physics.supportHeight(ahead, .145);
        this.physics.move(this.position, delta.multiplyScalar(Math.min(distance, this.definition.speed * dt)), .145, 1.60);
        this.speed = before.distanceTo(this.position) / Math.max(dt, .0001);
        state.stalled = this.speed < .01 ? state.stalled + dt : 0;
        if (state.stalled > 1.5) { this.cancelReaction(); return; }
      }
    }
    if (state.phase !== 'approach') {
      this.activity = 'inspect'; this.turn(Math.atan2(request.target.x - this.position.x, request.target.z - this.position.z), dt);
      if (state.phase === 'inspect' && state.elapsed >= .75 && !state.acted) {
        if (!request.onAct()) { this.cancelReaction(); return; }
        state.acted = true; state.phase = 'respond'; state.elapsed = 0;
      }
      if (state.phase === 'respond' && state.elapsed >= 1.5) { this.reaction = null; request.onFinish(); }
    }
    this.label = state.phase === 'respond' ? request.response : request.label;
    this.visual.group.position.copy(this.position); this.visual.group.rotation.y = this.yaw;
    this.visual.animate(dt, this.speed, false, true, false, this.activity, time);
    if (state.phase !== 'approach') this.visual.reactPose(request.target, state.phase === 'inspect' ? Math.sin(Math.min(1, state.elapsed / .85) * Math.PI) : 0, state.phase === 'respond');
    this.visual.eyePosition(this.eye); this.visual.eyeDirection(this.viewDirection);
  }
  private turn(target: number, dt: number) {
    const delta = T.MathUtils.euclideanModulo(target - this.yaw + Math.PI, Math.PI * 2) - Math.PI;
    this.yaw += delta * (1 - Math.exp(-5 * dt));
  }
}
