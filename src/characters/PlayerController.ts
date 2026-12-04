import { MathUtils, Vector3 } from 'three';
import { CharacterVisual } from './CharacterVisual';
import { Input } from '../core/Input';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import type { Collider, PlayerState } from '../core/types';
import { PLAYER } from '../core/playerConfig';
const STAND = PLAYER.height, CROUCH = PLAYER.crouchHeight, RADIUS = PLAYER.radius;
export class PlayerController implements PlayerState {
  readonly visual = new CharacterVisual(true, 0xa84f43);
  readonly position: Vector3;
  height: number = STAND; crouched = false; grounded = false; speed = 0; yaw = Math.PI; climbing = false;
  carryRadius = 0;
  get radius() { return Math.max(RADIUS, this.carryRadius); }
  private velocity = new Vector3();
  private grace = 0; private jumpBuffer = 0;
  private crouchRequested = false;
  private climbFrom = new Vector3(); private climbTo = new Vector3(); private climbTime = 0;
  constructor(private physics: PhysicsWorld, spawn: Vector3) { this.position = spawn.clone(); }
  reset(spawn: Vector3) {
    this.position.copy(spawn); this.velocity.set(0, 0, 0); this.climbing = false; this.crouched = false;
    this.carryRadius = 0; this.height = STAND; this.grounded = false; this.speed = 0; this.grace = 0; this.jumpBuffer = 0; this.crouchRequested = false;
  }
  climbCandidate(): { collider: Collider; target: Vector3 } | null {
    if (!this.grounded || this.climbing) return null;
    const forward = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let best: { collider: Collider; target: Vector3 } | null = null;
    let nearest: number = PLAYER.climbReach;
    for (const collider of this.physics.colliders) {
      if (!collider.climbable) continue;
      const rise = collider.box.max.y - this.position.y;
      if (rise < PLAYER.stepHeight || rise > PLAYER.maxClimbHeight) continue;
      const edge = collider.box.clampPoint(this.position, new Vector3()); edge.y = this.position.y;
      const offset = edge.clone().sub(this.position); const distance = offset.length();
      if (distance >= nearest || distance < .005 || offset.normalize().dot(forward) < .25) continue;
      const target = edge.clone().addScaledVector(offset, this.radius + .018); target.y = collider.box.max.y + .001;
      if (!this.physics.clear(target, this.radius, STAND)) continue;
      const lift = this.position.clone(); lift.y = target.y;
      if (!this.physics.clear(lift, this.radius, STAND)) continue;
      // Validate the entire mantle path, including clearance above the ledge.
      let safe = true;
      for (let i = 1; i <= 10; i++) if (!this.physics.clear(lift.clone().lerp(target, i / 10), this.radius, STAND)) { safe = false; break; }
      if (!safe) continue;
      best = { collider, target }; nearest = distance;
    }
    return best;
  }
  startClimb() {
    const candidate = this.climbCandidate(); if (!candidate) return false;
    this.climbFrom.copy(this.position); this.climbTo.copy(candidate.target); this.climbTime = 0;
    this.climbing = true; this.velocity.set(0, 0, 0); this.crouched = false; this.crouchRequested = false; this.height = STAND; return true;
  }
  update(dt: number, input: Input, cameraYaw: number) {
    if (input.take('KeyC') && !this.climbing) this.crouchRequested = !this.crouchRequested;
    if (input.take('Space')) this.jumpBuffer = .13;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.climbing) {
      this.climbTime += dt; const t = Math.min(1, this.climbTime / .48); const s = t * t * (3 - 2 * t);
      this.position.copy(this.climbFrom);
      this.position.y = MathUtils.lerp(this.climbFrom.y, this.climbTo.y + .025, Math.min(1, t * 2));
      if (t > .45) { this.position.x = MathUtils.lerp(this.climbFrom.x, this.climbTo.x, s); this.position.z = MathUtils.lerp(this.climbFrom.z, this.climbTo.z, s); }
      if (t === 1) { this.position.copy(this.climbTo); this.climbing = false; this.grounded = true; }
      return;
    }
    this.crouched = this.crouchRequested || (this.crouched && !this.physics.clear(this.position, this.radius, STAND));
    this.height = this.crouched ? CROUCH : STAND;
    const { x, z } = input.movement();
    const direction = new Vector3(x, 0, z).applyAxisAngle(new Vector3(0, 1, 0), cameraYaw);
    const maxSpeed = this.crouched ? PLAYER.crouchSpeed : input.down('ShiftLeft', 'ShiftRight') ? PLAYER.runSpeed : PLAYER.walkSpeed;
    const blend = 1 - Math.exp(-(this.grounded ? 18 : 6) * dt);
    this.velocity.x = MathUtils.lerp(this.velocity.x, direction.x * maxSpeed, blend);
    this.velocity.z = MathUtils.lerp(this.velocity.z, direction.z * maxSpeed, blend);
    if (direction.lengthSq() > 0) this.yaw += MathUtils.euclideanModulo(Math.atan2(direction.x, direction.z) - this.yaw + Math.PI, Math.PI * 2) - Math.PI;
    this.grace = this.grounded ? .10 : this.grace - dt;
    if (this.jumpBuffer > 0 && this.grace > 0 && !this.crouched) { this.velocity.y = PLAYER.jumpSpeed; this.jumpBuffer = 0; this.grace = 0; this.grounded = false; }
    this.velocity.y -= PLAYER.gravity * dt;
    const previous = this.position.clone();
    const hit = this.physics.move(this.position, this.velocity.clone().multiplyScalar(dt), this.radius, this.height);
    // Accept a step only when it improves horizontal progress AND lands on a surface.
    // Counting the upward offset as progress made the old code hop against tall walls.
    if ((hit.x || hit.z) && this.grounded && this.velocity.y <= 0) {
      const step = previous.clone().add(new Vector3(0, PLAYER.stepHeight, 0));
      if (this.physics.clear(step, this.radius, this.height)) {
        this.physics.move(step, new Vector3(this.velocity.x * dt, 0, this.velocity.z * dt), this.radius, this.height);
        const horizontalProgress = (p: Vector3) => (p.x - previous.x) * direction.x + (p.z - previous.z) * direction.z;
        if (horizontalProgress(step) > horizontalProgress(this.position) + .00001) {
          const landing = this.physics.move(step, new Vector3(0, -PLAYER.stepHeight - .002, 0), this.radius, this.height);
          if (landing.grounded) { this.position.copy(step); hit.grounded = true; hit.y = true; }
        }
      }
    }
    this.grounded = hit.grounded;
    if (hit.y) this.velocity.y = 0;
    if (hit.x) this.velocity.x = 0;
    if (hit.z) this.velocity.z = 0;
    this.speed = Math.hypot(this.position.x - previous.x, this.position.z - previous.z) / dt;
  }
  render(dt: number, time: number) {
    this.visual.group.position.copy(this.position);
    this.visual.group.rotation.y = MathUtils.damp(this.visual.group.rotation.y, this.yaw, 18, dt);
    this.visual.animate(dt, this.speed, this.crouched, this.grounded, this.climbing, 'idle', time);
    this.visual.carryPose(this.carryRadius > 0);
  }
}
