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
