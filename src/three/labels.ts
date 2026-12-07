import { CanvasTexture, SRGBColorSpace } from 'three';
export const FONT = '"Noto Sans Thai", "Leelawadee UI", Tahoma, sans-serif';
export function makeTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!; draw(ctx);
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
export function textTexture(text: string, color = '#fff', bg = 'rgba(11,18,48,0.85)', size = 64) {
  const w = Math.max(256, text.length * size * 0.62 + 60);
  return makeTexture(w, size * 1.6, c => {
    c.fillStyle = bg; const r = size * 0.5; c.beginPath(); c.roundRect(0, 0, w, size * 1.6, r); c.fill();
    c.font = `800 ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, size * 0.85);
  });
}
