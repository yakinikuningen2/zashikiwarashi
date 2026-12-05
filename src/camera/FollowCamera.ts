import { Euler, MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { PlayerState } from '../core/types';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { PLAYER } from '../core/playerConfig';
export class FollowCamera {
  readonly camera = new PerspectiveCamera(59, 1, .004, 45);
  yaw = 0; pitch = .28; distance: number = PLAYER.cameraDistance;
  private target = new Vector3();
  private ready = false;
  private orientation = new Euler(0, 0, 0, 'YXZ');
  actualDistance: number = PLAYER.cameraDistance;
  constructor(private physics: PhysicsWorld) {}
  rotate(x: number, y: number) { this.yaw -= x * .0026; this.pitch = MathUtils.clamp(this.pitch + y * .0022, -Math.PI / 2, Math.PI / 2); }
  rotateKeys(horizontal: number, vertical: number, dt: number) { this.yaw -= horizontal * 1.9 * dt; this.pitch = MathUtils.clamp(this.pitch + vertical * 1.4 * dt, -Math.PI / 2, Math.PI / 2); }
  recenter(playerYaw: number) { this.yaw = playerYaw - Math.PI; this.pitch = .28; }
  reset() { this.ready = false; this.yaw = 0; this.pitch = .28; }
  update(dt: number, player: PlayerState) {
    const aim = player.position.clone().add(new Vector3(0, player.height * .82, 0));
    if (!this.ready) { this.target.copy(aim); this.ready = true; }
    this.target.lerp(aim, 1 - Math.exp(-16 * dt));
    // Don't let smoothed look-at remain on the far side of a wall.
    if (this.physics.segment(aim, this.target, 'camera', .015) !== null) this.target.copy(aim);
    const offset = new Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(this.distance);
    const desired = this.target.clone().add(offset);
    // The camera probe is narrower than the player's body so a wall-touching
    // character does not place the look-at point inside an expanded wall.
    const collision = this.physics.segment(this.target, desired, 'camera', .012);
    const allowed = collision === null ? this.distance : Math.max(.006, this.distance * collision - .004);
    this.actualDistance = allowed < this.actualDistance ? allowed : MathUtils.damp(this.actualDistance, allowed, 5, dt);
    this.camera.position.copy(this.target).addScaledVector(offset.normalize(), this.actualDistance);
    // Preserve yaw at the vertical poles; lookAt's world-up is singular there.
    this.orientation.set(-this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this.orientation);
  }
  resize(w: number, h: number) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
}
