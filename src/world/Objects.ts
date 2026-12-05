import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createSurfaceTexture, type SurfaceKind } from './SurfaceTextures';
import type { Collider } from '../core/types';
export const palette = { wood: 0x855939, darkWood: 0x543d2e, lightWood: 0xb3895c, plaster: 0xe7dbc2, paper: 0xf6e9c9, green: 0x747c57, red: 0x9e4940, cream: 0xd8c6a2 };
export class Objects {
  readonly group = new T.Group();
  readonly colliders: Collider[] = [];
  private surfaceMaterials = new Map<string, T.MeshStandardMaterial>();
  private surfaceTextures = new Map<SurfaceKind, T.Texture>();
  private materials = new Map<number, T.MeshStandardMaterial>();
  private collisionSources: { object: T.Object3D; id: string; climbable: boolean }[] = [];
  private solid(object: T.Object3D, id: string, climbable = true) {
    object.name = id;
    this.collisionSources.push({ object, id, climbable });
  }
  optimize() {
    this.group.updateMatrixWorld(true);
    // Generate bounds after all rotations and scaling, not when a primitive is created.
    for (const source of this.collisionSources) this.colliders.push({ id: source.id, box: new T.Box3().setFromObject(source.object), camera: true, occluder: true, climbable: source.climbable, shape: source.object instanceof T.Mesh ? source.object : undefined });
    this.collisionSources = [];
    const batches = new Map<T.Material, Map<boolean, T.BufferGeometry[]>>();
    this.group.traverse(object => {
      if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return;
      const variants = batches.get(object.material) ?? new Map<boolean, T.BufferGeometry[]>();
      const geometries = variants.get(object.castShadow) ?? [];
      const copy = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      geometries.push(copy.applyMatrix4(object.matrixWorld)); variants.set(object.castShadow, geometries); batches.set(object.material, variants);
      object.geometry.dispose();
    });
    this.group.clear();
    batches.forEach((variants, material) => variants.forEach((geometries, castShadow) => {
      const geometry = mergeGeometries(geometries, false);
      if (geometry) { const mesh = new T.Mesh(geometry, material); mesh.castShadow = castShadow; mesh.receiveShadow = true; this.group.add(mesh); }
      geometries.forEach(g => g.dispose());
    }));
  }
  material(color: number) {
    let mat = this.materials.get(color);
    if (!mat) { mat = new T.MeshStandardMaterial({ color, roughness: 0.83 }); this.materials.set(color, mat); }
    return mat;
  }
  private surfaceMaterial(color: number, kind: SurfaceKind) {
    const key = kind + color; let material = this.surfaceMaterials.get(key);
    if (!material) {
      let texture = this.surfaceTextures.get(kind);
      if (!texture) { texture = createSurfaceTexture(kind); this.surfaceTextures.set(kind, texture); }
      material = this.material(color).clone(); material.map = texture; this.surfaceMaterials.set(key, material);
    }
    return material;
  }
  box(name: string, x: number, y: number, z: number, w: number, h: number, d: number, color: number, solid = true, round = 0, surface?: SurfaceKind) {
    const mesh = new T.Mesh(round ? new RoundedBoxGeometry(w, h, d, 3, Math.min(round, w / 3, h / 3, d / 3)) : new T.BoxGeometry(w, h, d), surface ? this.surfaceMaterial(color, surface) : this.material(color));
    mesh.position.set(x, y + h / 2, z); mesh.name = name; mesh.castShadow = solid; mesh.receiveShadow = true; this.group.add(mesh);
    if (solid) this.solid(mesh, name, !name.startsWith('壁') && !name.startsWith('床'));
    return mesh;
  }
  cylinder(x: number, y: number, z: number, r: number, h: number, color: number, topR = r, name = '小物') {
    const m = new T.Mesh(new T.CylinderGeometry(topR, r, h, 32), this.material(color));
    m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; this.group.add(m); this.solid(m, name); return m;
  }
  sphere(x: number, y: number, z: number, r: number, color: number, scale = new T.Vector3(1, 1, 1), name = '小物') {
    const m = new T.Mesh(new T.SphereGeometry(r, 24, 16), this.material(color)); m.position.set(x, y, z); m.scale.copy(scale); m.castShadow = true; this.group.add(m); this.solid(m, name); return m;
  }
  table(x: number, z: number, w: number, d: number, height: number, color = palette.wood) {
    this.box('机の天板', x, height - 0.055, z, w, .055, d, color, true, .025);
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box('机の脚', x + a * (w / 2 - .09), 0, z + b * (d / 2 - .09), .075, height - .055, .075, palette.darkWood, true, .012);
  }
  chair(x: number, z: number, facing = 0) {
    // Axis-aligned furniture keeps visual geometry and collision volumes identical.
    this.box('椅子の座面', x, .40, z, .43, .065, .43, palette.lightWood, true, .025);
    const dz = -Math.cos(facing) * .19;
    this.box('椅子の背', x, .46, z + dz, .43, .43, .045, palette.lightWood, true, .025);
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box('椅子の脚', x + a * .16, 0, z + b * .16, .045, .40, .045, palette.wood);
  }
  cushion(x: number, z: number, color: number, y = 0) {
    this.box('座布団', x, y, z, .44, .065, .44, color, true, .035);
    this.sphere(x, y + .065, z, .016, palette.cream, new T.Vector3(1, .3, 1));
  }
  plant(x: number, z: number, y = 0, size = 1) {
    this.cylinder(x, y, z, .13 * size, .23 * size, 0x9b7154, .17 * size, '植木鉢');
    this.cylinder(x, y + .23 * size, z, .15 * size, .012, 0x514333, .15 * size, '鉢の土');
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4; const h = (.36 + (i % 3) * .10) * size;
      const leaf = this.sphere(x + Math.sin(a) * .10 * size, y + h, z + Math.cos(a) * .10 * size, .11 * size, i % 2 ? 0x536d44 : 0x74834d, new T.Vector3(.6, 1.7, .35), '植物の葉');
      leaf.rotation.set(.3 * Math.cos(a), a, .5 * Math.sin(a));
    }
  }
  book(x: number, y: number, z: number, color: number, w = .26, d = .20) {
    this.box('本の表紙', x, y, z, w, .013, d, color, false, .003).castShadow = true;
    this.box('本のページ', x, y + .013, z, w - .018, .034, d - .012, 0xe9dfc5, false).castShadow = true;
    this.box('本の表紙', x, y + .047, z, w, .012, d, color, false).castShadow = true;
    // Treat the whole book as one solid volume, matching both covers and pages.
    this.colliders.push({ id: '本', box: new T.Box3(new T.Vector3(x - w / 2, y, z - d / 2), new T.Vector3(x + w / 2, y + .059, z + d / 2)), camera: true, occluder: true, climbable: true });
  }
  cup(x: number, y: number, z: number, color = 0xa5af95) {
    this.cylinder(x, y, z, .042, .075, color, .052, '湯呑');
    this.cylinder(x, y + .075, z, .045, .0015, 0x63583c, .045, '湯呑の中身');
  }
  shoji(x: number, z: number, w: number, alongZ = false) {
    const frame = new T.Group();
    const add = (a: number, y: number, width: number, height: number, color: number, depth: number) => {
      const m = new T.Mesh(new T.BoxGeometry(width, height, depth), this.material(color)); m.position.set(a, y, 0); m.castShadow = true; frame.add(m); this.solid(m, '障子', false);
    };
    add(0, 1.25, w, 2.5, palette.paper, .018);
    for (let i = 0; i <= 6; i++) add(-w / 2 + i * w / 6, 1.25, .022, 2.5, palette.wood, .045);
    for (let i = 0; i <= 9; i++) add(0, i * 2.5 / 9, w, .022, palette.wood, .045);
    frame.position.set(x, .08, z); if (alongZ) frame.rotation.y = Math.PI / 2; this.group.add(frame);
  }
}
