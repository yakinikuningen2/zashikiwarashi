/** Pointer lock is optional: Tab releases it while leaving movement available. */
export class CursorController {
  private intentionalRelease = false;
  private wasLocked = false;
  onEscape = () => {};
  constructor(private canvas: HTMLCanvasElement) {
    this.sync();
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.canvas;
      const escaped = this.wasLocked && !locked && !this.intentionalRelease;
      this.wasLocked = locked;
      this.intentionalRelease = false;
      this.sync();
      if (escaped) this.onEscape();
    });
  }
  get locked() { return document.pointerLockElement === this.canvas; }
  private sync() { document.body.dataset.cursor = this.locked ? 'locked' : 'free'; }
  release() {
    if (!this.locked) return;
    this.intentionalRelease = true;
    document.exitPointerLock();
  }
  async capture() {
    if (this.locked) return;
    try { await this.canvas.requestPointerLock(); } catch { /* Camera dragging remains usable. */ }
    this.sync();
  }
  toggle() { if (this.locked) this.release(); else void this.capture(); }
}
