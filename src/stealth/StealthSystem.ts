import * as T from 'three';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import type { HidingSpot, PlayerState } from '../core/types';
import { NpcController } from '../npc/NpcController';
import { VISION, createNpcCamera, updateNpcCamera } from '../npc/vision';
import { PLAYER } from '../core/playerConfig';
export { VISION } from '../npc/vision';
const sightCamera = createNpcCamera();
export function visibility(eye: T.Vector3, yaw: number, player: PlayerState, physics: PhysicsWorld, pitch: number = VISION.pitch) {
  updateNpcCamera(sightCamera, eye, yaw, pitch);
  let count = 0;
  for (const height of [.2, .55, .88]) for (const side of [-1, 0, 1]) {
    const sample = player.position.clone().add(new T.Vector3(Math.cos(yaw) * side * PLAYER.radius * .6, player.height * height, -Math.sin(yaw) * side * PLAYER.radius * .6));
    const projected = sample.clone().project(sightCamera);
    if (Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && projected.z >= -1 && projected.z <= 1 && physics.segment(eye, sample) === null) count++;
  }
  return count / 9;
}
export class StealthSystem {
  suspicion = 0; seenBy = ''; visible = false; hidingName = ''; caught = false;
  detectionPaused = false;
  readonly debug = new T.Group();
  private rays: T.Line[] = [];
  private exposures: number[];
  constructor(private physics: PhysicsWorld, private npcs: NpcController[], private spots: HidingSpot[]) {
    this.exposures = npcs.map(() => 0);
    npcs.forEach(() => {
      const ray = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: 0xe78162 }));
      this.debug.add(ray); this.rays.push(ray);
    }); this.debug.visible = false;
  }
  reset() { this.suspicion = 0; this.caught = false; this.visible = false; this.seenBy = ''; this.exposures.fill(0); }
  setDetectionPaused(enabled: boolean) {
    this.detectionPaused = enabled; this.suspicion = 0; this.caught = false; this.exposures.fill(0);
  }
  update(dt: number, player: PlayerState) {
    this.visible = false; this.seenBy = ''; this.hidingName = '';
    const spot = this.spots.find(s => s.bounds.containsPoint(player.position.clone().add(new T.Vector3(0, .03, 0))) && player.height <= s.maxHeight);
    if (spot) this.hidingName = spot.name;
    this.npcs.forEach((npc, i) => {
      const sight = visibility(npc.eye, npc.viewYaw, player, this.physics, npc.viewPitch);
      // Hiding spots are feedback only: actual geometry must block every eye ray.
      const distance = npc.eye.distanceTo(player.position);
      const rate = sight * (player.crouched ? .48 : 1) * T.MathUtils.clamp(1.5 - distance / VISION.range, .45, 1.3);
      this.exposures[i] = this.detectionPaused ? 0 : T.MathUtils.clamp((this.exposures[i] ?? 0) + (sight > 0 ? dt * rate / VISION.detectSeconds : -dt * .42), 0, 1);
      if (sight > 0) { this.visible = true; this.seenBy = npc.definition.name; }
      const ray = this.rays[i]; if (ray && this.debug.visible) { ray.geometry.setFromPoints([npc.eye, player.position.clone().add(new T.Vector3(0, player.height * .55, 0))]); (ray.material as T.LineBasicMaterial).color.setHex(sight > 0 ? 0xdb6549 : 0x658e71); }
    });
    this.suspicion = Math.max(0, ...this.exposures);
    if (this.suspicion >= 1) this.caught = true;
  }
}
