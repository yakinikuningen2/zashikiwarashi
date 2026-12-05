import type { GraphicsQuality } from '../rendering/GraphicsQuality';
import './title.css';
export interface TitleOptions {
  quality: GraphicsQuality; detectionPaused: boolean;
  onAthletic?: () => void; onStart: () => void; onQuality: (quality: GraphicsQuality) => void; onDetection: (paused: boolean) => void;
}
export class TitleScreen {
  readonly element: HTMLElement;
  constructor(options: TitleOptions) {
    this.element = document.createElement('section'); this.element.className = 'title-screen'; this.element.setAttribute('aria-label', 'スタート画面');
    this.element.innerHTML = `<div class="title-main">
      <header class="title-brand"><p>座敷童子</p><h1>座敷の<span>こびと</span></h1></header>
      <nav class="title-menu" aria-label="タイトルメニュー">
        <button type="button" class="title-choice is-primary" id="start">通常モード</button>
        <button type="button" class="title-choice" id="athletic">アスレチックモード</button>
        <button type="button" class="title-choice" id="title-help" aria-controls="title-help-page">操作方法</button>
        <button type="button" class="title-choice" id="title-settings" aria-controls="title-settings-page">設定</button>
      </nav>
    </div>
    <section class="title-subpage" id="title-help-page" aria-labelledby="title-help-heading" hidden>
      <header class="title-sheet-head"><button type="button" data-title-back>← 戻る</button><h2 id="title-help-heading">操作方法</h2></header>
      <div class="title-sheet-body"><dl class="keyboard-help"><dt>WASD</dt><dd>移動</dd><dt>矢印キー</dt><dd>視点</dd><dt>Q</dt><dd>背後へ視点を戻す</dd><dt>マウス</dt><dd>任意で視点を操作</dd><dt>Space</dt><dd>ジャンプ</dd><dt>Shift</dt><dd>押している間、走る</dd><dt>C</dt><dd>押すたびに、しゃがむ／立つ</dd><dt>E</dt><dd>調べる／小物を押す／窓を開ける</dd><dt>R / 右クリック</dt><dd>よじ登る（ジャンプ中も可）</dd><dt>F</dt><dd>小物を拾う・置く（1個まで）</dd><dt>T</dt><dd>お手伝い一覧</dd><dt>Tab</dt><dd>カーソルの表示・非表示</dd><dt>Esc</dt><dd>一時停止</dd><dt>V</dt><dd>人間の視界範囲を表示・非表示</dd><dt>G / F2</dt><dd>無敵モード：見つかってもリトライしない（移動中も可）</dd></dl><dl class="touch-help"><dt>左スティック</dt><dd>移動（傾ける量で速さを調整）</dd><dt>画面ドラッグ</dt><dd>視点を回す</dd><dt>ジャンプ</dt><dd>タップしてジャンプ</dd><dt>走る</dt><dd>押している間、走る</dd><dt>しゃがむ</dt><dd>タップでしゃがむ／立つ</dd><dt>調べる</dt><dd>近くを調べる・小物の操作</dd><dt>登る</dt><dd>よじ登る（空中も可）</dd><dt>右上のボタン</dt><dd>一時停止・お手伝い一覧・表示設定</dd></dl></div>
    </section>
    <section class="title-subpage" id="title-settings-page" aria-labelledby="title-settings-heading" hidden>
      <header class="title-sheet-head"><button type="button" data-title-back>← 戻る</button><h2 id="title-settings-heading">設定</h2></header>
      <div class="title-sheet-body title-settings-body">
        <label class="title-setting"><span>描画品質</span><select id="graphics-quality" aria-label="描画品質"><option value="high">高画質</option><option value="standard">標準</option><option value="low">軽量</option></select></label>
        <p class="quality-description">すべての品質で輪郭を滑らかに表示します。動作が重い場合は「標準」または「軽量」を選んでください。</p>
        <label class="title-setting title-test"><span>無敵モード<small>人間に見つかってもリトライしない</small></span><input id="start-test" type="checkbox"></label>
      </div>
    </section>`;
    const find = <E extends HTMLElement>(selector: string) => this.element.querySelector<E>(selector)!;
    const main = find<HTMLElement>('.title-main'); let previous = find<HTMLButtonElement>('#start');
    const show = (page: string | null) => {
      main.hidden = page !== null;
      this.element.querySelectorAll<HTMLElement>('.title-subpage').forEach(section => section.hidden = section.id !== page);
      if (page) find<HTMLElement>('#' + page + ' [data-title-back]').focus({ preventScroll: true }); else previous.focus({ preventScroll: true });
    };
    for (const id of ['help', 'settings']) find<HTMLButtonElement>('#title-' + id).addEventListener('click', event => { previous = event.currentTarget as HTMLButtonElement; show('title-' + id + '-page'); });
    this.element.querySelectorAll<HTMLElement>('[data-title-back]').forEach(button => button.addEventListener('click', () => show(null)));
    find<HTMLButtonElement>('#start').addEventListener('click', options.onStart);
    find<HTMLButtonElement>('#athletic').addEventListener('click',()=>options.onAthletic?.());
    const select = find<HTMLSelectElement>('#graphics-quality'); select.value = options.quality;
    select.addEventListener('change', () => options.onQuality(select.value as GraphicsQuality));
    const checkbox = find<HTMLInputElement>('#start-test'); checkbox.checked = options.detectionPaused;
    checkbox.addEventListener('change', () => options.onDetection(checkbox.checked));
    this.element.addEventListener('keydown', event => {
      if (event.code === 'Escape' && main.hidden) { event.preventDefault(); event.stopPropagation(); show(null); }
      if (main.hidden || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const buttons = [...this.element.querySelectorAll<HTMLButtonElement>('.title-choice')], current = buttons.indexOf(document.activeElement as HTMLButtonElement);
      buttons[(current + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
    });
  }
}
