/** v0.20: speech bubble over a player's head, shown for CHAT_BUBBLE_MS after they send a chat message. */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Sprite } from 'three';
import { CHAT_BUBBLE_MS } from '../game/economy';
import { FONT, makeTexture } from './labels';

/** Split text into at most 2 lines of ~22 characters (Thai has no spaces, so fall back to hard breaks). */
export function wrapChat(text: string, per = 22): string[] {
  const ch = [...text]; if (ch.length <= per) return [text];
  let cut = per; const sp = ch.slice(0, per + 1).lastIndexOf(' '); if (sp > per * 0.5) cut = sp;
  return [ch.slice(0, cut).join('').trim(), ch.slice(cut).join('').trim()];
}
function bubbleTexture(text: string, accent: string) {
  const lines = wrapChat(text); const size = 40, pad = 22, lh = size * 1.3;
  const probe = document.createElement('canvas').getContext('2d')!; probe.font = `700 ${size}px ${FONT}`;
  const w = Math.max(160, Math.ceil(Math.max(...lines.map(l => probe.measureText(l).width))) + pad * 2);
  const h = Math.ceil(lines.length * lh + pad * 1.4), tail = 22;
  return { tex: makeTexture(w, h + tail, c => {
    c.fillStyle = '#ffffff'; c.strokeStyle = accent; c.lineWidth = 6;
    c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, 26); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(w / 2 - 16, h - 5); c.lineTo(w / 2, h + tail - 3); c.lineTo(w / 2 + 16, h - 5); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(w / 2 - 16, h - 3); c.lineTo(w / 2, h + tail - 3); c.lineTo(w / 2 + 16, h - 3); c.stroke();
    c.font = `700 ${size}px ${FONT}`; c.fillStyle = '#0f172a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach((l, i) => c.fillText(l, w / 2, pad * 0.7 + lh * (i + 0.5)));
  }), aspect: w / (h + tail) };
}

export function ChatBubble({ text, at, y, accent = '#22d3ee', now = () => Date.now() }: { text: string; at: string; y: number; accent?: string; now?: () => number }) {
  const ref = useRef<Sprite>(null);
  const { tex, aspect } = useMemo(() => bubbleTexture(text, accent), [text, accent]);
  useEffect(() => () => tex.dispose(), [tex]);
  const born = Date.parse(at); const H = 0.5;
  useFrame(() => {
    if (!ref.current) return; const t = now() - born;
    const pop = Math.min(1, t / 180); const fade = t > CHAT_BUBBLE_MS - 600 ? Math.max(0, (CHAT_BUBBLE_MS - t) / 600) : 1;
    ref.current.visible = t < CHAT_BUBBLE_MS; ref.current.scale.set(H * aspect * pop, H * pop, 1);
    (ref.current.material as any).opacity = fade;
  });
  return <sprite ref={ref} position={[0, y, 0]} renderOrder={10}><spriteMaterial map={tex} transparent depthWrite={false} depthTest={false} toneMapped={false} /></sprite>;
}
