import type { Box3, Group, Mesh, Vector3 } from 'three';
export interface SolidVolume { overlapsBox(body: Box3): boolean; separationAlong(body: Box3, axis: 'x' | 'y' | 'z', sign: number): number; supportAt(position: Vector3, radius: number): number; segment(from: Vector3, to: Vector3, padding: number): number | null }
export interface Collider { sensor?: boolean; volume?: SolidVolume; id: string; box: Box3; camera: boolean; occluder: boolean; climbable: boolean; shape?: Mesh; stepHeight?: number }
export interface Room { id: string; name: string; bounds: Box3; subtitle: string }
export interface HidingSpot { name: string; bounds: Box3; maxHeight: number }
export interface Inspectable { name: string; position: Vector3; text: string; radius: number }
export type Activity = 'walk' | 'idle' | 'look' | 'inspect' | 'sit';
export interface RoutinePoint { position: Vector3; action: Activity; duration: number; facing: number; label: string; seat?: Vector3 }
export interface NpcDefinition { name: string; color: number; route: RoutinePoint[]; speed: number; hairStyle?: 'short' | 'tied' }
export interface StageData { group: Group; colliders: Collider[]; rooms: Room[]; hidingSpots: HidingSpot[]; inspectables: Inspectable[]; npcs: NpcDefinition[]; spawn: Vector3 }
export interface PlayerState { position: Vector3; height: number; crouched: boolean; grounded: boolean; speed: number; yaw: number; climbing: boolean }
