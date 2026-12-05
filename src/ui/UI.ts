import type { PlayerController } from '../characters/PlayerController';
import type { NpcController } from '../npc/NpcController';
import type { StealthSystem } from '../stealth/StealthSystem';
import type { StageData } from '../core/types';
import { TitleScreen } from './TitleScreen';
import type { GraphicsQuality } from '../rendering/GraphicsQuality';
import { bindMenuNavigation } from './MenuNavigation';
import { HouseMap } from './HouseMap';

export class UI {
  private overlay: HTMLElement;
  private warning: HTMLElement;
  private fill: HTMLElement;
  private debug: HTMLElement;
  private cursorButton: HTMLButtonElement;
  private room: HTMLElement;
  private action: HTMLElement;
  private hiding: HTMLElement;
  private warningLabel: HTMLElement;
  private warningValue: HTMLElement;
  private crouchKey: HTMLElement;
  private map: HouseMap;
  private visionButton: HTMLElement;
  private visionLegend: HTMLElement;
  private testButton: HTMLElement;
  private keyboardMenu: ReturnType<typeof bindMenuNavigation>;
  private detectionPaused = false;
  onGraphicsChange = (_quality: GraphicsQuality) => {};
  onAthletic = () => {};
  onStart = () => {};
  onRetry = () => {};
  onPause = () => {};
  onCursor = () => {};
  onCloseInspection = () => {};
  onTitle = () => {};
  onVisionToggle = () => {};
  onDetectionChange = (_enabled: boolean) => {};
  constructor(root: HTMLElement, private stage: StageData, private quality: GraphicsQuality = 'high') {
    root.insertAdjacentHTML('beforeend', `
      <div id="room-name" class="room-name" aria-label="現在の部屋"></div>
      <nav class="quick-controls" aria-label="ゲーム操作">
        <button id="mobile-menu" class="icon-button mobile-only" aria-label="表示と操作のメニュー" aria-expanded="false" aria-controls="extra-controls"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg></button>
        <div id="extra-controls" class="extra-controls">
        <button id="test-toggle" class="test-button" title="無敵モード (G / F2)" aria-label="無敵モードを切り替え" aria-pressed="false">G 無敵モード</button>
        <button id="vision-toggle" class="icon-button" title="視界範囲の表示・非表示 (V)" aria-label="人間の視界範囲を非表示" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><span class="mobile-only">視界範囲</span></button>
        <button id="map-toggle" class="mobile-only" aria-pressed="false">地図</button><button id="help-button" class="mobile-only">操作方法</button></div>
        <button id="cursor-toggle" class="icon-button" title="カーソル切り替え (Tab)" aria-label="カーソルを表示">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v16l4-4 3 6 3-1-3-6h6Z"/></svg>
        </button>
        <button id="pause-button" class="icon-button" title="一時停止 (Esc)" aria-label="一時停止">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>
        </button>
      </nav>
      <aside id="vision-legend" class="vision-legend" aria-label="視界の色"><span><i class="sight-normal"></i>人間の視界</span><span><i class="sight-alert"></i>視認中</span></aside>
      <aside class="house-map" aria-label="見取り図"><canvas id="house-map" width="400" height="340" aria-label="住宅の間取りと現在地"></canvas><div class="map-legend"><i class="player-dot"></i> 自分 <i class="npc-dot"></i> 人間</div></aside>
      <section id="warning" class="warning" aria-label="発見メーター"><div class="warning-heading"><span id="warning-label">発見メーター</span><strong id="warning-value">0%</strong></div><div class="warning-track" role="progressbar" aria-label="発見される危険度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="warning-fill"></div></div></section>
      <div id="hiding-state" class="hiding-state" hidden>隠れ中</div>
      <div id="action-hint" class="action-hint" hidden></div>
      <footer class="controls" aria-label="操作方法"><span><kbd>WASD</kbd>移動</span><span><kbd>↑↓←→</kbd>視点</span><span><kbd>Q</kbd>背後へ</span><span><kbd>Space</kbd>ジャンプ</span><span><kbd>Shift</kbd>走る</span><span id="crouch-key"><kbd>C</kbd>しゃがみ切替</span><span><kbd>E</kbd>調べる</span><span><kbd>R</kbd>登る</span><span><kbd>F</kbd>拾う・置く</span><span><kbd>T</kbd>お手伝い</span><span><kbd>G / F2</kbd>無敵モード</span><span><kbd>H</kbd>操作方法</span><span><kbd>Esc</kbd>一時停止</span></footer>
      <div class="debug-panel" id="debug-panel" hidden></div>
      <div class="overlay" id="overlay"></div>
    `);
    const get = (id: string) => { const el = root.querySelector<HTMLElement>('#' + id); if (!el) throw new Error(id); return el; };
    this.overlay = get('overlay'); this.warning = get('warning'); this.fill = get('warning-fill'); this.debug = get('debug-panel');
    this.cursorButton = get('cursor-toggle') as HTMLButtonElement;
    this.room = get('room-name'); this.action = get('action-hint'); this.hiding = get('hiding-state');
    this.warningLabel = get('warning-label'); this.warningValue = get('warning-value'); this.crouchKey = get('crouch-key');
    this.map = new HouseMap(get('house-map') as HTMLCanvasElement, stage);
    this.visionButton = get('vision-toggle'); this.visionLegend = get('vision-legend'); this.testButton = get('test-toggle');
    this.keyboardMenu = bindMenuNavigation(this.overlay, () => root.dataset.screen !== 'start');
    this.showStart();
    const controls = root.querySelector<HTMLElement>('.controls')!;
    new ResizeObserver(() => root.style.setProperty('--controls-height', `${controls.getBoundingClientRect().height}px`)).observe(controls);
    const menu = get('mobile-menu');
    const closeMenu = () => { root.dataset.options = 'closed'; menu.setAttribute('aria-expanded', 'false'); };
    menu.addEventListener('click', () => {
      const open = root.dataset.options !== 'open'; root.dataset.options = open ? 'open' : 'closed'; menu.setAttribute('aria-expanded', String(open));
    });
    get('map-toggle').addEventListener('click', () => { this.toggleMap(); closeMenu(); });
    get('help-button').addEventListener('click', () => { closeMenu(); this.showHelp(); });
    get('pause-button').addEventListener('click', () => this.onPause());
    this.cursorButton.addEventListener('click', () => this.onCursor());
    this.visionButton.addEventListener('click', () => this.onVisionToggle());
    this.testButton.addEventListener('click', () => this.onDetectionChange(!this.detectionPaused));
  }
  showStart() {
    this.overlay.closest<HTMLElement>('#app')!.dataset.screen = 'start';
    const title = new TitleScreen({
      quality: this.quality, detectionPaused: this.detectionPaused, onAthletic:()=>this.onAthletic(), onStart: () => this.onStart(),
      onQuality: quality => { this.quality = quality; this.onGraphicsChange(quality); },
      onDetection: paused => this.onDetectionChange(paused),
    });
    this.overlay.replaceChildren(title.element); this.overlay.hidden = false;
    this.overlay.querySelector<HTMLButtonElement>('#start')!.focus({ preventScroll: true });
  }
  hideOverlay() { this.overlay.closest<HTMLElement>('#app')!.dataset.options = 'closed'; this.overlay.closest<HTMLElement>('#app')!.querySelector('#mobile-menu')?.setAttribute('aria-expanded', 'false'); this.overlay.hidden = true; this.overlay.closest<HTMLElement>('#app')!.dataset.screen = 'play'; }
  toggleMap() {
    const root = this.overlay.closest<HTMLElement>('#app')!;
    const currentlyOpen = root.dataset.map ? root.dataset.map === 'open' : root.dataset.input !== 'touch';
    root.dataset.map = currentlyOpen ? 'closed' : 'open'; root.querySelector('#map-toggle')?.setAttribute('aria-pressed', String(!currentlyOpen));
  }
  showHelp() {
    this.onPause(); const help = document.createElement('div'); help.className = 'pause-help mobile-pause-help'; help.dataset.menuScroll = '';
    help.innerHTML = '<p>WASD：移動　Shift：走る<br>矢印キー：視点　Q：背後へ戻す<br>Space：ジャンプ　C：しゃがむ<br>E：調べる／押す／窓を開ける　R・右クリック：登る（空中も可）<br>F：拾う・置く　T：お手伝い<br>M：地図　V：視界　G／F2：無敵モード（移動中も切替可）<br>Esc：一時停止／戻る<br><br>スマホ：左スティックで移動、画面ドラッグで視点、右下のボタンでアクション</p>';
    this.overlay.querySelector('.menu')?.append(help); this.keyboardMenu.focusFirst();
  }
  showPause() {
    this.overlay.innerHTML = `<section class="menu"><button class="primary" id="resume">再開</button><button class="secondary" id="restart">最初から</button><button class="secondary" id="title">タイトルへ</button><small class="menu-key-hint">↑↓ 選択　Enter 決定　Esc 戻る</small></section>`;
    this.overlay.hidden = false;
    this.overlay.querySelector('#resume')?.addEventListener('click', () => this.onStart());
    this.overlay.querySelector('#restart')?.addEventListener('click', () => this.onRetry());
    this.overlay.querySelector('#title')?.addEventListener('click', () => this.onTitle());
    this.keyboardMenu.focusFirst();
  }
  showCaught() {
    this.overlay.innerHTML = `<section class="menu"><p>見つかりました</p><button class="primary" id="retry">リトライ</button></section>`;
    this.overlay.hidden = false;
    this.overlay.querySelector('#retry')?.addEventListener('click', () => this.onRetry());
    this.keyboardMenu.focusFirst();
  }
  showInspection(name: string, text: string) {
    this.overlay.innerHTML = `<section class="menu inspection"><h2></h2><p></p><button class="primary" id="close-inspection">閉じる</button></section>`;
    this.overlay.querySelector('h2')!.textContent = name;
    this.overlay.querySelector('p')!.textContent = text;
    this.overlay.hidden = false;
    this.overlay.querySelector('#close-inspection')?.addEventListener('click', () => this.onCloseInspection());
    this.keyboardMenu.focusFirst();
  }
  update(player: PlayerController, stealth: StealthSystem, npcs: NpcController[], fps: number, cameraDistance: number, cursorLocked: boolean, action: string, visionVisible: boolean, actionKey = 'E', receivedKeys?:{g:number;f2:number}) {
    this.visionButton.setAttribute('aria-pressed', String(visionVisible));
    this.visionButton.setAttribute('aria-label', visionVisible ? '人間の視界範囲を非表示' : '人間の視界範囲を表示');
    this.visionLegend.hidden = !visionVisible;
    const currentRoom = [...this.stage.rooms].reverse().find(r => r.id !== 'hall' && r.bounds.containsPoint(player.position)) ?? this.stage.rooms.find(r => r.id === 'hall');
    this.room.textContent = currentRoom?.name ?? '';
    this.map.draw(player, npcs, currentRoom?.id ?? '');
    this.action.hidden = !action;
    this.action.textContent = action ? `${this.overlay.closest<HTMLElement>('#app')!.dataset.input === 'touch' ? '' : actionKey + '　'}${action}` : '';
    this.hiding.hidden = !stealth.hidingName || stealth.visible || stealth.suspicion >= .015;
    this.crouchKey.classList.toggle('active', player.crouched);
    this.warningLabel.textContent = stealth.visible ? '見つかりそう！' : stealth.suspicion >= .015 ? '警戒中' : '発見メーター';
    if (stealth.detectionPaused) this.warningLabel.textContent = stealth.visible ? '無敵モード・視認中' : '無敵モード ON';
    this.detectionPaused = stealth.detectionPaused;
    this.testButton.setAttribute('aria-pressed', String(stealth.detectionPaused));
    this.testButton.textContent = stealth.detectionPaused ? 'G 無敵モード ON' : 'G 無敵モード OFF';
    this.warningValue.textContent = `${Math.round(stealth.suspicion * 100)}%`;
    this.warning.classList.toggle('danger', stealth.visible);
    this.warning.querySelector('[role="progressbar"]')?.setAttribute('aria-valuenow', String(Math.round(stealth.suspicion * 100)));
    this.fill.style.width = `${stealth.suspicion * 100}%`;
    this.fill.style.background = stealth.suspicion > .6 ? '#ce7963' : '#d1ba80';
    this.cursorButton.setAttribute('aria-label', cursorLocked ? 'カーソルを表示' : '視点操作に戻る');
    this.cursorButton.setAttribute('aria-pressed', String(!cursorLocked));
    this.debug.hidden = !stealth.debug.visible;
    if (stealth.debug.visible) this.debug.textContent = `${fps.toFixed(0)} fps\n位置 ${player.position.toArray().map(n => n.toFixed(3)).join(', ')} m\n高さ ${player.height.toFixed(3)} m · ${player.crouched ? 'しゃがみ' : '立ち'} · ${player.grounded ? '接地' : '空中'}\nカメラ ${cameraDistance.toFixed(3)} m\n${npcs.map(n => `${n.definition.name}：${n.label}`).join('\n')}${receivedKeys ? `\nキー受信 G: ${receivedKeys.g} / F2: ${receivedKeys.f2}` : ''}`;
  }
}
