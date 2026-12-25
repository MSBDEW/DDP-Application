import { sfx } from '../audio/sound';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MapControls, PerformanceMonitor, Preload } from '@react-three/drei';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, PointsMaterial, Sprite, Texture, Vector3 } from 'three';
import { DEPARTMENTS, deptById, DeptId, PROFIT_TARGET, SEASON_START, teamStage } from '../game/catalog';
import { PetMesh } from './Pets';
import { deptScore, disciplinedPlayers, FxEvent, GameState, playerLevel, ranking, teamLevel, teamTitle, weekFilter, User } from '../game/economy';
import { getOffset, nowIso, useGame, useNow, useStore } from '../ui/hooks';
import { festivalOf, SANTA_BRICKS } from '../game/festival';
import type { View } from '../ui/App';
import { AvatarMesh } from './AvatarMesh';
import { Decoration } from './Decorations';
import { Festive } from './Festive';
import { palette, World } from './World';
import { ManagerHQ } from './ManagerHQ';
import { deckSpot, groundSpot, ObserverZone } from './ObserverZone';
import { getObsVariant, useObsVariant } from '../ui/observerProposal';
import { MAILBOX_SPOT, Mailboxes } from './Mailboxes';
import { useMailCounts } from '../ui/MailboxPanel';
import { useSky, usePlacing, useLevelPreview, stopPlacing, Placing, selectDeco, useDecoSel, useDecoTrial, setDecoTrial, DecoTrial } from '../ui/hooks';
import { BIG_DECOS } from '../game/catalog';
import { TeamStageV27, DiamondCrown } from './TeamStageV27';
import { decoPos, layoutZone, plazaSpots, standSpot, ZONE_CAPACITY, zoneHalf, zoneShift, zoneSize } from '../game/zoneGrid';
import { floorsOf, House } from './House';
import { PlazaLights, ZoneLamps } from './Lights';
import { FreeRect, meetingFrame, meetingFreeRect } from './meetingFrame';
import { drawScoreboard, HiddenPallet, NewsBoard, SeasonSign, ShiftDepot } from './StageBoard';
import { nextMeetingDay } from '../game/time';
import { hidingSpot } from '../game/quiz';
import { isOnline, specialOf } from '../game/economy';
import { FONT, makeTexture, textTexture } from './labels';
import { ChatBubble } from './ChatBubble';
import { chatBubbleOf, resignedUsers, ROUND_PRIZE } from '../game/economy';
import { ThankYouGarden, type Farewell } from './ThankYouGarden';

const DOT = makeTexture(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.4, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
export const DISTRICT_POS: Record<DeptId, [number, number, number]> = {
  solution: [-14.5, 0, -6.5], admin: [14.5, 0, -6.5], asset: [-14.5, 0, 9.5], inventory: [14.5, 0, 9.5],
};
/** v0.27: a 15×15 zone (team Lv61+) sits one unit further out so streets keep their width. */
export const districtPos = (dept: DeptId, stage: number): [number, number, number] => {
  const b = DISTRICT_POS[dept]; const k = zoneShift(stage); return [b[0] + Math.sign(b[0]) * k, 0, b[2] + Math.sign(b[2]) * k];
};
const PLAZA: [number, number, number] = [0, 0, 11];
const TOWER: [number, number, number] = [0, 0, -13];
/** Manager HQ lighthouse: in the far-left tree area, beside Assets Control, clear of every zone. */
export const HQ_POS: [number, number, number] = [-30, 0, 3];
/** v0.27 Thank-you Station mirrors the HQ at the far right of the map (?tydemo adds sample name cards). */
export const THANKS_POS: [number, number, number] = [30, 0, 3];
/** '2026-12-18…' → 'ธ.ค. 69' (Buddhist year, 2 digits). */
const thMonth = (iso: string) => { const y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7)); return y && m ? `${TH_MON[m - 1]} ${String(y + 543).slice(2)}` : ''; };
const TY_DEMO: Farewell[] = [
  { id: 'f1', name: 'สมชาย ใจดี', gameName: 'Somchai', deptId: 'asset', from: 'ธ.ค. 69', to: 'ม.ค. 70' },
  { id: 'f2', name: 'วรรณา สุขใจ', gameName: 'Wanna', deptId: 'admin', from: 'ธ.ค. 69', to: 'มี.ค. 70' },
  { id: 'f3', name: 'ปิยะ รักงาน', gameName: 'Piya', deptId: 'inventory', from: 'ธ.ค. 69', to: 'พ.ค. 70' },
];

/** Proposal (Dew 25 Dec, round 2): behind the Thank-you Station, a little to its left so neither hides the other in the city view.
 *  Clear of the System Admin zone even at 15×15 (its corner reaches x 22.5, z -14.5). */
const OBS_POS: [number, number, number] = [28, 0, -18.5];

function cameraFor(v: View, aspect: number): { pos: Vector3; target: Vector3 } {
  // portrait phones need the camera further back to keep the 80M tower top in frame
  const k = aspect < 1 ? Math.min(1.9, 0.85 / aspect) : 1;
  const at = (target: Vector3, offset: Vector3) => ({ target, pos: target.clone().add(offset.multiplyScalar(k)) });
  const tc = new URLSearchParams(location.search).get('tycam');
  if (tc === 'close') return at(new Vector3(THANKS_POS[0] + 0.6, 2.6, THANKS_POS[2] - 2), new Vector3(-4, 4.2, 15));
  if (tc === 'fly') return at(new Vector3(THANKS_POS[0] + 6, 4, THANKS_POS[2]), new Vector3(-12, 6, 24));
  if (tc === 'plane') return at(new Vector3(27, 1, 6.8), new Vector3(-3.5, 3.6, 8.5));
  if (tc === 'wide') return at(new Vector3(18, 0, 2), new Vector3(-6, 22, 34));
  if (v.kind === 'thanks' && getObsVariant()) return aspect < 1 ? at(new Vector3(THANKS_POS[0], 3, THANKS_POS[2]), new Vector3(-7, 8, 19)) : at(new Vector3(THANKS_POS[0] - 0.6, 2.8, THANKS_POS[2] - 1.5), new Vector3(-8.5, 5, 15)); // a little more from the left, so the Observer zone shows beside the sign, not behind it
  if (v.kind === 'thanks') return aspect < 1 ? at(new Vector3(THANKS_POS[0], 3, THANKS_POS[2]), new Vector3(-5, 8, 20)) : at(new Vector3(THANKS_POS[0] + 0.6, 2.6, THANKS_POS[2] - 1.5), new Vector3(-4.5, 5, 16));
  // v0.32.0: the two mailboxes beside the HQ (sheet covers the bottom on phones / the right on PC)
  if (v.kind === 'mail') { const sp = MAILBOX_SPOT[v.box]; const m = new Vector3(HQ_POS[0] + sp[0], 0, HQ_POS[2] + sp[2]); return aspect < 1 ? at(m.clone().add(new Vector3(0, -0.6, 0)), new Vector3(v.box === 'report' ? -2 : 2, 2.4, 5.6)) : at(m.clone().add(new Vector3(2.4, 1.3, 0)), new Vector3(v.box === 'report' ? -2.5 : 3.2, 2.4, 9)); }
  // proposal: Observer zone (outside view) and the view of the city from its deck
  if (v.kind === 'observer') { const [x, , z] = OBS_POS; const b = getObsVariant() === 'balloon'; return aspect < 1 ? at(new Vector3(x, b ? 5.8 : 2.7, z), new Vector3(-2.6, b ? 4.5 : 5, b ? 13 : 9)) : at(new Vector3(x + 1, b ? 5.8 : 2.6, z), new Vector3(-6, b ? 3 : 5, b ? 18 : 13)); }
  // the boards face the front of the city, so the tour view floats to the front-right corner instead of looking at their backs
  if (v.kind === 'lookout') return at(new Vector3(-1, 3, 1), new Vector3(24, 14, 29));
  if (v.kind === 'hq') return aspect < 1 ? at(new Vector3(HQ_POS[0], 9.5, HQ_POS[2]), new Vector3(7, 1, 15)) : at(new Vector3(HQ_POS[0] + 1, 8, HQ_POS[2]), new Vector3(10, 3, 22));
  if (v.kind === 'decor') { const p = DISTRICT_POS[v.dept]; return aspect < 1 ? at(new Vector3(p[0], 0, p[2] + 2.6), new Vector3(0, 13.5, 6.5)) : at(new Vector3(p[0], 0, p[2] + 2.2), new Vector3(0, 13, 7)); }
  if (v.kind === 'zone') { const p = DISTRICT_POS[v.dept]; return aspect < 1 ? at(new Vector3(p[0], -2.5, p[2]), new Vector3(p[0] * 0.1, 8, 10)) : at(new Vector3(p[0] + 3, 2, p[2]), new Vector3(p[0] * 0.15, 9, 12)); }
  if (v.kind === 'meeting') return aspect < 1 ? at(new Vector3(0, 3.6, 7), new Vector3(0, 5, 14)) : at(new Vector3(3.2, 5.6, 6), new Vector3(0, 3.6, 19));
  return aspect < 1 ? at(new Vector3(0, 10, -2), new Vector3(0, 15, 44)) : at(new Vector3(0, 6, 3.5), new Vector3(0, 26, 58));
}

/** v0.26.4 (Dew 18 Dec): in the meeting the HUD bar, the meeting panel and the emoji bar must never cover the
 *  main board. Measure the screen area those overlays leave free, then frame the board (season sign + screen +
 *  podium) inside it: distance fits the board to the free area and a view offset centres it there. */
const BOARD = { center: new Vector3(0, 5.3, PLAZA[2] - 6.3), w: 9.4, h: 10.4 };
type Free = FreeRect;
const rectOf = (sel: string) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; };

function CameraRig({ view }: { view: View }) {
  const { camera, controls, size } = useThree() as any; const active = useRef(true);
  const meeting = view.kind === 'meeting';
  const [free, setFree] = useState<Free | null>(null);
  useEffect(() => {
    if (!meeting) { setFree(null); return; }
    let last = '';
    const measure = () => {
      const f = meetingFreeRect(size.width, size.height, { tops: [rectOf('.topbar .who'), rectOf('.profit-hero'), rectOf('.meet-top')], panel: rectOf('.meet-panel'), bar: rectOf('.react-bar') });
      const key = [f.x, f.y, f.w, f.h].map(n => Math.round(n / 4)).join(',');
      if (key !== last) { last = key; setFree(f); }
    };
    measure(); const id = setInterval(measure, 400); return () => clearInterval(id);
  }, [meeting, size.width, size.height]);
  const goal = useMemo(() => {
    if (meeting && free) {
      const f = meetingFrame(size.width, size.height, camera.fov ?? 45, free, BOARD);
      // look at the board almost straight on, slightly from above so the podium stays in front of it
      const dir = new Vector3(0, 0.12, 1).normalize();
      return { target: BOARD.center.clone(), pos: BOARD.center.clone().add(dir.multiplyScalar(f.d)), offX: f.offX, offY: f.offY };
    }
    return { ...cameraFor(view, size.width / size.height), offX: 0, offY: 0 };
  }, [view, meeting, free, size.width, size.height, camera]);
  useEffect(() => { active.current = true; }, [goal]);
  useEffect(() => {
    if (goal.offX || goal.offY) camera.setViewOffset(size.width, size.height, goal.offX, goal.offY, size.width, size.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }, [goal, camera, size.width, size.height]);
  useEffect(() => () => { camera.clearViewOffset(); camera.updateProjectionMatrix(); }, [camera]);
  useEffect(() => {
    if (!controls) return; const stop = () => { active.current = false; };
    controls.addEventListener('start', stop); return () => controls.removeEventListener('start', stop);
  }, [controls]);
  useFrame((_, dt) => {
    if (!active.current) return;
    const a = 1 - Math.exp(-4 * Math.min(dt, 0.1));
    camera.position.lerp(goal.pos, a);
    if (controls) { controls.target.lerp(goal.target, a); controls.update(); } else camera.lookAt(goal.target);
    if (camera.position.distanceTo(goal.pos) < 0.05) active.current = false;
  });
  return null;
}

function Label({ tex, position, height = 1, top = false }: { tex: Texture; position: [number, number, number]; height?: number; top?: boolean }) {
  const img = tex.image as HTMLCanvasElement; const w = (img.width / img.height) * height;
  return <sprite position={position} scale={[w, height, 1]} renderOrder={top ? 20 : 0}><spriteMaterial map={tex} transparent depthWrite={false} depthTest={!top} /></sprite>;
}

function NameTag({ name, level, color, y, mine, online }: { name: string; level: number; color: string; y: number; mine?: boolean; online?: boolean }) {
  const tex = useMemo(() => textTexture(`${mine ? '⭐ ' : ''}${level < 0 ? '👁 ' : level ? `Lv${level} ` : '👑 '}${name}`, mine ? '#0b1230' : '#fff', mine ? '#fde68a' : color + 'dd', 44), [name, level, color, mine]);
  const h = mine ? 0.42 : 0.36; const img = tex.image as HTMLCanvasElement; const w = (img.width / img.height) * h;
  return <group position={[0, y, 0]}><Label tex={tex} position={[0, 0, 0]} height={h} />{online && <OnlineDot x={w / 2 + 0.09} />}</group>;
}
/** v0.19: green dot beside the name tag while that person has the game open (same for everyone, Manager included). */
function OnlineDot({ x }: { x: number }) {
  const m = useRef<any>(null);
  useFrame(({ clock }) => { if (m.current) m.current.scale.setScalar(0.13 * (1 + Math.sin(clock.elapsedTime * 3) * 0.15)); });
  return <sprite ref={m} position={[x, 0, 0]} scale={[0.13, 0.13, 1]}><spriteMaterial map={DOT_TEX} transparent depthWrite={false} toneMapped={false} /></sprite>;
}
const DOT_TEX = makeTexture(64, 64, c => { c.fillStyle = '#22c55e55'; c.beginPath(); c.arc(32, 32, 31, 0, Math.PI * 2); c.fill(); c.fillStyle = '#22c55e'; c.beginPath(); c.arc(32, 32, 21, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); });

/** Avatar with its in-game name floating above the head. */
function Person({ s, u, color, position, scale = 0.8, rotationY, me, tag = true }: { s: GameState; u: User; color: string; position: [number, number, number]; scale?: number; rotationY?: number; me?: string; tag?: boolean }) {
  const level = u.role === 'manager' ? 0 : u.role === 'observer' ? -1 : playerLevel(s, u.id).level;
  const chat = chatBubbleOf(s, u.id, Date.now() + getOffset());
  return (
    <group position={position}>
      <AvatarMesh avatar={u.avatar} color={color} position={[0, 0, 0]} scale={scale} rotationY={rotationY} />
      {u.pet && <PetMesh id={u.pet} position={[0.42 * scale, 0, 0.18 * scale]} scale={scale * 1.1} />}
      {(tag || u.id === me) && <NameTag name={u.gameName} level={level} color={color} y={1.85 * scale} mine={u.id === me} online={isOnline(s, u.id, new Date())} />}
      {chat && <ChatBubble key={chat.id} text={chat.text} at={chat.at} y={1.85 * scale + 0.55} accent={color} now={() => Date.now() + getOffset()} />}
    </group>
  );
}

function RankPlate({ rank, size }: { rank: number; size: number }) {
  const tex = useMemo(() => makeTexture(256, 256, c => {
    c.fillStyle = ['#92400e', '#334155', '#7c2d12'][rank - 1]; c.beginPath(); c.arc(128, 128, 118, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 10; c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 150px ${FONT}`; c.fillText(String(rank), 128, 118);
    c.font = `800 38px ${FONT}`; c.fillText('อันดับ', 128, 206);
  }), [rank]);
  return <mesh position={[0, 0, 0]}><planeGeometry args={[size, size]} /><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh>;
}

const FH = 1.65;
function TeamFlag({ color, position, i }: { color: string; position: [number, number, number]; i: number }) {
  const f = useRef<any>(null);
  useFrame(({ clock }) => { if (f.current) f.current.rotation.y = Math.sin(clock.elapsedTime * 3 + i) * 0.35; });
  return <group position={position}>
    <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.04, 0.04, 2.2]} /><meshStandardMaterial color="#e2e8f0" metalness={0.6} /></mesh>
    <group ref={f} position={[0, 1.85, 0]}><mesh position={[0.45, 0, 0]}><boxGeometry args={[0.9, 0.55, 0.03]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} /></mesh></group>
  </group>;
}

function ProfitTower({ profit, flags = [] }: { profit: number | null; flags?: string[] }) {
  const floors = 12; const lit = profit == null ? 0 : Math.round(Math.min(1, profit / PROFIT_TARGET) * floors);
  const crown = useRef<any>(null);
  useFrame(({ clock }) => { if (crown.current) crown.current.rotation.y = clock.elapsedTime * 0.6; });
  const label = useMemo(() => textTexture('🎯 เป้ากำไร 80,000,000 ฿', '#fde68a', 'rgba(11,18,48,0.9)', 72), []);
  const sub = useMemo(() => textTexture(profit == null ? 'รอข้อมูลผลกำไรจริง' : `ผลจริง ${(profit / 1e6).toFixed(1)} ล้าน · ${Math.round((profit / PROFIT_TARGET) * 100)}%`, '#fff', 'rgba(124,58,237,0.85)', 56), [profit]);
  return (
    <group position={TOWER}>
      <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[3.2, 3.6, 0.5, 6]} /><meshStandardMaterial color="#1e1b4b" /></mesh>
      {Array.from({ length: floors }, (_, i) => (
        <mesh key={i} position={[0, 0.5 + i * FH + 0.5, 0]}>
          <boxGeometry args={[3.4 - i * 0.12, FH - 0.12, 3.4 - i * 0.12]} />
          <meshStandardMaterial color={i < lit ? '#f59e0b' : '#1e293b'} emissive={i < lit ? '#f59e0b' : '#0ea5e9'} emissiveIntensity={i < lit ? 0.9 : 0.08} metalness={0.3} roughness={0.3} transparent opacity={i < lit ? 1 : 0.55} />
        </mesh>))}
      <group ref={crown} position={[0, 0.5 + floors * FH + 0.9, 0]}>
        <mesh><octahedronGeometry args={[0.9]} /><meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={1.2} /></mesh>
      </group>
      {flags.map((c, i) => <TeamFlag key={c} i={i} color={c} position={[[-0.85, 0.85, -0.85, 0.85][i], 0.5 + floors * FH - 0.1, [0.85, 0.85, -0.85, -0.85][i]]} />)}
      <Label tex={label} position={[0, floors * FH + 5.2, 0]} height={2.2} />
      <Label tex={sub} position={[0, floors * FH + 3.4, 0]} height={1.3} />
    </group>
  );
}

const TH_DAY = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const TH_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
/** City clock tower behind the city: Bangkok date + time, same on every device. */
function ClockTower({ now, night, position }: { now: Date; night: boolean; position: [number, number, number] }) {
  const t = new Date(now.getTime() + 7 * 3600000); const minute = Math.floor(now.getTime() / 60000); const rehearsal = getOffset() !== 0;
  const tex = useMemo(() => makeTexture(800, 560, c => {
    c.fillStyle = '#020617'; c.fillRect(0, 0, 800, 560);
    c.strokeStyle = '#fbbf24'; c.lineWidth = 10; c.strokeRect(8, 8, 784, 544);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fde68a'; c.font = `800 46px ${FONT}`; c.fillText(`วัน${TH_DAY[t.getUTCDay()]}`, 400, 70);
    c.fillStyle = '#fff'; c.font = `900 64px ${FONT}`; c.fillText(`${t.getUTCDate()} ${TH_MON[t.getUTCMonth()]} ${t.getUTCFullYear() + 543}`, 400, 150);
    c.fillStyle = '#22d3ee'; c.shadowColor = '#22d3ee'; c.shadowBlur = 24; c.font = `900 210px ${FONT}`;
    c.fillText(`${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`, 400, 335); c.shadowBlur = 0;
    c.fillStyle = rehearsal ? '#f87171' : '#94a3b8'; c.font = `700 34px ${FONT}`; c.fillText(rehearsal ? '⚠️ เวลาจำลอง (ซ้อมประชุม)' : 'เวลาประเทศไทย (GMT+7)', 400, 500);
  }), [minute, rehearsal]);
  useEffect(() => () => tex.dispose(), [tex]);
  const col = night ? '#334155' : '#cbd5e1';
  return (
    <group position={position}>
      <mesh position={[0, 6, 0]}><boxGeometry args={[3, 12, 3]} /><meshStandardMaterial color={col} /></mesh>
      {[0, 3, 6, 9].map(y => <mesh key={y} position={[0, y + 1.5, 1.52]}><boxGeometry args={[1.2, 1.4, 0.05]} /><meshStandardMaterial color="#1e3a8a" emissive="#fbbf24" emissiveIntensity={night ? 0.8 : 0.1} /></mesh>)}
      <mesh position={[0, 15, 0]}><boxGeometry args={[8.4, 6.2, 1.2]} /><meshStandardMaterial color="#7c2d12" /></mesh>
      <mesh position={[0, 15, 0.62]}><planeGeometry args={[8, 5.6]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh position={[0, 19.6, -0.4]}><coneGeometry args={[4.2, 2, 4]} /><meshStandardMaterial color="#b91c1c" flatShading /></mesh>
      <mesh position={[0, 20.9, -0.4]}><sphereGeometry args={[0.35, 12, 8]} /><meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={1} /></mesh>
    </group>
  );
}
function drawBillboard(c: CanvasRenderingContext2D, s: GameState, now: Date) {
  const W = 1280, H = 720; const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0b1230'); g.addColorStop(1, '#2e1065');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#22d3ee'; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8);
  c.font = `800 54px ${FONT}`; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText('LM สัปดาห์นี้ · HAVI Solution DDP City', 40, 60);
  DEPARTMENTS.forEach((d, i) => {
    const sc = deptScore(s, d.id, now); const y = 150 + i * 92;
    c.font = `700 40px ${FONT}`; c.fillStyle = d.color; c.fillText(d.nameTh, 40, y);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(420, y - 24, 560, 48);
    c.fillStyle = d.color; c.fillRect(420, y - 24, 5.6 * sc.pct, 48);
    c.fillStyle = '#fff'; c.font = `800 42px ${FONT}`; c.fillText(`${sc.pct}%`, 1000, y);
    c.font = `400 28px ${FONT}`; c.fillStyle = '#cbd5e1'; c.fillText(`${sc.done}/${sc.expected}`, 1120, y);
  });
  c.fillStyle = '#94a3b8'; c.font = `500 26px ${FONT}`; c.fillText('แตะเพื่อเปิดบอร์ดเต็มจอ 👆', 860, 60 + 52);
  c.fillStyle = '#fde68a'; c.font = `800 38px ${FONT}`; c.fillText('🔥 คนมีวินัย', 40, 560);
  const top = disciplinedPlayers(s, now, 5);
  c.font = `600 32px ${FONT}`; c.fillStyle = '#fff';
  top.forEach((t, i) => c.fillText(`${t.user.gameName} ${t.streak}วัน`, 40 + (i % 3) * 400, 620 + Math.floor(i / 3) * 50));
  if (!top.length) c.fillText('ยังไม่มี Streak เริ่มเลยวันนี้!', 40, 620);
}

function Billboard({ s, now }: { s: GameState; now: Date }) {
  const day = Math.floor(now.getTime() / 60000);
  const tex = useMemo(() => makeTexture(1280, 720, c => drawBillboard(c, s, now)), [s, day]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group position={[0, 0, -2.5]} rotation={[-0.12, 0, 0]}>
      <mesh position={[-3.6, 3.6, 0]}><boxGeometry args={[0.35, 7.2, 0.35]} /><meshStandardMaterial color="#334155" /></mesh>
      <mesh position={[3.6, 3.6, 0]}><boxGeometry args={[0.35, 7.2, 0.35]} /><meshStandardMaterial color="#334155" /></mesh>
      <mesh position={[0, 9.6, -0.1]}><boxGeometry args={[9.4, 5.4, 0.25]} /><meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.25} /></mesh>
      <mesh position={[0, 9.6, 0.04]} onClick={e => { e.stopPropagation(); if (e.delta < 8) window.dispatchEvent(new Event('ddp:open-board')); }} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}><planeGeometry args={[9, 5.06]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
}

function Crown({ color, y }: { color: string; y: number }) {
  const g = useRef<any>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 0.8; g.current.position.y = y + Math.sin(clock.elapsedTime * 1.5) * 0.2; } });
  return <group ref={g} position={[0, y, -1.5]}>
    <mesh><cylinderGeometry args={[0.7, 0.6, 0.4, 10, 1, true]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} emissive="#b45309" emissiveIntensity={0.5} side={2} /></mesh>
    {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.65, 0.4, Math.sin(a) * 0.65]}><coneGeometry args={[0.13, 0.4, 6]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} /></mesh>; })}
    <mesh position={[0, 0, 0.66]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} /></mesh>
  </group>;
}

/** Placement mode: free cells glow green; tap one to move the decoration there. */
function PlaceTiles({ cells, big, onPick }: { cells: [number, number][]; big: boolean; onPick: (gx: number, gz: number) => void }) {
  return <group>{cells.map(([x, z]) => <mesh key={`${x},${z}`} position={[big ? x + 0.5 : x, 0.13, big ? z + 0.5 : z]} rotation={[-Math.PI / 2, 0, 0]}
    onClick={e => { e.stopPropagation(); if (e.delta < 8) onPick(x, z); }} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
    <planeGeometry args={big ? [1.84, 1.84] : [0.86, 0.86]} /><meshBasicMaterial color="#4ade80" transparent opacity={0.45} depthWrite={false} toneMapped={false} />
  </mesh>)}</group>;
}

const District = memo(function District({ dept, s, now, members, onClick, me, night, placing, preview, onPlace, trial, decor, sel, quiet }: { dept: DeptId; s: GameState; now: Date; members: User[]; onClick: () => void; me: string; night: boolean; placing: Placing; preview: number; onPlace: (instId: string, gx: number, gz: number) => void; trial?: DecoTrial; decor?: boolean; sel?: string | null; quiet?: boolean }) {
  const d = deptById(dept); const sc = deptScore(s, dept, now);
  const wig = s.wigActual[dept]; const onTrack = wig == null ? null : d.wig.better === 'lower' ? wig <= d.wig.to + (d.wig.from - d.wig.to) * 0.5 : wig >= d.wig.from + (d.wig.to - d.wig.from) * 0.5;
  const weather = onTrack == null ? '' : onTrack ? ' ☀️' : ' ⛅';
  const realTl = teamLevel(s, dept, now).level; const tl = preview || realTl; const st = teamStage(tl);
  const S = zoneSize(st), half = zoneHalf(st);
  const p = districtPos(dept, st);
  const lay = useMemo(() => layoutZone(s.decorations.filter(x => x.deptId === dept && x.id !== (placing?.deptId === dept ? placing.instId : '')), st), [s.decorations, tl, placing]);
  const moving = placing?.deptId === dept ? s.decorations.find(x => x.id === placing.instId) : undefined;
  const free = useMemo(() => (moving ? lay.free(moving.decoId) : []), [lay, moving]);
  // v0.23: try-before-buy ghost — first free spot by default, tap a green tile to move it
  const tri = trial && trial.deptId === dept && decor ? trial : null;
  const triFree = useMemo(() => (tri ? lay.free(tri.decoId) : []), [lay, tri?.decoId]);
  const triPos = tri ? (tri.gx != null ? [tri.gx, tri.gz!] as [number, number] : triFree[0]) : undefined;
  const floors = floorsOf(st); const roofTop = 0.1 + floors * 1.25 + 1.2 + (st >= 6 ? 1.4 : 0);
  const name = useMemo(() => textTexture(`${d.nameTh} · LM ${sc.pct}% · ⭐${teamTitle(tl)} Lv${tl}${weather}`, d.color, 'rgba(11,18,48,0.85)', 56), [sc.pct, weather, tl]);
  return (
    <group position={p}>
      <mesh position={[0, -0.05, 0]} onClick={e => { e.stopPropagation(); if (e.delta < 8) onClick(); }} receiveShadow>
        <boxGeometry args={[S, 0.3, S]} /><meshStandardMaterial color="#1b2a4a" emissive={d.color} emissiveIntensity={0.05} />
      </mesh>
      <gridHelper args={[S, S, d.color, '#334a73']} position={[0, 0.105, 0]} />
      <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[half * 1.414 + 0.1, half * 1.414 + 0.35, 4, 1, Math.PI / 4]} /><meshBasicMaterial color={d.color} /></mesh>
      {/* path from the door to the team's standing rows */}
      <mesh position={[0, 0.112, 0.7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 2.4]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
      <mesh position={[0, 0.112, 2.7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[5, 2]} /><meshStandardMaterial color={d.color} transparent opacity={0.18} /></mesh>
      <House dept={dept} level={st} color={d.color} name={d.nameTh} night={night} />
      <ZoneLamps half={half} night={night} />
      {/* v0.29.2 perf: team-colour glow on the zone floor replaces the real point light (same on/off-track brightness cue) */}
      <mesh position={[0, 0.114, 1]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[half * 0.95, 32]} /><meshBasicMaterial color={onTrack === false ? '#64748b' : d.color} transparent opacity={onTrack == null ? 0.07 : onTrack ? 0.16 : 0.05} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
      {lay.placed.map(x => { const [px, pz] = decoPos(x.decoId, x.gx, x.gz); const big = BIG_DECOS.has(x.decoId);
        return <group key={x.id} onClick={decor ? e => { e.stopPropagation(); if (e.delta < 8) selectDeco(x.id); } : undefined}>
          <group position={[px, 0.1, pz]} rotation={[0, -(x.rot ?? 0) * Math.PI / 2, 0]}><Decoration id={x.decoId} color={d.color} position={[0, 0, 0]} /></group>
          {decor && <mesh position={[px, 0.125, pz]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={big ? [1.9, 1.9] : [0.92, 0.92]} /><meshBasicMaterial color={sel === x.id ? '#fde047' : '#22d3ee'} transparent opacity={sel === x.id ? 0.75 : 0.22} depthWrite={false} toneMapped={false} /></mesh>}
        </group>; })}
      {moving && <PlaceTiles cells={free} big={BIG_DECOS.has(moving.decoId)} onPick={(gx, gz) => onPlace(moving.id, gx, gz)} />}
      {tri && !moving && <>
        <PlaceTiles cells={triFree} big={BIG_DECOS.has(tri.decoId)} onPick={(gx, gz) => setDecoTrial({ ...tri, gx, gz })} />
        {triPos && (() => { const [px, pz] = decoPos(tri.decoId, triPos[0], triPos[1]); const big = BIG_DECOS.has(tri.decoId); return <group>
          <group position={[px, 0.1, pz]} rotation={[0, -(tri.rot ?? 0) * Math.PI / 2, 0]}><Decoration id={tri.decoId} color={d.color} position={[0, 0, 0]} /></group>
          <mesh position={[px, 0.135, pz]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={big ? [1.9, 1.9] : [0.92, 0.92]} /><meshBasicMaterial color="#fde047" transparent opacity={0.6} depthWrite={false} toneMapped={false} /></mesh>
        </group>; })()}
      </>}
      {!decor && members.slice(0, ZONE_CAPACITY).map((m, i) => { const [x, z] = standSpot(i); return <Person key={m.id} s={s} u={m} me={me} color={d.color} position={[x, 0.1, z]} />; })}
      {!decor && !quiet && <Label tex={name} position={[0, roofTop + 1.1, -1]} height={0.9} />}
      {st >= 8 && <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[half * 1.414 + 0.5, half * 1.414 + 0.9, 4, 1, Math.PI / 4]} /><meshBasicMaterial color={d.color} transparent opacity={0.85} toneMapped={false} /></mesh>}
      {st >= 10 && st < 16 && <Crown color={d.color} y={roofTop + 3.3} />}
      {st >= 16 && <DiamondCrown color={d.color} y={roofTop + 3.3} />}
      {!decor && <TeamStageV27 st={st} half={half} color={d.color} night={night} roofTop={roofTop} />}
      {!decor && !quiet && s.issues.some(i => i.deptId === dept && i.status !== 'resolved') && <IssueMarker y={roofTop + 2.2} />}
    </group>
  );
});

function IssueMarker({ y }: { y: number }) {
  const ref = useRef<Sprite>(null);
  const tex = useMemo(() => textTexture('⚠️ มีปัญหารอนำเสนอ', '#1c1917', '#fbbf24', 52), []);
  useFrame(({ clock }) => { if (ref.current) ref.current.position.y = y + Math.sin(clock.elapsedTime * 3) * 0.25; });
  const img = tex.image as HTMLCanvasElement;
  return <sprite ref={ref} position={[0, y, 0.5]} scale={[(img.width / img.height) * 0.9, 0.9, 1]}><spriteMaterial map={tex} transparent depthWrite={false} /></sprite>;
}

function Fireworks({ color, born, at = [0, 0, PLAZA[2] - 4], delay = 0, height = 12, sound = true }: { color: string; born: number; at?: [number, number, number]; delay?: number; height?: number; sound?: boolean }) {
  useEffect(() => { if (sound && Date.now() + getOffset() - born < 3000) sfx('fireworks'); }, []);
  const ref = useRef<Points>(null); const N = 140;
  const { geo, vel } = useMemo(() => {
    const g = new BufferGeometry(); const pos = new Float32Array(N * 3); const v: Vector3[] = [];
    for (let i = 0; i < N; i++) v.push(new Vector3().randomDirection().multiplyScalar(4 + Math.random() * 3));
    g.setAttribute('position', new BufferAttribute(pos, 3)); return { geo: g, vel: v };
  }, []);
  const mat = useMemo(() => new PointsMaterial({ color: new Color(color), size: 0.45, transparent: true, depthWrite: false, map: DOT, alphaTest: 0.01 }), [color]);
  useFrame(() => {
    const t = (Date.now() + getOffset() - born) / 1000 - delay; const a = geo.attributes.position as BufferAttribute;
    const k = Math.max(0, t);
    for (let i = 0; i < N; i++) a.setXYZ(i, vel[i].x * k, height + vel[i].y * k - 2.5 * k * k, vel[i].z * k);
    a.needsUpdate = true; mat.opacity = t < 0 ? 0 : Math.max(0, 1 - t / 3);
  });
  return <points ref={ref} geometry={geo} material={mat} position={at} />;
}

function FloatingEmoji({ emoji, position, born }: { emoji: string; position: Vector3; born: number }) {
  const ref = useRef<Sprite>(null);
  const tex = useMemo(() => makeTexture(128, 128, c => { c.font = `96px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(emoji, 64, 70); }), [emoji]);
  useFrame(() => { const t = (Date.now() + getOffset() - born) / 1000; if (ref.current) { ref.current.position.set(position.x, position.y + 1.6 + t * 1.2, position.z); (ref.current.material as any).opacity = Math.max(0, 1 - t / 3); } });
  return <sprite ref={ref} scale={[0.9, 0.9, 1]}><spriteMaterial map={tex} transparent depthWrite={false} /></sprite>;
}

/** Manager hands out a Quest reward on stage: recipient stands beside the Manager under a banner, golden fireworks burst over the stage. */
function AwardCeremony({ s, me, u, by, title, born }: { s: GameState; me: string; u: User; by: string; title: string; born: number }) {
  useEffect(() => { if (Date.now() + getOffset() - born < 7000) sfx('award'); }, []);
  const banner = useMemo(() => textTexture(`🏅 ${by} มอบรางวัลให้ ${u.gameName}`, '#1c1917', '#fde68a', 64), [by, u.gameName]);
  const sub = useMemo(() => textTexture(`📜 ${title}`, '#fff', 'rgba(124,58,237,0.9)', 48), [title]);
  const z = PLAZA[2] - 4.2;
  return <group>
    <Person s={s} u={u} me={me} color={deptById(u.deptId).color} position={[-2.2, 0.8, z]} scale={0.95} />
    <mesh position={[-2.2, 0.82, z]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.45, 0.6, 24]} /><meshBasicMaterial color="#fde68a" toneMapped={false} /></mesh>
    <spotLight position={[-2.2, 9, z + 3]} angle={0.25} penumbra={0.5} intensity={200} color="#fde68a" target-position={[-2.2, 0.8, z]} />
    <Label tex={banner} position={[0, 6.5, PLAZA[2] - 4.2]} height={0.9} top />
    <Label tex={sub} position={[0, 5.7, PLAZA[2] - 4.2]} height={0.55} top />
    {['#fde68a', '#fbbf24', '#f472b6', '#22d3ee'].map((c, i) => <Fireworks key={i} sound={false} color={c} born={born} delay={i * 0.7} height={9 + (i % 2) * 2} at={[(i - 1.5) * 3, 0, PLAZA[2] - 5]} />)}
  </group>;
}

/** v0.25: one place of the weekly top 3 is revealed: banner, spotlight on the podium step and fireworks (1st gets the biggest show). */
function RankReveal({ s, f, x }: { s: GameState; f: FxEvent; x: number }) {
  const born = Date.parse(f.at); const rank = f.rank ?? 1; const u = s.users.find(v => v.id === f.userId);
  useEffect(() => { if (Date.now() + getOffset() - born < 4000) sfx('award'); }, []);
  const banner = useMemo(() => textTexture(`${['🥇', '🥈', '🥉'][rank - 1]} ที่ ${rank} ประจำสัปดาห์ · ${u?.gameName ?? ''} +${ROUND_PRIZE[rank - 1]}🪙`, '#1c1917', ['#fde68a', '#e2e8f0', '#fdba74'][rank - 1], 64), [rank, u?.gameName]);
  const colors = rank === 1 ? ['#fde68a', '#fbbf24', '#f472b6', '#22d3ee', '#a78bfa', '#34d399'] : ['#fde68a', deptById(f.deptId).color, '#22d3ee'];
  return <group>
    <Label tex={banner} position={[0, 6.5, PLAZA[2] - 4.2]} height={rank === 1 ? 1.1 : 0.9} top />
    <spotLight position={[x, 9, PLAZA[2] - 1.5]} angle={0.22} penumbra={0.5} intensity={rank === 1 ? 320 : 220} color="#fde68a" target-position={[x, 1, PLAZA[2] - 4.5]} />
    {colors.map((c, i) => <Fireworks key={i} sound={i === 0} color={c} born={born} delay={i * (rank === 1 ? 0.45 : 0.7)} height={9 + (i % 3) * 1.5} at={[(i - (colors.length - 1) / 2) * (rank === 1 ? 2.4 : 3), 0, PLAZA[2] - 5]} />)}
  </group>;
}

function Plaza({ s, now, me, night, shiftUsers }: { s: GameState; now: Date; me: string; night: boolean; shiftUsers: User[] }) {
  // Manager always stands on stage; the round's meeting host joins them on stage while in the meeting
  // Manager shows only while in the game: on stage when in the meeting, otherwise at the Manager HQ
  const managers = s.users.filter(u => u.role === 'manager' && u.status === 'approved' && s.inMeeting.includes(u.id) && isOnline(s, u.id, now));
  const host = s.meeting.hostId && s.inMeeting.includes(s.meeting.hostId) ? s.users.find(u => u.id === s.meeting.hostId && u.role !== 'manager') : undefined;
  const onStage = new Set([...managers.map(m => m.id), host?.id].filter(Boolean) as string[]);
  const attendees = s.inMeeting.filter(id => !onStage.has(id) && !shiftUsers.some(u => u.id === id)).map(id => s.users.find(u => u.id === id)).filter(Boolean) as User[];
  // crowd fills rows in front of the stage, kept clear of the festive tree (left) and snowman (right)
  const spots = useMemo(() => plazaSpots(attendees.length).map(([x, dz]) => new Vector3(x, 0.1, PLAZA[2] + dz)), [attendees.length]);
  const minute = Math.floor(now.getTime() / 60000);
  const age = (f: { at: string }) => Date.now() + getOffset() - Date.parse(f.at);
  const screen = useMemo(() => makeTexture(1280, 720, c => drawScoreboard(c, s, now)), [s, minute]);
  useEffect(() => () => screen.dispose(), [screen]);
  const podium = useMemo(() => {
    // v0.25 (Dew): the weekly order stays secret until the Manager presses RUN in the meeting; only revealed places stand on the podium
    const rv = s.meeting.reveal; if (!rv) return [] as { user: User; points: number; place: number }[];
    return rv.top.map((r, place) => ({ user: s.users.find(u => u.id === r.userId)!, points: r.total, place }))
      .filter(x => x.user && x.place >= rv.top.length - rv.shown);
  }, [s]);
  const waitSign = useMemo(() => textTexture('❓ อันดับประจำสัปดาห์ · รอ Manager กด RUN ตอนประชุม', '#1c1917', '#fde68a', 44), []);
  const rankFx = [...s.fx].reverse().find(f => f.kind === 'rank' && age(f) < 9000);
  const fx = s.fx.filter(f => f.kind !== 'award' && f.kind !== 'rank' && age(f) < 3500);
  const award = [...s.fx].reverse().find(f => f.kind === 'award' && age(f) < 7000);
  const awardee = award ? s.users.find(u => u.id === award.userId) : undefined;
  const PODIUM_X = [0, -1.3, 1.3], PODIUM_H = [1.2, 0.8, 0.5];
  // each reaction rises above the head of whoever sent it: Manager / host on stage, award recipient, or their spot in the crowd
  const emojiPos = (id?: string) => {
    const mi = managers.findIndex(m => m.id === id);
    if (mi >= 0) return new Vector3(-3.6 - mi * 1.1, 0.8, PLAZA[2] - 5.2);
    if (host && host.id === id) return new Vector3(3.6, 0.8, PLAZA[2] - 5.2);
    if (awardee && awardee.id === id) return new Vector3(-2.2, 0.8, PLAZA[2] - 4.2);
    return spots[attendees.findIndex(u => u.id === id)] ?? new Vector3(0, 0.1, PLAZA[2]);
  };
  return (
    <group>
      <mesh position={[PLAZA[0], 0.02, PLAZA[2]]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[7.5, 48]} /><meshStandardMaterial color="#1e1b4b" emissive="#7c3aed" emissiveIntensity={0.15} /></mesh>
      <mesh position={[PLAZA[0], 0.04, PLAZA[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[7.3, 7.6, 64]} /><meshBasicMaterial color="#22d3ee" /></mesh>
      {/* stage + giant screen */}
      <mesh position={[0, 0.4, PLAZA[2] - 5]}><boxGeometry args={[10, 0.8, 3]} /><meshStandardMaterial color="#312e81" /></mesh>
      {/* raised screen on posts: people on stage never cover the data */}
      {[-4.3, 4.3].map(x => <mesh key={x} position={[x, 4.5, PLAZA[2] - 6.35]}><boxGeometry args={[0.3, 9, 0.3]} /><meshStandardMaterial color="#334155" metalness={0.5} /></mesh>)}
      <mesh position={[0, 5.65, PLAZA[2] - 6.3]}><boxGeometry args={[8.4, 4.75, 0.3]} /><meshStandardMaterial color="#0f172a" /></mesh>
      <mesh position={[0, 5.65, PLAZA[2] - 6.13]} onClick={e => { e.stopPropagation(); if (e.delta < 8) window.dispatchEvent(new CustomEvent('ddp:open-board', { detail: { tab: 'goodbad' } })); }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}><planeGeometry args={[8.1, 4.556]} /><meshBasicMaterial map={screen} toneMapped={false} /></mesh>
      <SeasonSign s={s} now={now} position={[0, 9.18, PLAZA[2] - 6.2]} width={8.6} />
      <PlazaLights plaza={PLAZA} night={night} />
      <NewsBoard s={s} now={now} me={me} position={[6.4, 0, PLAZA[2] + 3.6]} rotationY={-0.75} />
      {/* podium */}
      {(!s.meeting.reveal || s.meeting.reveal.shown === 0) && <Label tex={waitSign} position={[0, 2.3, PLAZA[2] - 4.5]} height={0.3} />}
      {[0, 1, 2].map(i => podium.some(r => r.place === i) ? null : <mesh key={'pd' + i} position={[PODIUM_X[i], 0.8 + PODIUM_H[i] / 2, PLAZA[2] - 4.5]}><boxGeometry args={[1.2, PODIUM_H[i], 1]} /><meshStandardMaterial color={['#fbbf24', '#cbd5e1', '#d97706'][i]} metalness={0.6} roughness={0.3} transparent opacity={0.35} /></mesh>)}
      {rankFx && <RankReveal key={rankFx.id} s={s} f={rankFx} x={PODIUM_X[(rankFx.rank ?? 1) - 1]} />}
      {podium.map(({ place: i, ...r }) => (
        <group key={r.user.id} position={[PODIUM_X[i], 0.8, PLAZA[2] - 4.5]}>
          <mesh position={[0, PODIUM_H[i] / 2, 0]}><boxGeometry args={[1.2, PODIUM_H[i], 1]} /><meshStandardMaterial color={['#fbbf24', '#cbd5e1', '#d97706'][i]} metalness={0.6} roughness={0.3} /></mesh>
          <group position={[0, PODIUM_H[i] / 2, 0.51]}><RankPlate rank={i + 1} size={Math.min(0.8, PODIUM_H[i] * 0.85)} /></group>
          <Person s={s} u={r.user} me={me} color={deptById(r.user.deptId).color} position={[0, PODIUM_H[i], 0]} />
        </group>))}
      {managers.map((m, i) => <group key={m.id}>
        <Person s={s} u={m} me={me} color="#fde68a" position={[-3.6 - i * 1.1, 0.8, PLAZA[2] - 5.2]} scale={0.95} />
        {i === 0 && <group position={[-2.9, 0.8, PLAZA[2] - 4.8]}><mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.03, 0.03, 1]} /><meshStandardMaterial color="#334155" /></mesh><mesh position={[0, 1.05, 0.05]} rotation={[0.5, 0, 0]}><capsuleGeometry args={[0.06, 0.12]} /><meshStandardMaterial color="#111827" /></mesh></group>}
      </group>)}
      {award && awardee && <AwardCeremony key={award.id} s={s} me={me} u={awardee} by={s.users.find(u => u.id === award.by)?.gameName ?? 'Manager'} title={award.text ?? ''} born={Date.parse(award.at)} />}
      {host && !podium.some(r => r.user.id === host.id) && <Person s={s} u={host} me={me} color={deptById(host.deptId).color} position={[3.6, 0.8, PLAZA[2] - 5.2]} scale={0.9} />}
      <spotLight position={[0, 10, PLAZA[2] + 2]} angle={0.6} penumbra={0.6} intensity={120} color="#c4b5fd" target-position={[0, 0, PLAZA[2] - 4]} />
      {attendees.map((u, i) => u.id === awardee?.id || podium.some(r => r.user.id === u.id) ? null : <Person key={u.id} s={s} u={u} me={me} color={u.role === 'observer' ? '#94a3b8' : deptById(u.deptId).color} position={[spots[i]?.x ?? 0, 0.1, spots[i]?.z ?? PLAZA[2]]} rotationY={Math.PI} scale={0.85} tag={attendees.length <= 14} />)}
      {fx.map(f => f.kind === 'fireworks'
        ? <Fireworks key={f.id} color={deptById(f.deptId).color} born={Date.parse(f.at)} />
        : <FloatingEmoji key={f.id} emoji={f.emoji!} born={Date.parse(f.at)} position={emojiPos(f.userId)} />)}
    </group>
  );
}

const MAX_DPR = 1.5, MIN_DPR = 0.75;
const emptyClick = () => window.dispatchEvent(new Event('ddp:empty-click'));

export default function CityScene({ view, onView, me }: { view: View; onView: (v: View) => void; me: string }) {
  const s = useGame(); const now = useNow(1000); const sky = useSky(now);
  // v0.29.1 perf: the city itself (zones, HQ, billboard, clock) only needs minute precision; only the plaza effects follow the 1 s tick
  const obsVariant = useObsVariant();
  const minute = Math.floor(now.getTime() / 60000); const mNow = useMemo(() => now, [minute]); // eslint-disable-line react-hooks/exhaustive-deps
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, MAX_DPR)); const store = useStore(); const placing = usePlacing(); const preview = useLevelPreview(); const sel = useDecoSel(); const trial = useDecoTrial();
  const night = !sky.isDay; const mailCounts = useMailCounts(me);
  const onPlace = useCallback((instId: string, gx: number, gz: number) => {
    const err = store.dispatch({ type: 'placeDecoration', userId: me, instId, gx, gz, at: new Date().toISOString() });
    if (!err) stopPlacing();
    window.dispatchEvent(new CustomEvent('ddp:toast', { detail: err ? { text: err } : { text: '✅ ย้ายของตกแต่งแล้ว', good: true } }));
  }, [store, me]);
  const zoneClick = useMemo(() => Object.fromEntries(DEPARTMENTS.map(d => [d.id, () => (view.kind === 'decor' || (view.kind === 'zone' && view.dept === d.id) ? emptyClick() : onView({ kind: 'zone', dept: d.id }))])) as Record<DeptId, () => void>, [view, onView]);
  const sp = specialOf(s, now); const hunt = sp && sp.kind === 'hunt' && sp.done[me] == null ? hidingSpot(sp.month) : undefined;
  const onFind = () => {
    const err = store.dispatch({ type: 'completeSpecial', userId: me, at: nowIso() });
    window.dispatchEvent(new CustomEvent('ddp:toast', { detail: err ? { text: err } : { text: `🎉 เจอน้องพาเลททองแล้ว! รับ 🪙${sp!.coins} 🧱${sp!.bricks}`, good: true } }));
  };
  const onSanta = () => {
    const err = store.dispatch({ type: 'claimSanta', userId: me, at: nowIso() });
    window.dispatchEvent(new CustomEvent('ddp:toast', { detail: err ? { text: err } : { text: `🎅 โฮ่ โฮ่ โฮ่! ซานต้าให้อิฐฟรี ${SANTA_BRICKS} ก้อนกับทีมคุณ`, good: true } }));
  };
  const farewells = useMemo<Farewell[]>(() => [...(new URLSearchParams(location.search).has('tydemo') ? TY_DEMO : []), ...resignedUsers(s).map(u => ({
    id: u.id, name: `${u.firstName} ${u.lastName}`, gameName: u.gameName, deptId: u.deptId, from: thMonth(u.joinedOn ?? SEASON_START), to: thMonth(u.resignedAt ?? '') }))], [s]);
  const meetDay = nextMeetingDay(now);
  const shiftUsers = useMemo(() => Object.keys(s.shifts?.[meetDay] ?? {}).map(id => s.users.find(u => u.id === id)).filter(Boolean) as User[], [s, meetDay]);
  const membersByDept = useMemo(() => Object.fromEntries(DEPARTMENTS.map(d => [d.id, s.users.filter(u => u.deptId === d.id && u.status === 'approved' && u.role === 'player' && !s.inMeeting.includes(u.id) && !shiftUsers.some(x => x.id === u.id))])), [s, shiftUsers]);
  return (
    <Canvas className="scene" onPointerMissed={emptyClick} camera={{ position: [0, 25, 37], fov: 45, far: 400 }} dpr={dpr} gl={{ antialias: true, powerPreference: 'high-performance' }}>
      {/* v0.29.1 perf: drop the render resolution on devices that can't keep up, raise it again when they can */}
      <PerformanceMonitor onDecline={() => setDpr(d => Math.max(MIN_DPR, +(d - 0.25).toFixed(2)))} onIncline={() => setDpr(d => Math.min(Math.min(window.devicePixelRatio || 1, MAX_DPR), +(d + 0.25).toFixed(2)))} flipflops={4} onFallback={() => setDpr(1)} />
      <World sky={sky} clear={obsVariant ? [OBS_POS[0], OBS_POS[2], 7] : undefined} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]} onClick={e => { if (e.delta < 8) emptyClick(); }}><planeGeometry args={[80, 66]} /><meshStandardMaterial color={palette(sky).ground} /></mesh>
      <gridHelper args={[80, 40, sky.isDay ? '#60a5fa' : '#1e3a8a', sky.isDay ? '#4b6a9b' : '#111c44']} position={[0, -0.19, 0]} />
      {/* roads */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 1.5]}><planeGeometry args={[50, 1.6]} /><meshStandardMaterial color="#1f2937" emissive="#22d3ee" emissiveIntensity={0.05} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 0]}><planeGeometry args={[1.6, 44]} /><meshStandardMaterial color="#1f2937" emissive="#22d3ee" emissiveIntensity={0.05} /></mesh>
      <ProfitTower profit={s.profitActual} flags={DEPARTMENTS.filter(d => teamStage(preview || teamLevel(s, d.id, mNow).level) >= 4).map(d => d.color)} />
      <Billboard s={s} now={mNow} />
      <ClockTower now={mNow} night={night} position={[-10, 0, -19]} />
      {DEPARTMENTS.map(d => <District key={d.id} dept={d.id} s={s} now={mNow} members={membersByDept[d.id]} me={me} night={night} placing={placing} preview={preview} onPlace={onPlace} trial={trial} decor={view.kind === 'decor' && view.dept === d.id} sel={sel} quiet={!!obsVariant && (view.kind === 'observer' || view.kind === 'thanks')} onClick={zoneClick[d.id]} />)}
      <Plaza s={s} now={now} me={me} night={night} shiftUsers={shiftUsers} />
      {(() => { const mgr = s.users.filter(u => u.role === 'manager' && u.status === 'approved'); const on = mgr.filter(u => isOnline(s, u.id, mNow));
        return <ManagerHQ onClick={() => onView({ kind: 'hq' })} position={HQ_POS} online={on.length > 0} night={night} name={on[0]?.gameName ?? 'Manager'}>
          {on.filter(u => !s.inMeeting.includes(u.id)).map((u, i) => <Person key={u.id} s={s} u={u} me={me} color="#fde68a" position={[i * 0.9, 0.15, 2.4]} scale={0.95} />)}
          <Mailboxes night={night} counts={mailCounts} onOpen={box => onView({ kind: 'mail', box })} />
        </ManagerHQ>; })()}
      {/* HAVI warehouse zone in front of the Inventory team's house: staff on shift during the meeting stand here */}
      {(() => { const ist = teamStage(preview || teamLevel(s, 'inventory', mNow).level); const ip = districtPos('inventory', ist); return <group position={[DISTRICT_POS.inventory[0], 0, ip[2] + zoneHalf(ist) + 8]}>
        <mesh position={[0, -0.05, 0]}><boxGeometry args={[9, 0.3, 7]} /><meshStandardMaterial color="#26324d" emissive="#c8102e" emissiveIntensity={0.05} /></mesh>
        <gridHelper args={[9, 9, '#c8102e', '#334a73']} position={[0, 0.105, 0]} scale={[1, 1, 7 / 9]} />
        <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0, 0.01, 4]} /><meshBasicMaterial color="#c8102e" /></mesh>
        {[[-4.5, 0], [4.5, 0]].map(([x]) => <mesh key={x} position={[x, 0.12, 0]}><boxGeometry args={[0.12, 0.05, 7]} /><meshBasicMaterial color="#c8102e" /></mesh>)}
        {[-3.5, 3.5].map(z => <mesh key={z} position={[0, 0.12, z]}><boxGeometry args={[9, 0.05, 0.12]} /><meshBasicMaterial color="#c8102e" /></mesh>)}
        <ZoneLamps half={3.4} night={night} />
        <ShiftDepot position={[0, 0.1, -1.4]} count={shiftUsers.length} night={night}>
          {shiftUsers.slice(0, 12).map((u, i) => <Person key={u.id} s={s} u={u} me={me} color={deptById(u.deptId).color} position={[-3 + (i % 6) * 1.2, 0, 1.6 + Math.floor(i / 6) * 1.1]} scale={0.8} />)}
        </ShiftDepot>
      </group>; })()}
      {obsVariant && view.kind !== 'lookout' && (() => {
        const all = s.users.filter(u => u.role === 'observer' && u.status === 'approved'); const here = all.filter(u => !s.inMeeting.includes(u.id));
        const on = here.filter(u => isOnline(s, u.id, mNow)).slice(0, 8), off = here.filter(u => !on.includes(u)).slice(0, 12);
        const who = (list: User[], spot: (i: number) => [number, number, number]) => list.map((u, i) => <Person key={u.id} s={s} u={u} me={me} color="#14b8a6" position={spot(i)} />);
        return <ObserverZone variant={obsVariant} position={OBS_POS} night={night} online={on.length} total={all.length} onClick={() => onView({ kind: 'observer' })}
          up={who(on, i => deckSpot(obsVariant, i, on.length))} down={who(off, i => groundSpot(i, off.length))} />; })()}
      <ThankYouGarden position={THANKS_POS} night={night} demoFlight={new URLSearchParams(location.search).has('tyfly')} list={farewells} onClick={() => onView({ kind: 'thanks' })} />
      {hunt && <HiddenPallet position={hunt.pos} onFind={onFind} />}
      <Festive festival={festivalOf(now)} plaza={PLAZA} onSanta={onSanta} />
      <Preload all />{/* v0.29.2: compile shaders + upload textures once at start, so the first pans don't stutter */}
      <MapControls makeDefault maxPolarAngle={1.3} minDistance={8} maxDistance={110} enableDamping />
      <CameraRig view={view} />
    </Canvas>
  );
}
