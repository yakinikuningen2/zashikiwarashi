export class Input {
  private held = new Set<string>();
  private pressed = new Set<string>();
  private dx = 0;
  private dy = 0;
  private dragging = false;
  constructor(canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', e => {
      if (['Space', 'Tab', 'F3', 'KeyC', 'KeyV', 'KeyG', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) e.preventDefault();
      if (!this.held.has(e.code) && !e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', e => this.held.delete(e.code));
    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
    canvas.addEventListener('pointerdown', e => { if (e.button === 0 || e.button === 2) this.dragging = true; });
    window.addEventListener('pointerup', () => { this.dragging = false; });
    window.addEventListener('mousemove', e => {
      if (document.pointerLockElement === canvas || this.dragging) { this.dx += e.movementX; this.dy += e.movementY; }
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  down(...codes: string[]) { return codes.some(code => this.held.has(code)); }
  take(code: string) { const active = this.pressed.has(code); this.pressed.delete(code); return active; }
  mouse() { const result = { x: this.dx, y: this.dy }; this.dx = 0; this.dy = 0; return result; }
  reset() { this.held.clear(); this.pressed.clear(); this.dx = 0; this.dy = 0; this.dragging = false; }
}
