import { afterEach, describe, expect, test, vi } from 'vitest';
import { CursorController } from '../src/core/CursorController';
import { Input } from '../src/core/Input';

function environment() {
  const doc = Object.assign(new EventTarget(), {
    pointerLockElement: null as HTMLCanvasElement | null,
    body: { dataset: {} as Record<string, string> },
    exitPointerLock: () => { doc.pointerLockElement = null; doc.dispatchEvent(new Event('pointerlockchange')); },
  });
  const canvas = Object.assign(new EventTarget(), {
    requestPointerLock: vi.fn(async () => { doc.pointerLockElement = canvas as unknown as HTMLCanvasElement; doc.dispatchEvent(new Event('pointerlockchange')); }),
  });
  vi.stubGlobal('document', doc);
  return { doc, canvas, cursor: new CursorController(canvas as unknown as HTMLCanvasElement) };
}
afterEach(() => vi.unstubAllGlobals());
describe('カーソルと入力', () => {
  test('捕捉後にTab相当の切り替えでカーソルを戻しても、一時停止を要求しない', async () => {
    const { doc, cursor } = environment(); const pause = vi.fn(); cursor.onEscape = pause;
    expect(doc.body.dataset.cursor).toBe('free'); await cursor.capture(); expect(cursor.locked).toBe(true);
    cursor.toggle(); expect(cursor.locked).toBe(false); expect(doc.body.dataset.cursor).toBe('free'); expect(pause).not.toHaveBeenCalled();
    cursor.toggle(); expect(cursor.locked).toBe(true); expect(doc.body.dataset.cursor).toBe('locked');
  });
  test('ブラウザのEscで捕捉が解除された場合は一時停止を要求する', async () => {
    const { doc, cursor } = environment(); const pause = vi.fn(); cursor.onEscape = pause;
    await cursor.capture(); doc.exitPointerLock(); expect(pause).toHaveBeenCalledOnce();
  });
  test('ブラウザが捕捉を拒否しても例外にならずカーソルを使える', async () => {
    const { doc, cursor, canvas } = environment(); canvas.requestPointerLock.mockRejectedValueOnce(new Error('unavailable'));
    await expect(cursor.capture()).resolves.toBeUndefined(); expect(cursor.locked).toBe(false); expect(doc.body.dataset.cursor).toBe('free');
  });
  test('Cの長押し状態とキーを離した状態を追跡し、Wと同時に入力できる', () => {
    const { canvas } = environment(); const windowEvents = new EventTarget(); vi.stubGlobal('window', windowEvents);
    const input = new Input(canvas as unknown as HTMLCanvasElement);
    const send = (type: string, code: string, repeat = false) => { const event = Object.assign(new Event(type, { cancelable: true }), { code, repeat }); windowEvents.dispatchEvent(event); return event; };
    expect(send('keydown', 'KeyC').defaultPrevented).toBe(true); expect(input.take('KeyC')).toBe(true);
    send('keydown', 'KeyW'); expect(input.down('KeyC')).toBe(true); expect(input.down('KeyW')).toBe(true);
    send('keydown', 'KeyC', true); expect(input.take('KeyC')).toBe(false);
    send('keyup', 'KeyC'); send('keydown', 'KeyW'); expect(input.down('KeyW')).toBe(true); expect(input.down('KeyC', 'ControlLeft')).toBe(false);
    send('keydown', 'KeyC'); expect(input.take('KeyC')).toBe(true);
  });
});

describe('タッチとキーボードの共通入力', () => {
  test('スティックの傾きを保ち、斜めと複合入力で速くなりすぎない', () => {
    const { canvas } = environment(); const events = new EventTarget(); vi.stubGlobal('window', events);
    const input = new Input(canvas as unknown as HTMLCanvasElement);
    input.setMovement(.25, -.5); expect(input.movement()).toEqual({ x: .25, z: -.5 });
    input.setMovement(1, 1); expect(Math.hypot(...Object.values(input.movement()))).toBeCloseTo(1);
    events.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyW', repeat: false }));
    input.setMovement(1, -1); expect(Math.hypot(...Object.values(input.movement()))).toBeCloseTo(1);
  });
  test('タッチの走る解除でキーボードのShiftを解除せず、アクションは一度だけ消費する', () => {
    const { canvas } = environment(); const events = new EventTarget(); vi.stubGlobal('window', events);
    const input = new Input(canvas as unknown as HTMLCanvasElement);
    events.dispatchEvent(Object.assign(new Event('keydown'), { code: 'ShiftLeft', repeat: false }));
    input.hold('ShiftLeft', true); input.hold('ShiftLeft', false); expect(input.down('ShiftLeft')).toBe(true);
    input.press('Space'); expect(input.take('Space')).toBe(true); expect(input.take('Space')).toBe(false);
    input.look(12, -9); expect(input.mouse()).toEqual({ x: 12, y: -9 }); expect(input.mouse()).toEqual({ x: 0, y: 0 });
  });
  test('タッチ中断とフォーカス喪失で移動・走行・未消費アクションを解除する', () => {
    const { canvas } = environment(); const events = new EventTarget(); vi.stubGlobal('window', events);
    const input = new Input(canvas as unknown as HTMLCanvasElement); const reset = vi.fn(); input.onReset(reset);
    for (const type of ['pointercancel', 'blur']) {
      input.setMovement(1, 0); input.hold('ShiftLeft', true); input.press('KeyE'); input.look(20, 20);
      events.dispatchEvent(new Event(type));
      expect(input.movement()).toEqual({ x: 0, z: 0 }); expect(input.down('ShiftLeft')).toBe(false);
      expect(input.take('KeyE')).toBe(false); expect(input.mouse()).toEqual({ x: 0, y: 0 });
    }
    expect(reset).toHaveBeenCalledTimes(2);
  });
});

test('調べる画面の前後で押している方向は保持し、画面内で離したキーやフォーカス喪失は解除する', () => {
  const {canvas}=environment(),events=new EventTarget();vi.stubGlobal('window',events);
  const input=new Input(canvas as unknown as HTMLCanvasElement);
  const send=(type:string,code:string)=>events.dispatchEvent(Object.assign(new Event(type),{code,repeat:false}));
  send('keydown','KeyW');send('keydown','KeyE');input.reset(true);
  expect(input.movement().z).toBe(-1);expect(input.take('KeyE')).toBe(false);
  input.reset(true);expect(input.movement().z).toBe(-1);
  send('keyup','KeyW');input.reset(true);expect(input.movement().z).toBe(0);
  send('keydown','KeyD');events.dispatchEvent(new Event('blur'));input.reset(true);expect(input.movement().x).toBe(0);
});

test('非表示カーソルの通常マウス移動を受け付け、表示中は止めて切替時に古い移動を捨てる', () => {
  const {canvas}=environment(),events=new EventTarget();vi.stubGlobal('window',events);
  const input=new Input(canvas as unknown as HTMLCanvasElement);
  const move=(x:number,y:number)=>events.dispatchEvent(Object.assign(new Event('mousemove'),{movementX:x,movementY:y}));
  move(30,12);expect(input.mouse()).toEqual({x:0,y:0});
  input.setMouseLook(true);move(30,-12);expect(input.mouse()).toEqual({x:30,y:-12});
  move(20,10);input.setMouseLook(false);expect(input.mouse()).toEqual({x:0,y:0});
  move(99,99);expect(input.mouse()).toEqual({x:0,y:0});
  input.setMouseLook(true);move(-15,8);expect(input.mouse()).toEqual({x:-15,y:8});
});
