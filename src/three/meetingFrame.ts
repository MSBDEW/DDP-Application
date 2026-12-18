/** Screen area (CSS px) that the meeting overlays leave free for the main board. */
export type FreeRect = { x: number; y: number; w: number; h: number };
/** v0.26.4: top bar on top, emoji bar at the bottom; a side panel (wide screens) or a bottom sheet (phones). */
export function meetingFreeRect(W: number, H: number, el: { top?: DOMRect | null; panel?: DOMRect | null; bar?: DOMRect | null }): FreeRect {
  const pad = 8; let top = el.top ? el.top.bottom + pad : 0; let left = 0; let right = W; let bottom = el.bar ? el.bar.top - pad : H;
  const p = el.panel;
  if (p && p.width > 0) {
    // side panel (wide screens) frees the area to its left; a bottom sheet (phones) frees the area above it
    if (p.left > W * 0.4) right = p.left - pad; else bottom = Math.min(bottom, p.top - pad);
  }
  if (bottom - top < H * 0.25) { top = 0; bottom = H; } // never squeeze the board into a sliver
  return { x: left, y: top, w: Math.max(1, right - left), h: Math.max(1, bottom - top) };
}
/** Camera distance that fits the board into the free area, and the view offset that centres it there. */
export function meetingFrame(W: number, H: number, fovDeg: number, free: FreeRect, board: { w: number; h: number }) {
  const t = Math.tan((fovDeg * Math.PI) / 360);
  // world units visible at distance d: vertically 2·d·t over H px, so the board's px height = board.h·H/(2·d·t)
  const fill = 0.94;
  const dH = (board.h * H) / (2 * t * free.h * fill);
  const dW = (board.w * H) / (2 * t * free.w * fill); // same px-per-unit horizontally (square pixels)
  const d = Math.max(dH, dW);
  return { d, offX: W / 2 - (free.x + free.w / 2), offY: H / 2 - (free.y + free.h / 2) };
}
