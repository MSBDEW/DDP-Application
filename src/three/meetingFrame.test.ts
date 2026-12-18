import { describe, expect, it } from 'vitest';
import { meetingFrame, meetingFreeRect } from './meetingFrame';

const r = (left: number, top: number, w: number, h: number) => ({ left, top, width: w, height: h, right: left + w, bottom: top + h }) as DOMRect;
const BOARD = { w: 9.4, h: 10.4 };

describe('meeting view keeps the main board clear of the overlays (Dew 18 Dec)', () => {
  it('PC: side panel on the right frees the area to its left, below the top bar and above the emoji bar', () => {
    const f = meetingFreeRect(1440, 900, { top: r(10, 120, 1420, 36), panel: r(1010, 150, 420, 660), bar: r(0, 836, 1440, 56) });
    expect(f).toEqual({ x: 0, y: 164, w: 1002, h: 664 });
  });
  it('phone: bottom sheet frees the area above it', () => {
    const f = meetingFreeRect(390, 844, { top: r(10, 120, 370, 40), panel: r(10, 500, 370, 270), bar: r(0, 780, 390, 56) });
    expect(f).toEqual({ x: 0, y: 168, w: 390, h: 324 });
  });
  it('hidden panel gives the board the whole space between the bars', () => {
    const f = meetingFreeRect(390, 844, { top: r(10, 120, 370, 40), panel: null, bar: r(0, 780, 390, 56) });
    expect(f.h).toBe(772 - 168);
  });
  it('board fits inside the free area and is centred in it', () => {
    const W = 1440, H = 900, fov = 45; const free = { x: 0, y: 164, w: 1002, h: 664 };
    const { d, offX, offY } = meetingFrame(W, H, fov, free, BOARD);
    const pxPerUnit = H / (2 * d * Math.tan((fov * Math.PI) / 360));
    expect(BOARD.h * pxPerUnit).toBeLessThanOrEqual(free.h);
    expect(BOARD.w * pxPerUnit).toBeLessThanOrEqual(free.w);
    // board centre lands on the free-area centre
    expect(W / 2 - offX).toBeCloseTo(free.x + free.w / 2);
    expect(H / 2 - offY).toBeCloseTo(free.y + free.h / 2);
  });
});
