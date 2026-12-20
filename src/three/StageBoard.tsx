import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { DEPARTMENTS, deptById, DeptId, PROFIT_TARGET } from '../game/catalog';
import { GameState, newsItems, teamLevel, unreadNews } from '../game/economy';
import { allDeptSummary, rangeOf } from '../game/summary';
import { DAY_TH, Stamp, weekBoard, weekDays, weekMonday, weekWorkCases } from '../game/scoreboard';
import { bkkDateKey } from '../game/time';
import { FONT, makeTexture, textTexture } from './labels';

const thDate = (k: string) => `${Number(k.slice(8))} ${['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][Number(k.slice(5, 7)) - 1]}`;

/** Rubber-stamp style logo like the real wall board: green GOOD 👍 / red BAD 👎. */
export function drawStamp(c: CanvasRenderingContext2D, st: Stamp, x: number, y: number, r: number) {
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (st === 'good' || st === 'bad') {
    const col = st === 'good' ? '#22c55e' : '#ef4444';
    c.fillStyle = st === 'good' ? 'rgba(34,197,94,0.16)' : 'rgba(239,68,68,0.16)'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = col; c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r * 0.92, 0, Math.PI * 2); c.stroke();
    c.lineWidth = r * 0.05; c.beginPath(); c.arc(x, y, r * 0.72, 0, Math.PI * 2); c.stroke();
    c.font = `${r * 0.62}px ${FONT}`; c.fillText(st === 'good' ? '👍' : '👎', x, y - r * 0.2);
    c.fillStyle = col; c.font = `900 ${r * 0.36}px ${FONT}`; c.fillText(st === 'good' ? 'GOOD' : 'BAD', x, y + r * 0.42);
  } else if (st === 'pending') {
    c.strokeStyle = '#94a3b8'; c.setLineDash([r * 0.2, r * 0.15]); c.lineWidth = r * 0.08; c.beginPath(); c.arc(x, y, r * 0.85, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#cbd5e1'; c.font = `700 ${r * 0.34}px ${FONT}`; c.fillText('วันนี้', x, y);
  } else if (st === 'future') {
    c.strokeStyle = 'rgba(148,163,184,0.35)'; c.setLineDash([r * 0.1, r * 0.2]); c.lineWidth = r * 0.05; c.beginPath(); c.arc(x, y, r * 0.8, 0, Math.PI * 2); c.stroke();
  } else { c.fillStyle = '#475569'; c.font = `700 ${r * 0.5}px ${FONT}`; c.fillText('–', x, y); }
  c.restore();
}

export type ScreenView = 'overview' | DeptId;
export const screenViewOf = (s: GameState): ScreenView => {
  const v = s.meeting.screenView; if (v) return v as ScreenView;
  return s.meeting.current >= 0 ? s.meeting.order[s.meeting.current] : 'overview';
};

/** The stage screen: weekly Good/Bad scoreboard — overview per department or one department's people. */
const TOT_W = 180; // width of the weekly total column
type Row = { label: string; color: string; days: Stamp[]; extra: number; work?: number[]; dept: DeptId };
/** Rows and geometry of the scoreboard, shared by the drawing and by tap hit-testing so both always agree. */
function scoreboardLayout(s: GameState, now: Date, opts: { week?: string; view?: ScreenView }, W: number, H: number) {
  const today = bkkDateKey(now); const monday = opts.week || s.meeting.screenWeek || weekMonday(now); const days = weekDays(monday);
  const view = opts.view ?? screenViewOf(s); const board = weekBoard(s, monday, today);
  const dv = board.find(b => b.dept.id === view);
  const rowsData: Row[] = view === 'overview'
    ? board.map(b => ({ label: b.dept.nameTh, color: b.dept.color, days: b.days.map(d => d.stamp), extra: weekWorkCases(b.days), work: b.days.map(d => d.workCases), dept: b.dept.id }))
    : [...(dv?.people ?? []).map(p => ({ label: p.user.gameName, color: deptById(view as DeptId).color, days: p.days, extra: -1, dept: view as DeptId })),
       ...(dv ? [{ label: '📌 เคสงาน', color: '#f87171', days: dv.days.map(d => (d.stamp === 'future' ? 'future' : d.workCases ? 'bad' : d.stamp === 'none' ? 'none' : 'good') as Stamp), extra: dv.days.reduce((a, d) => a + d.workCases, 0), work: dv.days.map(d => d.workCases), dept: view as DeptId }] : [])];
  const top = 140, colX = 380, colW = (W - colX - TOT_W - 20) / days.length; const totX = W - 20 - TOT_W / 2; const n = Math.max(1, rowsData.length); const rowH = Math.min(140, (H - top - 20) / (n + 0.6));
  return { today, days, view, rowsData, top, colX, colW, totX, n, rowH };
}
/** v0.31 (Dew): which department and days a tap at (x, y) on the scoreboard picture points at — a day stamp gives that day,
 *  the total column gives the whole week. Null outside the rows. */
export function scoreboardHit(s: GameState, now: Date, opts: { week?: string; view?: ScreenView }, x: number, y: number, W = 1280, H = 720): { deptId: DeptId; days: string[] } | null {
  const L = scoreboardLayout(s, now, opts, W, H);
  const ri = Math.floor((y - L.top - L.rowH * 0.6) / L.rowH); const r = L.rowsData[ri]; if (!r || ri < 0) return null;
  if (x >= W - 20 - TOT_W && x <= W - 20) return { deptId: r.dept, days: L.days.filter(d => d <= L.today) };
  const ci = Math.floor((x - L.colX) / L.colW); if (ci < 0 || ci >= L.days.length) return x >= 20 && x < L.colX ? { deptId: r.dept, days: L.days.filter(d => d <= L.today) } : null;
  return { deptId: r.dept, days: [L.days[ci]] };
}
export function drawScoreboard(c: CanvasRenderingContext2D, s: GameState, now: Date, opts: { week?: string; view?: ScreenView } = {}, W = 1280, H = 720) {
  const { days, view, rowsData, top, colX, colW, totX, n, rowH } = scoreboardLayout(s, now, opts, W, H);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1230'); g.addColorStop(1, '#020617'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.textBaseline = 'middle';
  c.fillStyle = '#22d3ee'; c.font = `800 46px ${FONT}`; c.fillText('📋 DDP Scoreboard', 36, 50);
  c.fillStyle = '#e2e8f0'; c.font = `600 34px ${FONT}`; c.textAlign = 'right';
  c.fillText(`สัปดาห์ ${thDate(days[0])} – ${thDate(days[days.length - 1])}`, W - 36, 50); c.textAlign = 'left';
  const title = view === 'overview' ? 'ภาพรวมทุกแผนก (ไม่พลาด LM + ไม่มีเคส = GOOD · แตะวงเพื่อดูเคส)' : `${deptById(view as DeptId).nameTh} · รายคน (ทำ LM รายวันครบ = GOOD · แตะเพื่อดูเคส)`;
  c.fillStyle = view === 'overview' ? '#fde68a' : deptById(view as DeptId).color; c.font = `700 32px ${FONT}`; c.fillText(title, 36, 108);
  // one name size for every row, small enough that the longest name never reaches the first stamp
  const nameMaxW = colX - Math.min(rowH * 0.44, colW * 0.4) - 74; let nameFs = Math.min(40, rowH * 0.36);
  const widest = () => { c.font = `800 ${nameFs}px ${FONT}`; return Math.max(0, ...rowsData.map((r: any) => c.measureText(r.label).width)); };
  while (widest() > nameMaxW && nameFs > 14) nameFs -= 1;
  c.fillStyle = '#94a3b8'; c.font = `700 28px ${FONT}`; c.textAlign = 'center';
  days.forEach((d, i) => c.fillText(`${DAY_TH[i]} ${Number(d.slice(8))}`, colX + colW * (i + 0.5), top + rowH * 0.3));
  c.fillText(view === 'overview' ? 'เคสงาน' : 'GOOD', totX, top + rowH * 0.3); c.textAlign = 'left';
  // v0.26.1: the total sits in its own column, divided from the 6 day columns
  c.strokeStyle = 'rgba(148,163,184,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W - 20 - TOT_W, top); c.lineTo(W - 20 - TOT_W, top + rowH * (n + 0.6)); c.stroke();
  rowsData.forEach((r, ri) => {
    const y = top + rowH * (ri + 1.1);
    if (ri % 2 === 0) { c.fillStyle = 'rgba(255,255,255,0.04)'; c.fillRect(20, y - rowH / 2, W - 40, rowH); }
    c.fillStyle = r.color; c.fillRect(28, y - rowH * 0.32, 8, rowH * 0.64);
    c.font = `800 ${nameFs}px ${FONT}`; c.fillText(r.label, 50, y);
    r.days.forEach((st, i) => {
      const cx = colX + colW * (i + 0.5), rr = Math.min(rowH * 0.44, colW * 0.4); drawStamp(c, st, cx, y, rr);
      const w = r.work?.[i] ?? 0;
      if (w) { c.fillStyle = '#dc2626'; c.beginPath(); c.arc(cx + rr * 0.85, y - rr * 0.7, rr * 0.38, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `900 ${rr * 0.42}px ${FONT}`; c.fillText(String(w), cx + rr * 0.85, y - rr * 0.68); c.textAlign = 'left'; }
    });
    c.textAlign = 'center'; c.font = `800 ${Math.min(42, rowH * 0.38)}px ${FONT}`;
    if (r.extra >= 0 || r.work) { c.fillStyle = r.extra ? '#f87171' : '#4ade80'; c.fillText(String(r.extra), totX, y); }
    else { const gd = r.days.filter(x => x === 'good').length; c.fillStyle = '#4ade80'; c.fillText(`${gd}/${days.length}`, totX, y); }
    c.textAlign = 'left';
  });
  if (!rowsData.length) { c.fillStyle = '#94a3b8'; c.font = `600 34px ${FONT}`; c.fillText('ยังไม่มีสมาชิกในแผนกนี้', colX, top + 120); }
}

/** Sign above the screen: whole-activity summary since 1 Dec 2026 — attendance %, LM %, GOOD/BAD days, WIG progress per department. */
export function drawSeasonSign(c: CanvasRenderingContext2D, s: GameState, now: Date, W = 1600, H = 400) {
  const sum = allDeptSummary(s, rangeOf('season', now), now);
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#7c2d12'); g.addColorStop(0.5, '#b45309'); g.addColorStop(1, '#7c2d12');
  c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = '#fde68a'; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
  c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#fff';
  const profit = s.profitActual == null ? '—' : (s.profitActual / 1e6).toFixed(1);
  c.font = `900 46px ${FONT}`; c.fillText(`🏆 สรุปตลอดกิจกรรม DDP FY2027 · กำไร ${profit}/${PROFIT_TARGET / 1e6}M · แตะเพื่อดูรายเดือน`, W / 2, 50);
  const w = (W - 60) / 4;
  const bar = (x: number, y: number, bw: number, pct: number, col: string) => { c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(x, y - 9, bw, 18); c.fillStyle = col; c.fillRect(x, y - 9, (bw * Math.max(0, Math.min(100, pct))) / 100, 18); };
  sum.forEach((d, i) => {
    const x = 30 + w * i, cx = x + w / 2, L = x + 24, bw = w - 200;
    c.fillStyle = 'rgba(11,18,48,0.78)'; c.fillRect(x + 8, 90, w - 16, 296); c.fillStyle = d.dept.color; c.fillRect(x + 8, 90, w - 16, 8);
    c.textAlign = 'center'; c.fillStyle = '#fff'; const t = `${d.dept.nameTh} · Lv${teamLevel(s, d.dept.id, now).level}`; let fs = 36; c.font = `800 ${fs}px ${FONT}`; while (c.measureText(t).width > w - 40 && fs > 20) { fs -= 2; c.font = `800 ${fs}px ${FONT}`; } c.fillText(t, cx, 128);
    const rows: [string, number, string, string][] = [['👥 ประชุม', d.attPct, `${d.attPct}%`, '#38bdf8'], ['✅ ทำ LM', d.lmPct, `${d.lmPct}%`, '#4ade80'], ['🎯 WIG', d.wig?.pct ?? 0, d.wig ? `${d.wig.pct}%` : '—', '#fbbf24']];
    rows.forEach(([lab, pct, txt, col], r) => { const y = 180 + r * 52; c.textAlign = 'left'; c.fillStyle = '#e2e8f0'; c.font = `700 28px ${FONT}`; c.fillText(lab, L, y);
      bar(L + 130, y, bw - 40, pct, col); c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = `800 30px ${FONT}`; c.fillText(txt, x + w - 22, y); });
    c.textAlign = 'center'; c.font = `800 36px ${FONT}`; c.fillStyle = '#4ade80'; c.fillText(`👍 ${d.good}`, cx - 80, 350); c.fillStyle = '#f87171'; c.fillText(`👎 ${d.bad}`, cx + 80, 350);
  });
}

export function SeasonSign({ s, now, position, width }: { s: GameState; now: Date; position: [number, number, number]; width: number }) {
  const day = bkkDateKey(now); const h = width * 0.25;
  const tex = useMemo(() => makeTexture(1600, 400, c => drawSeasonSign(c, s, now)), [s, day]);
  useEffect(() => () => tex.dispose(), [tex]);
  return <group position={position}>
    <mesh position={[0, 0, -0.08]}><boxGeometry args={[width + 0.2, h + 0.2, 0.12]} /><meshStandardMaterial color="#451a03" /></mesh>
    <mesh onClick={e => { e.stopPropagation(); if (e.delta < 8) window.dispatchEvent(new CustomEvent('ddp:open-board', { detail: { tab: 'summary' } })); }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
      <planeGeometry args={[width, h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
  </group>;
}

/** Sci-fi hologram news board: monthly awards, special mission, Manager notices. A ❗ ring orbits it until I read everything today. */
export function NewsBoard({ s, now, me, position, rotationY = 0 }: { s: GameState; now: Date; me: string; position: [number, number, number]; rotationY?: number }) {
  const items = newsItems(s, now); const unread = unreadNews(s, me, now).length;
  const minute = Math.floor(now.getTime() / 60000);
  const tex = useMemo(() => makeTexture(900, 680, c => {
    c.fillStyle = 'rgba(2,6,23,0.92)'; c.fillRect(0, 0, 900, 680);
    c.strokeStyle = 'rgba(34,211,238,0.12)'; c.lineWidth = 1; for (let y = 0; y < 680; y += 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(900, y); c.stroke(); }
    c.strokeStyle = '#22d3ee'; c.lineWidth = 6; c.strokeRect(10, 10, 880, 660);
    [[10, 10], [890, 10], [10, 670], [890, 670]].forEach(([x, y]) => { c.fillStyle = '#22d3ee'; c.fillRect(x - 14, y - 14, 28, 28); });
    c.textBaseline = 'middle'; c.fillStyle = '#67e8f9'; c.font = `600 24px ${FONT}`; c.fillText('HAVI://COMMAND-BOARD  ▮ LIVE', 40, 48);
    c.fillStyle = '#fff'; c.font = `900 58px ${FONT}`; c.fillText('📡 ศูนย์ประกาศ', 40, 110);
    c.fillStyle = unread ? '#fbbf24' : '#4ade80'; c.font = `800 30px ${FONT}`; c.textAlign = 'right';
    c.fillText(unread ? `❗ ยังไม่อ่าน ${unread}` : '✔ อ่านครบวันนี้', 860, 110); c.textAlign = 'left';
    const tag = { award: ['AWARD', '#fbbf24'], special: ['MISSION', '#a78bfa'], event: ['EVENT', '#a78bfa'], notice: ['NOTICE', '#22d3ee'], patch: ['UPDATE', '#22d3ee'] } as const;
    items.slice(0, 5).forEach((n, i) => {
      const y = 190 + i * 92; c.fillStyle = 'rgba(34,211,238,0.08)'; c.fillRect(32, y - 38, 836, 76);
      c.fillStyle = tag[n.kind][1]; c.fillRect(32, y - 38, 8, 76); c.font = `800 22px ${FONT}`; c.fillText(tag[n.kind][0], 56, y - 16);
      c.fillStyle = '#f8fafc'; c.font = `700 34px ${FONT}`; c.fillText(n.title.length > 30 ? n.title.slice(0, 29) + '…' : n.title, 56, y + 16);
    });
    if (!items.length) { c.fillStyle = '#94a3b8'; c.font = `600 34px ${FONT}`; c.fillText('ยังไม่มีประกาศ', 40, 300); }
    c.fillStyle = '#67e8f9'; c.font = `600 26px ${FONT}`; c.fillText('แตะเพื่อเปิดอ่าน ▶', 40, 640);
  }), [items.map(i => i.id).join(), unread, minute]);
  useEffect(() => () => tex.dispose(), [tex]);
  const ring = useRef<Group>(null); const holo = useRef<any>(null);
  const badge = useMemo(() => textTexture(`❗ ยังไม่อ่าน ${unread} ประกาศ`, '#1c1917', '#fbbf24', 64), [unread]) as any;
  useFrame(({ clock }) => { const t = clock.elapsedTime; if (ring.current) { ring.current.position.y = 4.2 + Math.sin(t * 3) * 0.15; const k = 1 + Math.max(0, Math.sin(t * 6)) * 0.12; ring.current.scale.set(k, k, k); } if (holo.current) holo.current.opacity = 0.82 + Math.sin(t * 3) * 0.08; });
  const open = (e: any) => { e.stopPropagation(); if (e.delta < 8) window.dispatchEvent(new Event('ddp:open-news')); };
  return <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.9, 1.1, 0.2, 6]} /><meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} /></mesh>
    <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.7, 0.85, 6]} /><meshBasicMaterial color="#22d3ee" toneMapped={false} /></mesh>
    <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.05, 0.05, 2]} /><meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} /></mesh>
    <mesh position={[0, 2.5, 0]} onClick={open} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
      <planeGeometry args={[2.9, 2.19]} /><meshBasicMaterial ref={holo} map={tex} transparent opacity={0.88} toneMapped={false} side={2} depthWrite={false} />
    </mesh>
    <mesh position={[0, 2.5, -0.02]}><planeGeometry args={[3.05, 2.34]} /><meshBasicMaterial color="#22d3ee" transparent opacity={0.18} side={2} depthWrite={false} /></mesh>
    {unread > 0 && <group ref={ring} position={[0, 4.2, 0]}>
      <sprite scale={[(badge.image.width / badge.image.height) * 0.75, 0.75, 1]}><spriteMaterial map={badge} transparent depthWrite={false} /></sprite>
    </group>}
    
  </group>;
}

/** Warehouse corner at the plaza: staff on shift during the Friday meeting stand here (counted as attending). */
export function ShiftDepot({ position, rotationY = 0, count, night, children }: { position: [number, number, number]; rotationY?: number; count: number; night: boolean; children?: React.ReactNode }) {
  const logo = useMemo(() => makeTexture(512, 160, c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 160); c.fillStyle = '#c8102e'; c.font = `900 110px Arial, ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('HAVI', 256, 84);
  }), []);
  const tag = useMemo(() => textTexture(`🏭 คลัง HAVI · เข้ากะ ${count} คน (นับว่าเข้าประชุม)`, '#fff', 'rgba(15,23,42,0.85)', 44), [count]);
  return <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 1.1, -0.6]}><boxGeometry args={[3.6, 2.2, 1.6]} /><meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.6} /></mesh>
    <mesh position={[0, 2.35, -0.6]} rotation={[0, 0, Math.PI / 2]} scale={[0.35, 3.7, 1]}><cylinderGeometry args={[1, 1, 1, 3, 1, false, Math.PI / 2]} /><meshStandardMaterial color="#475569" flatShading /></mesh>
    {[-1.05, 0.05].map(x => <mesh key={x} position={[x + 0.5, 0.75, 0.21]}><boxGeometry args={[0.9, 1.4, 0.04]} /><meshStandardMaterial color="#64748b" /></mesh>)}
    {[0, 1, 2, 3, 4, 5].map(i => <mesh key={i} position={[0, 0.25 + i * 0.22, 0.24]}><boxGeometry args={[1.9, 0.02, 0.01]} /><meshStandardMaterial color="#334155" /></mesh>)}
    <mesh position={[0, 1.85, 0.22]}><planeGeometry args={[1.3, 0.41]} /><meshBasicMaterial map={logo} toneMapped={false} /></mesh>
    <mesh position={[1.45, 1.5, 0.22]}><boxGeometry args={[0.18, 0.18, 0.05]} /><meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={night ? 3 : 0.3} /></mesh>
    {[[-1.5, 0.95], [-1.15, 0.95]].map(([x, z]) => <group key={x} position={[x, 0, z]}>{[0, 1].map(k => <mesh key={k} position={[0, 0.08 + k * 0.17, 0]}><boxGeometry args={[0.5, 0.1, 0.5]} /><meshStandardMaterial color="#b45309" /></mesh>)}</group>)}
    <sprite position={[0, 3.1, 0]} scale={[((tag.image as HTMLCanvasElement).width / (tag.image as HTMLCanvasElement).height) * 0.42, 0.42, 1]}><spriteMaterial map={tag} transparent depthWrite={false} /></sprite>
    {children}
  </group>;
}

/** "น้องพาเลททอง" — the monthly hidden character. Tap to find it. */
export function HiddenPallet({ position, onFind }: { position: [number, number, number]; onFind: () => void }) {
  const g = useRef<Group>(null);
  const tag = useMemo(() => textTexture('❓', '#1c1917', '#fde68a', 60), []);
  useFrame(({ clock }) => { if (g.current) { g.current.position.y = position[1] + 0.15 + Math.abs(Math.sin(clock.elapsedTime * 2.2)) * 0.35; g.current.rotation.y = Math.sin(clock.elapsedTime * 0.8) * 0.6; } });
  const gold = <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.25} emissive="#b45309" emissiveIntensity={0.45} />;
  return <group ref={g} position={position} onClick={e => { e.stopPropagation(); if (e.delta < 8) onFind(); }}
    onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
    {[0, 0.22].map(y => <mesh key={y} position={[0, y, 0]}><boxGeometry args={[0.8, 0.07, 0.8]} />{gold}</mesh>)}
    {[-0.3, 0, 0.3].map(x => <mesh key={x} position={[x, 0.11, 0]}><boxGeometry args={[0.14, 0.15, 0.8]} />{gold}</mesh>)}
    {[-0.15, 0.15].map(x => <group key={x} position={[x, 0.32, 0.36]}><mesh><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#fff" /></mesh><mesh position={[0, 0, 0.07]}><sphereGeometry args={[0.045, 8, 6]} /><meshStandardMaterial color="#111827" /></mesh></group>)}
    <mesh position={[0, 0.55, 0]}><sphereGeometry args={[0.7, 12, 8]} /><meshBasicMaterial visible={false} /></mesh>
    <sprite position={[0, 1.1, 0]} scale={[0.45, 0.45, 1]}><spriteMaterial map={tag} transparent depthWrite={false} /></sprite>
  </group>;
}
