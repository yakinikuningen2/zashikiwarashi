import type { Vector3 } from 'three';
export interface NpcReaction {
  target: Vector3; approach: Vector3; label: string; response: string;
  valid: () => boolean; onAct: () => boolean; onFinish: () => void; onCancel: () => void;
}
export interface ReactionState { origin: Vector3; request: NpcReaction; phase: 'approach' | 'inspect' | 'respond'; elapsed: number; stalled: number; acted: boolean }
