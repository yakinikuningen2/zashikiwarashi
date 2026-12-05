export class Input {
  private receivedShortcuts = {g:0,f2:0};
  get shortcutDiagnostics(){return {...this.receivedShortcuts};}
  private held = new Set<string>();
  private pressed = new Set<string>();
  private virtualHeld = new Set<string>();
  private touchMove = { x: 0, z: 0 };
  private resetListeners = new Set<() => void>();
  private dx = 0;
  private dy = 0;
  private dragging = false;
  private mouseLook = false;
  constructor(canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', e => {
      if(!e.repeat){if(e.code==='KeyG')this.receivedShortcuts.g++;if(e.code==='F2')this.receivedShortcuts.f2++;}
      const tag = (e.target as HTMLElement | null)?.tagName;
      const menuControl = tag && ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY'].includes(tag);
      if (!menuControl && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'KeyR', 'KeyH', 'KeyM', 'Backspace', 'KeyB', 'F2', 'F3', 'KeyF', 'KeyT', 'KeyC', 'KeyV', 'KeyG', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) e.preventDefault();
      if (!this.held.has(e.code) && !e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', e => this.held.delete(e.code));
    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
    canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 2) { e.preventDefault(); this.press('KeyR'); }
      else if (e.pointerType === 'mouse' && e.button === 0) this.dragging = true; });
    window.addEventListener('pointerup', () => { this.dragging = false; });
    window.addEventListener('mousemove', e => {
      if (this.mouseLook || document.pointerLockElement === canvas || this.dragging) { this.dx += e.movementX; this.dy += e.movementY; }
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('pointercancel', () => this.reset());
  }
  down(...codes: string[]) { return codes.some(code => this.held.has(code) || this.virtualHeld.has(code)); }
  /** Keyboard and analog movement share a unit disk; light stick input walks slowly. */
  movement() {
    const x = Number(this.down('KeyD')) - Number(this.down('KeyA')) + this.touchMove.x;
    const z = Number(this.down('KeyS')) - Number(this.down('KeyW')) + this.touchMove.z;
    const scale = Math.max(1, Math.hypot(x, z));
    return { x: x / scale, z: z / scale };
  }
  cameraAxes() { return { x: Number(this.down('ArrowRight')) - Number(this.down('ArrowLeft')), y: Number(this.down('ArrowDown')) - Number(this.down('ArrowUp')) }; }
  setMovement(x: number, z: number) {
    const scale = Math.max(1, Math.hypot(x, z));
    this.touchMove = { x: x / scale, z: z / scale };
  }
  hold(code: string, active: boolean) { if (active) this.virtualHeld.add(code); else this.virtualHeld.delete(code); }
  press(code: string) { this.pressed.add(code); }
  look(x: number, y: number) { this.dx += x; this.dy += y; }
  onReset(callback: () => void) { this.resetListeners.add(callback); }
  take(code: string) { const active = this.pressed.has(code); this.pressed.delete(code); return active; }
  /** Hidden-cursor play also accepts ordinary motion, even if pointer lock is unavailable. */
  setMouseLook(enabled: boolean) {
    if (this.mouseLook === enabled) return;
    this.mouseLook = enabled; this.dx = 0; this.dy = 0;
  }
  mouse() { const result = { x: this.dx, y: this.dy }; this.dx = 0; this.dy = 0; return result; }
  reset(preserveKeyboard = false) {
    if (!preserveKeyboard) this.held.clear(); this.virtualHeld.clear(); this.pressed.clear(); this.setMovement(0, 0);
    this.dx = 0; this.dy = 0; this.dragging = false;
    this.resetListeners.forEach(callback => callback());
  }
}
