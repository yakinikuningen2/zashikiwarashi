import * as T from 'three';
import type { PlayerState } from '../core/types';
import type { NpcController } from '../npc/NpcController';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { createNpcCamera, updateNpcCamera } from '../npc/vision';
import { visibility } from './StealthSystem';

const COLUMNS = 48, ROWS = 26, VERTICES = (COLUMNS + 1) * (ROWS + 1);
const MAX_SURFACE_EDGE = .65;
export function traceVisionSurface(camera: T.PerspectiveCamera, physics: PhysicsWorld, x: number, y: number) {
  const farPoint = new T.Vector3(x, y, 1).unproject(camera);
  const hit = physics.segment(camera.position, farPoint);
  const point = hit === null ? farPoint : camera.position.clone().lerp(farPoint, hit);
  // Move toward the eye to keep the overlay above the actual surface.
  if (hit !== null) point.addScaledVector(camera.position.clone().sub(point).normalize(), .006);
  return { point, hit: hit !== null };
}

interface VisionMesh {
  camera: T.PerspectiveCamera;
  surface: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  outline: T.LineSegments<T.BufferGeometry, T.LineBasicMaterial>;
  positions: Float32Array;
  indices: Uint32Array;
  edgePositions: Float32Array;
  hits: Uint8Array;
}

/** Draw only the first visible surfaces in the real detection frustum. */
export class VisionVisualization {
  readonly group = new T.Group();
  enabled = true;
  private nextRow = 0;
  private meshes: VisionMesh[];
  constructor(private physics: PhysicsWorld, private npcs: NpcController[]) {
    this.group.name = '人間の視界範囲';
    this.meshes = npcs.map(npc => {
      const positions = new Float32Array(VERTICES * 3), indices = new Uint32Array(COLUMNS * ROWS * 6);
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage));
      geometry.setIndex(new T.BufferAttribute(indices, 1).setUsage(T.DynamicDrawUsage)); geometry.setDrawRange(0, 0);
      const surface = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: 0xecc66f, transparent: true, opacity: .24, depthWrite: false, side: T.DoubleSide }));
      surface.name = `${npc.definition.name}の可視範囲`; surface.frustumCulled = false; surface.renderOrder = 1;
      const edgePositions = new Float32Array((COLUMNS * 2 + ROWS * 2 + 8) * 6);
      const edgeGeometry = new T.BufferGeometry(); edgeGeometry.setAttribute('position', new T.BufferAttribute(edgePositions, 3).setUsage(T.DynamicDrawUsage)); edgeGeometry.setDrawRange(0, 0);
      const outline = new T.LineSegments(edgeGeometry, new T.LineBasicMaterial({ color: 0xecc66f, transparent: true, opacity: .4, depthWrite: false }));
      outline.frustumCulled = false; this.group.add(surface, outline);
      return { camera: createNpcCamera(), surface, outline, positions, indices, edgePositions, hits: new Uint8Array(VERTICES) };
    });
  }
  toggle() { this.enabled = !this.enabled; this.group.visible = this.enabled; this.invalidate(); }
  invalidate() { this.nextRow = 0; }
  update(_dt: number, player: PlayerState) {
    this.group.visible = this.enabled;
    if (!this.enabled) return;
    if (this.nextRow === 0) this.npcs.forEach((npc, i) => updateNpcCamera(this.meshes[i]!.camera, npc.eye, npc.viewYaw, npc.viewPitch));
    // Spread the surface probes over frames so enabling the overlay doesn't stall movement.
    const start = performance.now(); let rows = 0;
    do {
      const row = this.nextRow;
      this.meshes.forEach(mesh => this.sampleRows(mesh, row, row + 1));
      this.nextRow++; rows++;
    } while (this.nextRow <= ROWS && rows < 4 && performance.now() - start < 6);
    if (this.nextRow > ROWS) { this.meshes.forEach(mesh => this.buildGeometry(mesh)); this.nextRow = 0; }
    this.updateColors(player);
  }
  refresh(player: PlayerState) {
    this.group.visible = this.enabled;
    if (!this.enabled) return;
    this.npcs.forEach((npc, i) => {
      const mesh = this.meshes[i]!;
      updateNpcCamera(mesh.camera, npc.eye, npc.viewYaw, npc.viewPitch);
      this.sampleRows(mesh, 0, ROWS + 1); this.buildGeometry(mesh);
    });
    this.nextRow = 0; this.updateColors(player);
  }
  private updateColors(player: PlayerState) {
    this.npcs.forEach((npc, i) => {
      const mesh = this.meshes[i]!;
      const seen = visibility(npc.eye, npc.viewYaw, player, this.physics, npc.viewPitch) > 0;
      mesh.surface.material.color.setHex(seen ? 0xe88066 : 0xecc66f);
      mesh.outline.material.color.copy(mesh.surface.material.color);
    });
  }
  private sampleRows(mesh: VisionMesh, start: number, end: number) {
    const { positions, hits } = mesh;
    for (let row = start; row < end; row++) for (let column = 0; column <= COLUMNS; column++) {
      const sample = traceVisionSurface(mesh.camera, this.physics, column / COLUMNS * 2 - 1, 1 - row / ROWS * 2);
      const index = row * (COLUMNS + 1) + column;
      sample.point.toArray(positions, index * 3); hits[index] = Number(sample.hit);
    }
  }
  private buildGeometry(mesh: VisionMesh) {
    const { positions, indices, hits } = mesh;
    let count = 0;
    const distance = (a: number, b: number) => Math.hypot(positions[a * 3]! - positions[b * 3]!, positions[a * 3 + 1]! - positions[b * 3 + 1]!, positions[a * 3 + 2]! - positions[b * 3 + 2]!);
    const triangle = (a: number, b: number, c: number) => {
      if (!hits[a] || !hits[b] || !hits[c]) return;
      // Don't bridge separate objects or fill the empty shadow behind furniture.
      if (distance(a, b) > MAX_SURFACE_EDGE || distance(b, c) > MAX_SURFACE_EDGE || distance(c, a) > MAX_SURFACE_EDGE) return;
      indices[count++] = a; indices[count++] = b; indices[count++] = c;
    };
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLUMNS; col++) {
      const a = row * (COLUMNS + 1) + col, b = a + 1, c = a + COLUMNS + 1, d = c + 1;
      triangle(a, c, b); triangle(b, c, d);
    }
    mesh.surface.geometry.setDrawRange(0, count); mesh.surface.geometry.getAttribute('position').needsUpdate = true; mesh.surface.geometry.getIndex()!.needsUpdate = true;
    let edgeCount = 0;
    const edge = (a: T.Vector3, b: T.Vector3) => { a.toArray(mesh.edgePositions, edgeCount); b.toArray(mesh.edgePositions, edgeCount + 3); edgeCount += 6; };
    const read = (index: number) => new T.Vector3().fromArray(positions, index * 3);
    const boundary: number[] = [];
    for (let c = 0; c <= COLUMNS; c++) boundary.push(c);
    for (let r = 1; r <= ROWS; r++) boundary.push(r * (COLUMNS + 1) + COLUMNS);
    for (let c = COLUMNS - 1; c >= 0; c--) boundary.push(ROWS * (COLUMNS + 1) + c);
    for (let r = ROWS - 1; r > 0; r--) boundary.push(r * (COLUMNS + 1));
    for (let i = 0; i < boundary.length; i++) {
      const a = boundary[i]!, b = boundary[(i + 1) % boundary.length]!;
      if (distance(a, b) < MAX_SURFACE_EDGE) edge(read(a), read(b));
    }
    for (const index of [0, COLUMNS, ROWS * (COLUMNS + 1), VERTICES - 1]) edge(mesh.camera.position, read(index));
    mesh.outline.geometry.setDrawRange(0, edgeCount / 3); mesh.outline.geometry.getAttribute('position').needsUpdate = true;
  }
}
