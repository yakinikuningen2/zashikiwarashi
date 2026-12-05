import * as T from 'three';
export type SurfaceKind = 'wood' | 'woven';
/** Subtle repeating grain, filtered with mipmaps instead of sub-millimetre geometry. */
export function createSurfaceTexture(kind: SurfaceKind) {
  const size = 128, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const noise = ((x * 73856093 ^ y * 19349663) >>> 0) % 9 - 4;
    const grain = kind === 'wood'
      ? Math.sin(x * Math.PI / 8 + Math.sin(y * Math.PI / 64) * .7) * 4 + Math.sin(x * Math.PI / 32) * 3
      : Math.cos(x * Math.PI / 2) * 3 + Math.cos(y * Math.PI / 2) * 3 + ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 2 : -2);
    const value = Math.round(246 + grain + noise * .25), i = (y * size + x) * 4;
    pixels[i] = value; pixels[i + 1] = value; pixels[i + 2] = value; pixels[i + 3] = 255;
  }
  const texture = new T.DataTexture(pixels, size, size, T.RGBAFormat);
  texture.name = kind === 'wood' ? '木目・縮小補間あり' : '織り目・縮小補間あり';
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(kind === 'wood' ? 1 : 4, kind === 'wood' ? 2 : 6);
  texture.minFilter = T.LinearMipmapLinearFilter; texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true; texture.anisotropy = 8; texture.colorSpace = T.LinearSRGBColorSpace; texture.needsUpdate = true;
  return texture;
}
