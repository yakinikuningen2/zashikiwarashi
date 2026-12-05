import * as T from 'three';
import type { PlayerState } from '../core/types';
import type { NpcController } from '../npc/NpcController';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import { createNpcCamera, updateNpcCamera } from '../npc/vision';
import { visibility } from './StealthSystem';

interface VisionView {
  camera: T.PerspectiveCamera;
  target: T.WebGLRenderTarget;
  projection: T.Matrix4;
  alert: { value: number };
}

/** Project contrasting visibility onto real surfaces, with smooth GPU occlusion and an inside contour. */
export class VisionVisualization {
  enabled = true;
  readonly views: VisionView[];
  private active = { value: 0 };
  private depthMaterial = new T.MeshDepthMaterial({ side: T.DoubleSide });
  private uniforms: Record<string, T.IUniform>;
  constructor(private physics: PhysicsWorld, private npcs: NpcController[], stage: T.Group, resolution = 512) {
    this.depthMaterial.colorWrite = false;
    this.views = npcs.map(() => {
      const target = new T.WebGLRenderTarget(resolution, resolution, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true });
      target.depthTexture = new T.DepthTexture(resolution, resolution, T.UnsignedIntType);
      target.depthTexture.minFilter = T.NearestFilter; target.depthTexture.magFilter = T.NearestFilter;
      const camera = createNpcCamera(); camera.layers.set(1);
      return { camera, target, projection: new T.Matrix4(), alert: { value: 0 } };
    });
    this.uniforms = { visionEnabled: this.active, visionTexel: { value: 1 / resolution }, visionNormalColor: { value: new T.Color(0x39c6e5) }, visionAlertColor: { value: new T.Color(0xf36d57) } };
    this.views.forEach((view, i) => {
      this.uniforms[`visionDepth${i}`] = { value: view.target.depthTexture };
      this.uniforms[`visionProjection${i}`] = { value: view.projection };
      this.uniforms[`visionAlert${i}`] = view.alert;
    });
    const materials = new Set<T.Material>();
    stage.traverse(object => {
      if (!(object instanceof T.Mesh)) return;
      if (object.userData.visionOccluder !== false) object.layers.enable(1); // Only the static household occludes vision; no extra camera window.
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    });
    for (const material of materials) this.patch(material);
  }
  dispose() { this.invalidate(); this.views.forEach(view => view.target.dispose()); this.depthMaterial.dispose(); }
  toggle() { this.enabled = !this.enabled; this.invalidate(); }
  invalidate() { this.active.value = 0; }
  update(dt: number, player: PlayerState) {
    if (!this.enabled) return;
    this.npcs.forEach((npc, i) => {
      const view = this.views[i]!;
      // Update both depth and projection every frame: no staggered ray-grid snapshots.
      updateNpcCamera(view.camera, npc.eye, npc.viewYaw, npc.viewPitch);
      view.projection.multiplyMatrices(view.camera.projectionMatrix, view.camera.matrixWorldInverse);
      const seen = visibility(npc.eye, npc.viewYaw, player, this.physics, npc.viewPitch) > 0;
      view.alert.value = dt > 0 ? T.MathUtils.damp(view.alert.value, Number(seen), 16, dt) : Number(seen);
    });
  }
  render(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, show = true) {
    this.active.value = Number(this.enabled && show);
    if (this.active.value) {
      const target = renderer.getRenderTarget(), override = scene.overrideMaterial;
      const shadows = renderer.shadowMap.enabled;
      try {
        renderer.shadowMap.enabled = false; scene.overrideMaterial = this.depthMaterial;
        for (const view of this.views) { renderer.setRenderTarget(view.target); renderer.clear(); renderer.render(scene, view.camera); }
      } finally {
        scene.overrideMaterial = override; renderer.shadowMap.enabled = shadows; renderer.setRenderTarget(target);
      }
    }
    renderer.render(scene, camera);
  }
  private patch(material: T.Material) {
    const previous = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer); Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = `varying vec3 vVisionWorld;\n${shader.vertexShader}`.replace('#include <project_vertex>', `
        vec4 visionLocal = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          visionLocal = instanceMatrix * visionLocal;
        #endif
        vVisionWorld = (modelMatrix * visionLocal).xyz;
        #include <project_vertex>`);
      const declarations = this.views.map((_, i) => `uniform sampler2D visionDepth${i}; uniform mat4 visionProjection${i}; uniform float visionAlert${i};`).join('\n');
      const blends = this.views.map((_, i) => `
        float mask${i} = visionMask(visionDepth${i}, visionProjection${i});
        visionCoverage = max(visionCoverage, mask${i});
        visionWarning = max(visionWarning, visionAlert${i} * smoothstep(0.02, 0.10, mask${i}));`).join('\n');
      shader.fragmentShader = `varying vec3 vVisionWorld;
        uniform float visionEnabled; uniform float visionTexel;
        uniform vec3 visionNormalColor; uniform vec3 visionAlertColor;
        ${declarations}
        float visionMask(sampler2D depthMap, mat4 projection) {
          vec4 clip = projection * vec4(vVisionWorld, 1.0);
          if (clip.w <= 0.0) return 0.0;
          vec3 p = clip.xyz / clip.w * 0.5 + 0.5;
          if (p.z < 0.0 || p.z > 1.0 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 0.0;
          float light = 0.0;
          // Receiver-plane correction keeps sloping floors smooth even with a small mobile depth map.
          vec3 dx = dFdx(p), dy = dFdy(p);
          float determinant = dx.x * dy.y - dx.y * dy.x;
          vec2 gradient = abs(determinant) > 1e-10 ? vec2(dx.z * dy.y - dy.z * dx.y, dx.x * dy.z - dy.x * dx.z) / determinant : vec2(0.0);
          vec2 texelPosition = p.xy / visionTexel - 0.5;
          vec2 base = floor(texelPosition), blend = smoothstep(vec2(0.0), vec2(1.0), fract(texelPosition));
          for (int y = 0; y <= 1; y++) for (int x = 0; x <= 1; x++) {
            vec2 sampleUv = (base + vec2(float(x), float(y)) + 0.5) * visionTexel;
            float closest = texture2D(depthMap, sampleUv).r;
            float receiver = p.z + dot(gradient, sampleUv - p.xy) - 0.000015;
            vec2 weight = mix(vec2(1.0) - blend, blend, vec2(float(x), float(y)));
            light += step(receiver, closest) * weight.x * weight.y;
          }
          float edge = min(min(p.x, 1.0 - p.x), min(p.y, 1.0 - p.y));
          return light * smoothstep(0.0, 0.015, edge);
        }
        ${shader.fragmentShader}`.replace('#include <dithering_fragment>', `if (visionEnabled > 0.5) {
          float visionCoverage = 0.0, visionWarning = 0.0;
          ${blends}
          // Blend once for overlapping residents; a warning always takes priority.
          vec3 visionTint = linearToOutputTexel(vec4(mix(visionNormalColor, visionAlertColor, visionWarning), 1.0)).rgb;
          float visionFill = visionCoverage * mix(0.42, 0.48, visionWarning);
          // An inside-only contour keeps the edge readable without painting behind an occluder.
          float visionBorder = clamp(fwidth(visionCoverage) * 2.0, 0.0, 1.0) * smoothstep(0.02, 0.12, visionCoverage);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, visionTint, mix(visionFill, 0.92, visionBorder));
        }\n#include <dithering_fragment>`);
    };
    material.customProgramCacheKey = () => `clear-vision-v2-${this.views.length}`;
    material.needsUpdate = true;
  }
}
