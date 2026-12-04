import * as T from 'three';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { NpcController } from '../npc/NpcController';
import type { TaskSystem } from '../tasks/TaskSystem';
import './tasks.css';
export class TaskUI {
  private panel: HTMLElement;
  private list: HTMLElement;
  private button: HTMLButtonElement;
  private toast: HTMLElement;
  private toastTime = 0;
  private signature = '';
  private speeches: { npc: NpcController; element: HTMLElement; time: number }[] = [];
  onToggle = (_open: boolean) => {};
  get open() { return !this.panel.hidden; }
  constructor(private root: HTMLElement, private tasks: TaskSystem, private physics: PhysicsWorld) {
    this.button = document.createElement('button'); this.button.className = 'task-toggle'; this.button.id = 'tasks-toggle'; this.button.title = 'お手伝い一覧 (T)'; this.button.setAttribute('aria-controls', 'task-panel'); this.button.setAttribute('aria-expanded', 'false');
    root.querySelector('#extra-controls')!.append(this.button); this.button.addEventListener('click', () => this.onToggle(!this.open));
    this.panel = document.createElement('div'); this.panel.className = 'task-overlay'; this.panel.id = 'task-panel'; this.panel.hidden = true;
    this.panel.innerHTML = `<section class="task-menu" role="dialog" aria-modal="true" aria-labelledby="task-title"><div class="task-heading"><h2 id="task-title">小さなお手伝い</h2><button id="tasks-close" aria-label="ゲームに戻る">戻る</button></div><p class="task-intro">順番は自由。そっと運んだら、姿を隠して住人の反応を待とう。</p><ol class="task-list"></ol><details class="item-recovery"><summary>小物を見失ったとき</summary><p>未完了の小物だけ、最初の安全な場所へ戻せます。</p><div class="recovery-buttons"></div></details><p class="task-help">PC：Fで拾う・置く／Eで調べる・登る／Tで一覧。<br>スマホ：右下のボタンが近くの物に合わせて切り替わります。</p></section>`;
    root.append(this.panel); this.list = this.panel.querySelector('.task-list')!;
    this.panel.querySelector('#tasks-close')!.addEventListener('click', () => this.onToggle(false));
    this.panel.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      event.preventDefault(); event.stopPropagation();
      const controls = [...this.panel.querySelectorAll<HTMLElement>('button:not(:disabled),summary')].filter(el => el.getClientRects().length > 0);
      const current = controls.indexOf(document.activeElement as HTMLElement);
      controls[(current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length]?.focus();
    });
    const recovery = this.panel.querySelector('.recovery-buttons')!;
    for (const definition of tasks.definitions) {
      const button = document.createElement('button'); button.textContent = tasks.items.get(definition.itemId).definition.name + 'を元へ'; button.dataset.taskId = definition.id;
      button.addEventListener('click', () => { tasks.recover(definition.id); this.message('小物を最初の安全な場所へ戻しました'); this.update(); }); recovery.append(button);
    }
    this.toast = document.createElement('div'); this.toast.className = 'task-toast'; this.toast.hidden = true; this.toast.setAttribute('role', 'status'); this.toast.setAttribute('aria-live', 'polite'); root.append(this.toast);
    tasks.onEvent = event => { if (event.kind === 'complete') this.message(event.text); else if (event.npc) this.speak(event.npc, event.text); };
    tasks.items.onMessage = text => this.message(text);
    this.update();
  }
  show(open: boolean) {
    this.panel.hidden = !open; this.button.setAttribute('aria-expanded', String(open));
    if (open) { this.update(); this.panel.querySelector<HTMLElement>('#tasks-close')!.focus({ preventScroll: true }); }
  }
  clear() { this.show(false); this.toast.hidden = true; this.toastTime = 0; this.speeches.forEach(s => s.element.remove()); this.speeches = []; }
  message(text: string) { this.toast.textContent = text; this.toastTime = 4; this.toast.hidden = false; }
  private speak(npc: NpcController, text: string) {
    const element = document.createElement('div'); element.className = 'npc-speech'; element.textContent = text; this.root.append(element); this.speeches.push({ npc, element, time: 4 });
  }
  update() {
    const rows = this.tasks.rows(); this.button.textContent = `お手伝い ${this.tasks.completed.size}/${rows.length}`;
    this.panel.querySelectorAll<HTMLButtonElement>('[data-task-id]').forEach(button => button.disabled = this.tasks.completed.has(button.dataset.taskId!));
    const signature = JSON.stringify(rows); if (signature === this.signature) return; this.signature = signature;
    this.list.replaceChildren();
    for (const row of rows) {
      const li = document.createElement('li'); li.className = row.done ? 'done' : ''; li.dataset.taskId = row.id;
      const title = document.createElement('h3'); title.textContent = (row.done ? '✓ ' : '○ ') + row.title;
      const objective = document.createElement('p'); objective.textContent = row.objective;
      const status = document.createElement('strong'); status.textContent = row.status;
      const hint = document.createElement('small'); hint.textContent = row.hint;
      li.append(title, objective, status, hint); this.list.append(li);
    }
  }
  render(dt: number, camera: T.Camera, playing: boolean) {
    this.toastTime -= dt; this.toast.hidden = this.toastTime <= 0;
    for (const speech of this.speeches) {
      speech.time -= dt; if (speech.time <= 0) { speech.element.remove(); continue; }
      const position = speech.npc.eye.clone().add(new T.Vector3(0, .20, 0)).project(camera);
      speech.element.hidden = !playing || Math.abs(position.x) > .95 || Math.abs(position.y) > .9 || position.z < -1 || position.z > 1 || this.physics.segment(camera.position, speech.npc.eye, 'camera') !== null;
      speech.element.style.left = `${(position.x * .5 + .5) * this.root.clientWidth}px`;
      speech.element.style.top = `${(-position.y * .5 + .5) * this.root.clientHeight}px`;
    }
    this.speeches = this.speeches.filter(s => s.time > 0);
  }
}
