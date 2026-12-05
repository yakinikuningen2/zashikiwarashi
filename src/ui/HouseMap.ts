import type { StageData } from '../core/types';
import type { PlayerController } from '../characters/PlayerController';
import type { NpcController } from '../npc/NpcController';

export class HouseMap {
  private context: CanvasRenderingContext2D;
  constructor(canvas: HTMLCanvasElement, private stage: StageData) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Map canvas unavailable');
    this.context = context;
  }
  draw(player: PlayerController, npcs: NpcController[], currentRoom: string) {
    const c = this.context;
    const minX = Math.min(...this.stage.rooms.map(r => r.bounds.min.x)), maxX = Math.max(...this.stage.rooms.map(r => r.bounds.max.x));
    const minZ = Math.min(...this.stage.rooms.map(r => r.bounds.min.z)), maxZ = Math.max(...this.stage.rooms.map(r => r.bounds.max.z));
    const scale = Math.min(364 / (maxX - minX), 308 / (maxZ - minZ)), ox = 200 - (minX + maxX) * scale / 2, oz = 170 - (minZ + maxZ) * scale / 2;
    const x = (n: number) => ox + n * scale, z = (n: number) => oz + n * scale;
    c.clearRect(0, 0, 400, 340);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const room of this.stage.rooms) {
      const b = room.bounds;
      c.fillStyle = room.id === currentRoom ? '#a4b59938' : '#ded8be0a';
      c.strokeStyle = '#d0c2a777'; c.lineWidth = 1.5;
      c.fillRect(x(b.min.x), z(b.min.z), (b.max.x - b.min.x) * scale, (b.max.z - b.min.z) * scale);
      c.strokeRect(x(b.min.x), z(b.min.z), (b.max.x - b.min.x) * scale, (b.max.z - b.min.z) * scale);
      if (room.id === 'hall') continue;
      c.font = `${room.id === 'entry' || room.id === 'toilet' ? 18 : room.id === 'closet' ? 20 : 26}px "Yu Gothic",sans-serif`;
      c.fillStyle = room.id === currentRoom ? '#f1e8cb' : '#c2c5b0';
      c.fillText(room.id === 'closet' ? '押入' : room.name, x((b.min.x + b.max.x) / 2), z((b.min.z + b.max.z) / 2));
    }
    for (const npc of npcs) {
      c.fillStyle = '#d3a078'; c.beginPath(); c.arc(x(npc.position.x), z(npc.position.z), 5, 0, Math.PI * 2); c.fill();
    }
    c.save(); c.translate(x(player.position.x), z(player.position.z)); c.rotate(-player.yaw);
    c.fillStyle = '#e9ebc9'; c.beginPath(); c.moveTo(0, 9); c.lineTo(-6, -6); c.lineTo(0, -3); c.lineTo(6, -6); c.closePath(); c.fill(); c.restore();
  }
}
