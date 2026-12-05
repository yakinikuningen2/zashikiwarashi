import * as T from 'three';
import type { NpcReaction, ReactionState } from './NpcReaction';
import { CharacterVisual } from '../characters/CharacterVisual';
import type { Activity, NpcDefinition } from '../core/types';
import { PhysicsWorld } from '../physics/PhysicsWorld';
const NPC_STEP_HEIGHT = .06;
export class NpcController {
  readonly visual: CharacterVisual;
  readonly position = new T.Vector3();
  yaw = 0; activity: Activity = 'idle'; label = ''; speed = 0;
  private reaction: ReactionState | null = null;
  private returnTo: T.Vector3 | null = null;
  get reacting() { return this.reaction !== null || this.returnTo !== null; }
  get returning() { return this.returnTo !== null; }
  private index = 0; private waiting = 0;
  readonly eye = new T.Vector3();
  readonly viewDirection = new T.Vector3(0, 0, 1);
  get viewYaw() { return Math.atan2(this.viewDirection.x, this.viewDirection.z); }
  get viewPitch() { return Math.atan2(-this.viewDirection.y, Math.hypot(this.viewDirection.x, this.viewDirection.z)); }
  constructor(public readonly definition: NpcDefinition, private physics: PhysicsWorld) {
    this.visual = new CharacterVisual(false, definition.color, definition.hairStyle); this.reset();
  }
  /** Adult walking and reaction routes use the same small-step clearance. */
  floorHeight(position: T.Vector3) { return this.physics.supportHeight(position, .145, NPC_STEP_HEIGHT); }
  reset() {
    this.cancelReaction(); this.returnTo = null;
    const first = this.definition.route[0]; if (!first) return;
    this.position.copy(first.position); this.yaw = first.facing; this.index = 0; this.waiting = first.duration;
    this.position.y = this.floorHeight(this.position);
    this.activity = first.action; this.label = first.label; this.speed = 0;
    this.visual.group.position.copy(this.position); this.visual.group.rotation.y = this.yaw;
    this.visual.animate(0, 0, false, true, false, first.action, 0); this.visual.eyePosition(this.eye); this.visual.eyeDirection(this.viewDirection);
  }
  update(dt: number, time: number) {
    if (this.reaction) { this.updateReaction(dt, time); return; }
    const route = this.definition.route;
    const target = route[this.index]; if (!target) return;
    this.speed = 0;
    if (this.returnTo) {
      this.activity = 'walk'; this.label = '生活行動に戻る';
      if (this.walkTowards(this.returnTo, dt, .003)) {
        this.position.copy(this.returnTo); this.position.y = this.floorHeight(this.position); this.returnTo = null;
      }
    } else if (this.waiting > 0) {
      this.waiting -= dt; this.activity = target.action; this.label = target.label;
      let face = target.facing;
      if (target.action === 'look') face += Math.sin(time * .8) * .65;
      this.turn(face, dt);
      if (this.waiting <= 0) { if (target.seat) { this.position.copy(target.position); this.position.y = this.floorHeight(this.position); } this.index = (this.index + 1) % route.length; }
    } else {
      this.activity = 'walk';
      this.label = target.label;
      if (this.walkTowards(target.position, dt)) {
        this.waiting = target.duration; this.position.copy(target.seat ?? target.position);
        if (!target.seat) this.position.y = this.floorHeight(this.position);
      }
    }
    this.visual.group.position.copy(this.position); this.visual.group.rotation.y = this.yaw;
    this.visual.animate(dt, this.speed, false, true, false, this.activity, time);
    this.visual.eyePosition(this.eye);
    this.visual.eyeDirection(this.viewDirection);
  }
  beginReaction(request: NpcReaction) {
    if (this.reacting || this.activity === 'sit') return false;
    this.reaction = { origin: this.position.clone(), request, phase: 'approach', elapsed: 0, stalled: 0, acted: false }; return true;
  }
  cancelReaction() {
    const previous = this.reaction; this.reaction = null;
    if (previous) { this.returnTo = previous.origin.clone(); previous.request.onCancel(); }
  }
  private updateReaction(dt: number, time: number) {
    const state = this.reaction!; const request = state.request;
    if (!request.valid()) { this.cancelReaction(); return; }
    this.speed = 0; state.elapsed += dt;
    if (state.phase === 'approach') {
      this.activity = 'walk';
      if (this.walkTowards(request.approach, dt)) { state.phase = 'inspect'; state.elapsed = 0; }
      else {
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
      if (state.phase === 'respond' && state.elapsed >= 1.5) { this.reaction = null; this.returnTo = state.origin.clone(); request.onFinish(); }
    }
    this.label = state.phase === 'respond' ? request.response : request.label;
    this.visual.group.position.copy(this.position); this.visual.group.rotation.y = this.yaw;
    this.visual.animate(dt, this.speed, false, true, false, this.activity, time);
    if (state.phase !== 'approach') this.visual.reactPose(request.target, state.phase === 'inspect' ? Math.sin(Math.min(1, state.elapsed / .85) * Math.PI) : 0, state.phase === 'respond');
    this.visual.eyePosition(this.eye); this.visual.eyeDirection(this.viewDirection);
  }
  private walkTowards(target: T.Vector3, dt: number, arrival = .035) {
    const delta = target.clone().sub(this.position); delta.y = 0;
    const distance = delta.length(); if (distance <= arrival) return true;
    delta.normalize(); this.turn(Math.atan2(delta.x, delta.z), dt);
    const before = this.position.clone(), amount = Math.min(distance, this.definition.speed * dt);
    const aheadFloor = this.floorHeight(this.position.clone().addScaledVector(delta, amount));
    // Step up before horizontal collision, but step down only after both axes have moved.
    // Lowering at the old position embeds the feet in a mat and ejects the NPC sideways.
    this.position.y = Math.max(this.position.y, aheadFloor);
    this.physics.move(this.position, delta.multiplyScalar(amount), .145, 1.60);
    this.position.y = this.floorHeight(this.position);
    this.speed = Math.hypot(this.position.x - before.x, this.position.z - before.z) / Math.max(dt, .0001);
    return false;
  }
  private turn(target: number, dt: number) {
    const delta = T.MathUtils.euclideanModulo(target - this.yaw + Math.PI, Math.PI * 2) - Math.PI;
    this.yaw += delta * (1 - Math.exp(-5 * dt));
  }
}
