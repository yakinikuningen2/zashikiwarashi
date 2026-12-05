import type { Box3, Vector3 } from 'three';
import type { ItemSystem, CarryItem } from '../items/ItemSystem';
import type { NpcController } from '../npc/NpcController';
export interface TaskContext {
  items: ItemSystem; npcs: NpcController[];
  observed: ReadonlySet<string>; traversed: ReadonlySet<string>;
}
export interface ItemTaskDefinition {
  kind?: 'item';
  id: string; title: string; objective: string; itemId: string; destination: Box3; destinationName: string;
  prerequisites?: readonly string[];
  ready: (context: TaskContext) => boolean;
  complete: (context: TaskContext) => boolean;
  reaction: { kind: 'collect' | 'acknowledge'; label: string; response: string; passage?: { center: Vector3; radius: number } };
}
export interface TaskRow { id: string; title: string; objective: string; hint: string; status: string; done: boolean }
export interface TaskEvent { kind: 'complete' | 'speech'; text: string; npc?: NpcController }
export function placedInside(item: CarryItem, destination: Box3) { return item.status === 'placed' && item.moved && destination.containsBox(item.collider.box); }

export interface ActivityTaskDefinition {
  kind: 'activity'; id: string; title: string; objective: string; hint: string;
  prerequisites?: readonly string[];
  complete: (context: TaskContext) => boolean;
  status: () => string;
  recover: () => void;
  reset: () => void;
  recoveryLabel: string;
}
export type TaskDefinition = ItemTaskDefinition | ActivityTaskDefinition;
