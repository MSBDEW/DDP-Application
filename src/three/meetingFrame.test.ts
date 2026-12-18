import { describe, expect, it } from 'vitest';
import { meetingFrame, meetingFreeRect } from './meetingFrame';

const r = (left: number, top: number, w: number, h: number) => ({ left, top, width: w, height: h, right: left + w, bottom: top + h }) as DOMRect;
const BOARD = { w: 9.4, h: 10.4 };

describe('meeting view keeps the main board clear of the overlays (Dew 18 Dec)', () => {
  it('PC: profit card pushes the board down, the corner pill does not; side panel frees the left', () => {
    const f = meetingFreeRect(1440, 900, { tops: [r(12, 10, 180, 46), r(16, 64, 360, 52), r(1290, 64, 140, 34)], panel: r(1010, 150, 420, 660), bar: r(0, 836, 1440, 56) });
    expect(f).toEqual({ x: 0, y: 124, w: 1002, h: 704 });
  });
  it('phone: a corner pill in the middle column pushes the board down; bottom sheet frees the area above it', () => {
    const f = meetingFreeRect(390, 844, { tops: [r(12, 10, 180, 46), r(230, 60, 150, 34)], panel: r(10, 500, 370, 270), bar: r(0, 780, 390, 56) });
    expect(f).toEqual({ x: 0, y: 102, w: 390, h: 390 });
  });
  it('hidden panel gives the board the whole space between the bars', () => {
    const f = meetingFreeRect(390, 844, { tops: [r(12, 10, 180, 46)], panel: null, bar: r(0, 780, 390, 56) });
    expect(f).toEqual({ x: 0, y: 64, w: 390, h: 772 - 64 });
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
