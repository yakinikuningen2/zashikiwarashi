import type { Input } from './Input';

/** Independent pointer captures keep movement, camera and actions usable together. */
export class TouchControls {
  readonly element: HTMLElement;
  private stick: HTMLElement;
  private thumb: HTMLElement;
  private crouch: HTMLButtonElement;
  private stickPointer: number | null = null;
  private lookPointer: number | null = null;
  private lookPosition = { x: 0, y: 0 };
  private runPointers = new Set<number>();
  private captures = new Map<number, HTMLElement>();
  private interaction = { code: 'KeyE', label: '調べる' };
  private enabled = false;
  private touchMode = window.matchMedia('(pointer: coarse)').matches;
  get active() { return this.touchMode; }

  constructor(root: HTMLElement, canvas: HTMLCanvasElement, private input: Input) {
    this.element = document.createElement('div');
    this.element.className = 'touch-controls';
    this.element.setAttribute('aria-label', 'タッチ操作');
    this.element.innerHTML = `<div class="touch-stick" role="group" aria-label="移動スティック"><span class="stick-cross"></span><span class="stick-thumb"></span></div>
      <div class="touch-actions"><button type="button" data-action="run" aria-label="押している間走る" aria-pressed="false">走る</button><button type="button" data-action="crouch" aria-label="しゃがむ・立つを切り替え" aria-pressed="false">しゃがむ</button><button type="button" data-action="interact">調べる</button><button type="button" data-action="climb">登る</button><button type="button" data-action="jump" class="touch-jump">ジャンプ</button></div>`;
    root.append(this.element);
    this.stick = this.element.querySelector<HTMLElement>('.touch-stick')!;
    this.thumb = this.element.querySelector<HTMLElement>('.stick-thumb')!;
    this.crouch = this.element.querySelector<HTMLButtonElement>('[data-action="crouch"]')!;
    const setMode = (touch: boolean) => {
      if (this.touchMode !== touch) { this.reset(); this.touchMode = touch; }
      root.dataset.input = touch ? 'touch' : 'mouse';
      this.element.hidden = !this.enabled || !touch;
    };
    setMode(this.touchMode);
    window.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' || event.pointerType === 'pen') setMode(true);
      else if (!window.matchMedia('(pointer: coarse)').matches && !this.captures.size) setMode(false);
    }, true);
    this.stick.addEventListener('pointerdown', event => {
      if (!this.enabled || this.stickPointer !== null) return;
      event.preventDefault(); this.capture(event, this.stick); this.stickPointer = event.pointerId;
      this.moveStick(event);
    });
    this.stick.addEventListener('pointermove', event => {
      if (event.pointerId === this.stickPointer) { event.preventDefault(); this.moveStick(event); }
    });
    canvas.addEventListener('pointerdown', event => {
      if (!this.enabled || event.pointerType === 'mouse' || this.lookPointer !== null) return;
      event.preventDefault(); this.capture(event, canvas); this.lookPointer = event.pointerId;
      this.lookPosition = { x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId !== this.lookPointer) return;
      event.preventDefault();
      this.input.look((event.clientX - this.lookPosition.x) * 1.8, (event.clientY - this.lookPosition.y) * 1.8);
      this.lookPosition = { x: event.clientX, y: event.clientY };
    });
    this.element.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
      button.addEventListener('pointerdown', event => {
        if (!this.enabled) return;
        event.preventDefault(); this.capture(event, button);
        switch (button.dataset.action) {
          case 'run': this.runPointers.add(event.pointerId); this.input.hold('ShiftLeft', true); button.setAttribute('aria-pressed', 'true'); break;
          case 'crouch': this.input.press('KeyC'); break;
          case 'interact': this.input.press(this.interaction.code); break;
          case 'climb': this.input.press('KeyR'); break;
          case 'jump': this.input.press('Space'); break;
        }
      });
      // Retain semantic button activation for keyboard and assistive technology.
      button.addEventListener('click', event => {
        if (!this.enabled || event.detail !== 0) return;
        const code = ({ crouch: 'KeyC', interact: this.interaction.code, climb: 'KeyR', jump: 'Space' } as Record<string, string>)[button.dataset.action ?? ''];
        if (code) this.input.press(code);
      });
    });
    const release = (event: PointerEvent) => this.release(event.pointerId);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    root.addEventListener('lostpointercapture', release);
    input.onReset(() => this.reset());
    window.addEventListener('resize', () => this.reset());
  }
  setEnabled(enabled: boolean) {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (!enabled) this.reset();
    this.element.hidden = !enabled || !this.touchMode;
  }
  sync(crouched: boolean, interaction = { code: 'KeyE', label: '調べる' }) {
    this.interaction = interaction; this.element.querySelector<HTMLButtonElement>('[data-action=\"interact\"]')!.textContent = interaction.label;
    this.crouch.setAttribute('aria-pressed', String(crouched));
    this.crouch.textContent = crouched ? '立つ' : 'しゃがむ';
  }
  private capture(event: PointerEvent, element: HTMLElement) {
    element.setPointerCapture(event.pointerId); this.captures.set(event.pointerId, element);
  }
  private moveStick(event: PointerEvent) {
    const rect = this.stick.getBoundingClientRect();
    const radius = rect.width * .34;
    const x = (event.clientX - rect.left - rect.width / 2) / radius;
    const z = (event.clientY - rect.top - rect.height / 2) / radius;
    const length = Math.hypot(x, z), scale = Math.max(1, length);
    const magnitude = Math.min(1, Math.max(0, (length - .12) / .88));
    this.input.setMovement(length > 0 ? x / length * magnitude : 0, length > 0 ? z / length * magnitude : 0);
    this.thumb.style.transform = `translate(${x / scale * radius}px, ${z / scale * radius}px)`;
  }
  private release(pointerId: number) {
    const element = this.captures.get(pointerId); this.captures.delete(pointerId);
    if (this.stickPointer === pointerId) { this.stickPointer = null; this.input.setMovement(0, 0); this.thumb.style.transform = ''; }
    if (this.lookPointer === pointerId) this.lookPointer = null;
    this.runPointers.delete(pointerId);
    this.input.hold('ShiftLeft', this.runPointers.size > 0);
    this.element.querySelector('[data-action="run"]')?.setAttribute('aria-pressed', String(this.runPointers.size > 0));
    if (element?.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
  }
  private reset() { for (const pointerId of [...this.captures.keys()]) this.release(pointerId); }
}
