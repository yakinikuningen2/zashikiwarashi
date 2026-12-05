import * as T from 'three';
export type GraphicsQuality = 'low' | 'standard' | 'high';
const profiles = {
  low: { ratio: 1, shadow: 512, anisotropy: 2 },
  standard: { ratio: 1.5, shadow: 1024, anisotropy: 4 },
  high: { ratio: 2, shadow: 2048, anisotropy: 8 },
} as const;
export function applyGraphicsQuality(renderer: T.WebGLRenderer, light: T.DirectionalLight, stage: T.Group, quality: GraphicsQuality) {
  const profile = profiles[quality]; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.ratio));
  if (light.shadow.mapSize.x !== profile.shadow) {
    light.shadow.mapSize.set(profile.shadow, profile.shadow); light.shadow.map?.dispose(); light.shadow.map = null; light.shadow.needsUpdate = true;
  }
  const textures = new Set<T.Texture>();
  stage.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      const map = (material as T.MeshStandardMaterial).map; if (map) textures.add(map);
    }
  });
  for (const texture of textures) {
    const anisotropy = Math.min(profile.anisotropy, renderer.capabilities.getMaxAnisotropy());
    if (texture.anisotropy !== anisotropy) { texture.anisotropy = anisotropy; texture.needsUpdate = true; }
  }
}
