import { Euler, MathUtils, PerspectiveCamera, Vector3 } from 'three';

const ASPECT = 16 / 10;
const HORIZONTAL_FOV = 92;
export const VISION = {
  range: 4.8,
  fov: HORIZONTAL_FOV,
  aspect: ASPECT,
  verticalFov: MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(HORIZONTAL_FOV / 2)) / ASPECT)),
  pitch: .28,
  detectSeconds: 1.65,
} as const;
export function createNpcCamera() { return new PerspectiveCamera(VISION.verticalFov, VISION.aspect, .015, VISION.range); }
const orientation = new Euler(0, 0, 0, 'YXZ');
export function updateNpcCamera(camera: PerspectiveCamera, eye: Vector3, yaw: number, pitch: number = VISION.pitch) {
  camera.position.copy(eye);
  camera.quaternion.setFromEuler(orientation.set(-pitch, yaw + Math.PI, 0, 'YXZ'));
  camera.updateMatrixWorld(true);
}
