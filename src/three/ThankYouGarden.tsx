import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import { AdditiveBlending, Group, Sprite } from 'three';
import { deptById } from '../game/catalog';
import { FONT, makeTexture } from './labels';
import { StreetLamp } from './Lights';
import { AvatarMesh } from './AvatarMesh';
import type { Avatar } from '../game/economy';
import { getOffset } from '../ui/hooks';

/** v0.27 (Dew 2026-12-18): a cheerful "thanks for the journey" station at the far right of the map.
 *  Dew: it must feel like a send-off to a new journey, never a memorial: one big board of name cards, balloons, bunting, no flower beds. */
export interface Farewell { id: string; name: string; gameName: string; deptId: Parameters<typeof deptById>[0]; from: string; to: string }

const BRIGHT = ['#22d3ee', '#fbbf24', '#a78bfa', '#34d399', '#fb7185', '#60a5fa'];

function cardTexture(f: Farewell) {
  const d = deptById(f.deptId);
  return makeTexture(480, 300, c => {
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, 0, 480, 300, 28); c.fill();
    c.fillStyle = d.color; c.beginPath(); c.roundRect(0, 0, 480, 64, [28, 28, 0, 0]); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 30px ${FONT}`; c.fillStyle = '#0b1230'; c.fillText(`✈️ ${d.nameTh}`, 240, 34);
    c.font = `800 62px ${FONT}`; c.fillStyle = '#0f172a'; c.fillText(f.gameName, 240, 120);
    c.font = `600 30px ${FONT}`; c.fillStyle = '#475569'; c.fillText(f.name, 240, 175);
    c.font = `700 28px ${FONT}`; c.fillStyle = '#0369a1'; c.fillText(`ร่วมทาง ${f.from} – ${f.to}`, 240, 222);
    c.font = `700 28px ${FONT}`; c.fillStyle = '#16a34a'; c.fillText('🚀 ขอให้ก้าวต่อไปอย่างสดใส', 240, 266);
  });
}

function NameCard({ f, position }: { f: Farewell; position: [number, number, number] }) {
  const tex = useMemo(() => cardTexture(f), [f]);
  return <group position={position}>
    <mesh position={[0, 0, -0.02]}><boxGeometry args={[1.66, 1.06, 0.04]} /><meshStandardMaterial color={deptById(f.deptId).color} /></mesh>
    <mesh position={[0, 0, 0.01]}><planeGeometry args={[1.58, 0.99]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
  </group>;
}

function Balloons({ position, phase }: { position: [number, number, number]; phase: number }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.position.y = Math.sin(clock.elapsedTime * 1.2 + phase) * 0.12; g.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + phase) * 0.06; } });
  return <group position={position}>
    <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.3, 0.4, 0.3]} /><meshStandardMaterial color="#64748b" /></mesh>
    <group ref={g}>{[[0, 2.6, 0], [0.4, 2.3, 0.15], [-0.38, 2.35, -0.1]].map(([x, y, z], i) => <group key={i}>
      <mesh position={[x / 2, (y + 0.4) / 2, z / 2]} rotation={[0, 0, -x * 0.25]}><cylinderGeometry args={[0.008, 0.008, y - 0.4]} /><meshBasicMaterial color="#e2e8f0" /></mesh>
      <mesh position={[x, y, z]} scale={[1, 1.18, 1]}><sphereGeometry args={[0.28, 16, 12]} /><meshStandardMaterial color={BRIGHT[(i + phase) % BRIGHT.length]} roughness={0.25} metalness={0.1} /></mesh>
    </group>)}</group>
  </group>;
}

/** Triangle bunting flags strung between two points. */
function Bunting({ from, to, sag = 0.4 }: { from: [number, number, number]; to: [number, number, number]; sag?: number }) {
  const n = 12;
  return <group>{Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; const x = from[0] + (to[0] - from[0]) * t, z = from[2] + (to[2] - from[2]) * t, y = from[1] + (to[1] - from[1]) * t - Math.sin(Math.PI * t) * sag;
    return <mesh key={i} position={[x, y - 0.14, z]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.14, 0.3, 3]} /><meshStandardMaterial color={BRIGHT[i % BRIGHT.length]} /></mesh>; })}</group>;
}

function SignPost({ position }: { position: [number, number, number] }) {
  const a = useMemo(() => makeTexture(420, 110, c => { c.fillStyle = '#0ea5e9'; c.beginPath(); c.moveTo(0, 0); c.lineTo(360, 0); c.lineTo(420, 55); c.lineTo(360, 110); c.lineTo(0, 110); c.fill(); c.font = `800 44px ${FONT}`; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText('ก้าวต่อไป 🚀', 24, 58); }), []);
  const b = useMemo(() => makeTexture(420, 110, c => { c.fillStyle = '#f59e0b'; c.beginPath(); c.moveTo(60, 0); c.lineTo(420, 0); c.lineTo(420, 110); c.lineTo(60, 110); c.lineTo(0, 55); c.fill(); c.font = `800 44px ${FONT}`; c.fillStyle = '#1c1917'; c.textBaseline = 'middle'; c.textAlign = 'right'; c.fillText('HAVI Solution', 396, 58); }), []);
  return <group position={position}>
    <mesh position={[0, 1.3, 0]}><cylinderGeometry args={[0.07, 0.08, 2.6, 10]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
    <mesh position={[0.55, 2.2, 0.05]}><planeGeometry args={[1.3, 0.34]} /><meshBasicMaterial map={a} transparent toneMapped={false} side={2} /></mesh>
    <mesh position={[-0.55, 1.75, 0.05]}><planeGeometry args={[1.3, 0.34]} /><meshBasicMaterial map={b} transparent toneMapped={false} side={2} /></mesh>
  </group>;
}


/** Dew 2026-12-18: every hour on the hour the "Thank-you flight" taxis down the runway and flies off over the edge of the map.
 *  Just a gimmick: the riders are random made-up characters, a new mix each hour (never the people on the board). Back on its stand 2 minutes later. */
export const FLIGHT_SECONDS = 42;
const ease = (t: number) => t * t * (3 - 2 * t);
function flightPose(t: number): { x: number; y: number; z: number; pitch: number; roll: number; prop: number; show: boolean } {
  const park = { x: -2.6, y: 0.15, z: 4.9, pitch: 0, roll: 0, prop: 0, show: true };
  if (t < 0 || t > 120) return park;
  if (t < 6) return { ...park, prop: t / 6 }; // engine start, passengers wave
  if (t < 13) { const k = (t - 6) / 7; return { ...park, x: park.x + k * k * 7.5, prop: 1 }; } // taxi + accelerate along the runway
  if (t < FLIGHT_SECONDS) { const k = (t - 13) / (FLIGHT_SECONDS - 13); return { x: 4.9 + k * 70, y: 0.15 + ease(Math.min(1, k * 1.6)) * 22, z: 4.9 - k * 14, pitch: 0.28 * Math.sin(Math.min(1, k * 2.2) * Math.PI), roll: Math.sin(k * Math.PI) * 0.25, prop: 1, show: true }; }
  if (t < 110) return { ...park, show: false }; // away
  const k = (t - 110) / 10; return { ...park, y: 0.15 + (1 - ease(k)) * 6, show: true }; // a fresh plane lands softly on the stand
}

const SKINS = ['#f5d0b5', '#e8b996', '#d39b72', '#b97a52', '#8d5a3b'];
const HATS = [undefined, 'cap', 'helmet', 'beanie', undefined, 'cap'];
/** 2–4 random travellers for one flight; the same hour always gives the same crew on every device. */
export function flightCrew(seed: number): { id: string; color: string; avatar: Avatar }[] {
  let x = (seed * 2654435761) % 4294967296; const r = () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const n = 2 + Math.floor(r() * 3);
  return Array.from({ length: n }, (_, i) => { const body = r() < 0.5 ? 'm' : 'f';
    return { id: `crew${seed}-${i}`, color: BRIGHT[Math.floor(r() * BRIGHT.length)], avatar: { body, hair: Math.floor(r() * 8), skin: SKINS[Math.floor(r() * SKINS.length)], hairColor: Math.floor(r() * 6), eyes: Math.floor(r() * 5), mouth: Math.floor(r() * 5), facial: body === 'm' ? Math.floor(r() * 5) : 0, hat: HATS[Math.floor(r() * HATS.length)] } }; });
}

function ThankYouPlane({ demo }: { demo?: boolean }) {
  const [hour, setHour] = useState(() => Math.floor((Date.now() + getOffset()) / 3600000));
  const seats = useMemo(() => flightCrew(hour), [hour]);
  const g = useRef<Group>(null); const prop = useRef<Group>(null); const hand = useRef<Group>(null);
  useFrame((_, dt) => {
    const now = new Date(Date.now() + getOffset());
    const t = demo ? (now.getTime() / 1000) % 130 : now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
    const h = Math.floor(now.getTime() / 3600000); if (h !== hour) setHour(h);
    const p = flightPose(t);
    if (g.current) { g.current.visible = p.show; g.current.position.set(p.x, p.y, p.z); g.current.rotation.set(p.roll, 0, p.pitch); }
    if (prop.current) prop.current.rotation.x += dt * 40 * p.prop;
    if (hand.current) hand.current.children.forEach((c, i) => { c.rotation.x = t < 13 ? Math.sin(now.getTime() / 150 + i) * 0.5 : 0; });
  });
  return <group ref={g} scale={1.3}>
    {/* fuselage (open top so the riders show), nose cone, tail */}
    <mesh rotation={[0, 0, Math.PI / 2]} scale={[0.75, 1, 1]}><capsuleGeometry args={[0.42, 2.4, 8, 16]} /><meshStandardMaterial color="#7c3aed" metalness={0.3} roughness={0.35} /></mesh>
    <mesh position={[0, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.76, 1.01, 1.01]}><cylinderGeometry args={[0.425, 0.425, 0.25, 20, 1, true]} /><meshStandardMaterial color="#f8fafc" side={2} /></mesh>
    {/* open cockpit: a dark slot along the top where the riders sit */}
    <mesh position={[-0.05, 0.3, 0]}><boxGeometry args={[2.3, 0.04, 0.5]} /><meshStandardMaterial color="#1e1b4b" /></mesh>
    <mesh position={[1.15, 0.45, 0]} rotation={[0, 0, -0.5]}><boxGeometry args={[0.04, 0.28, 0.55]} /><meshStandardMaterial color="#bae6fd" transparent opacity={0.6} /></mesh>
    <mesh position={[1.65, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.3, 0.5, 16]} /><meshStandardMaterial color="#f59e0b" /></mesh>
    <group ref={prop} position={[1.92, 0, 0]}>{[0, Math.PI / 2].map(r => <mesh key={r} rotation={[r, 0, 0]}><boxGeometry args={[0.05, 1.1, 0.1]} /><meshStandardMaterial color="#334155" /></mesh>)}</group>
    <mesh position={[0.2, -0.12, 0]}><boxGeometry args={[0.8, 0.08, 3.6]} /><meshStandardMaterial color="#22d3ee" /></mesh>
    {[-1.75, 1.75].map(z => <mesh key={z} position={[0.2, -0.08, z]}><boxGeometry args={[0.82, 0.1, 0.12]} /><meshStandardMaterial color="#f59e0b" /></mesh>)}
    <mesh position={[-1.6, 0.45, 0]}><boxGeometry args={[0.5, 0.75, 0.08]} /><meshStandardMaterial color="#7c3aed" /></mesh>
    <mesh position={[-1.6, 0.12, 0]}><boxGeometry args={[0.4, 0.06, 1.3]} /><meshStandardMaterial color="#22d3ee" /></mesh>
    {/* wheels */}
    {[[0.6, -0.45, 0.5], [0.6, -0.45, -0.5], [-1.3, -0.4, 0]].map(([x, y, z], i) => <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.13, 0.08, 12]} /><meshStandardMaterial color="#1f2937" /></mesh>)}
    {/* riders sit in a row, facing forward (+x), waving before take-off */}
    <group ref={hand}>{seats.map((f, i) => <group key={f.id} position={[0.75 - i * 0.55, 0.3, 0]}>
      <AvatarMesh avatar={f.avatar} color={f.color} position={[0, -0.12, 0]} scale={0.45} rotationY={Math.PI / 2} bob={false} />
    </group>)}</group>
    {/* a "THANK YOU" banner trails behind the plane */}
    <mesh position={[-3.1, 0.1, 0]}><planeGeometry args={[2.2, 0.5]} /><meshBasicMaterial map={BANNER()} toneMapped={false} side={2} /></mesh>
    <mesh position={[-1.95, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.01, 0.01, 0.1]} /><meshBasicMaterial color="#e2e8f0" /></mesh>
  </group>;
}
let bannerTex: ReturnType<typeof makeTexture> | null = null;
const BANNER = () => bannerTex ??= makeTexture(440, 100, c => { c.fillStyle = '#fde68a'; c.fillRect(0, 0, 440, 100); c.font = `900 56px ${FONT}`; c.fillStyle = '#7c3aed'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('THANK YOU ✈️', 220, 54); });

export function ThankYouGarden({ position, list, night, demoFlight, onClick }: { position: [number, number, number]; list: Farewell[]; night: boolean; demoFlight?: boolean; onClick?: () => void }) {
  const signRef = useRef<Sprite>(null);
  const sign = useMemo(() => makeTexture(1100, 300, c => {
    const g = c.createLinearGradient(0, 0, 1100, 0); g.addColorStop(0, '#06b6d4'); g.addColorStop(0.5, '#8b5cf6'); g.addColorStop(1, '#f59e0b');
    c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, 1100, 300, 60); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(14, 14, 1072, 272, 50); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 118px ${FONT}`; c.fillStyle = '#7c3aed'; c.fillText('THANK YOU ✈️', 550, 118);
    c.font = `700 52px ${FONT}`; c.fillStyle = '#0f172a'; c.fillText('ขอบคุณที่ร่วมเดินทางกับ HAVI Solution', 550, 226);
  }), []);
  useFrame(({ clock }) => { if (signRef.current) signRef.current.position.y = 5.2 + Math.sin(clock.elapsedTime * 1.4) * 0.08; });
  // Wall of Thanks: one big board of name cards, 4 per row; the board grows a row at a time
  const cols = 4, rowsN = Math.max(2, Math.ceil(list.length / cols));
  const boardW = cols * 1.9 + 0.5, boardH = rowsN * 1.25 + 0.5;
  const im = sign.image as HTMLCanvasElement;
  return <group position={position} rotation={[0, -0.35, 0]} onClick={e => { e.stopPropagation(); if (e.delta < 8) onClick?.(); }}>
    {/* bright paved plaza with a cyan edge */}
    <mesh position={[0, 0, 0]}><cylinderGeometry args={[6.6, 6.9, 0.3, 40]} /><meshStandardMaterial color="#e7dcc8" /></mesh>
    {night && <mesh position={[0, 0.158, 1]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[5.2, 40]} /><meshBasicMaterial color="#fde68a" transparent opacity={0.16} blending={AdditiveBlending} depthWrite={false} /></mesh>}{/* v0.29.2: warm glow instead of a real light */}
    <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[6.3, 6.6, 64]} /><meshBasicMaterial color="#22d3ee" transparent opacity={night ? 0.9 : 0.7} toneMapped={false} /></mesh>
    {/* the Wall of Thanks */}
    <group position={[0, 0.15, -2.6]}>
      {[-boardW / 2, boardW / 2].map(x => <mesh key={x} position={[x, (boardH + 0.6) / 2, 0]}><boxGeometry args={[0.22, boardH + 0.6, 0.22]} /><meshStandardMaterial color="#334155" /></mesh>)}
      <mesh position={[0, 0.6 + boardH / 2, -0.06]}><boxGeometry args={[boardW, boardH, 0.12]} /><meshStandardMaterial color="#1e3a8a" /></mesh>
      <mesh position={[0, 0.6 + boardH + 0.12, 0]}><boxGeometry args={[boardW + 0.3, 0.2, 0.3]} /><meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={night ? 0.8 : 0.2} /></mesh>
      {list.map((f, i) => <NameCard key={f.id} f={f} position={[(i % cols - (cols - 1) / 2) * 1.9, 0.6 + boardH - 0.25 - 0.62 - Math.floor(i / cols) * 1.25, 0.02]} />)}
      {/* empty slots wait for the next names */}
      {Array.from({ length: rowsN * cols - list.length }, (_, k) => { const i = list.length + k; return <mesh key={'e' + i} position={[(i % cols - (cols - 1) / 2) * 1.9, 0.6 + boardH - 0.25 - 0.62 - Math.floor(i / cols) * 1.25, 0.01]}><planeGeometry args={[1.58, 0.99]} /><meshBasicMaterial color="#3b5bb5" transparent opacity={0.5} /></mesh>; })}
    </group>
    {/* gate arch with the THANK YOU sign, behind the wall */}
    {[-4.2, 4.2].map(x => <mesh key={x} position={[x, 2.6, -4.8]}><cylinderGeometry args={[0.24, 0.28, 5.2, 12]} /><meshStandardMaterial color="#f8fafc" /></mesh>)}
    <sprite ref={signRef} position={[0, 5.2, -4.6]} scale={[6.6, 6.6 * im.height / im.width, 1]}><spriteMaterial map={sign} toneMapped={false} /></sprite>
    <Bunting from={[-4.2, 4.9, -4.8]} to={[-6, 2.6, 0.5]} /><Bunting from={[4.2, 4.9, -4.8]} to={[6, 2.6, 0.5]} />
    {[[-6, 0.5], [6, 0.5]].map(([x, z]) => <mesh key={x} position={[x, 1.4, z]}><cylinderGeometry args={[0.06, 0.06, 2.6]} /><meshStandardMaterial color="#f8fafc" /></mesh>)}
    <Balloons position={[-5, 0.15, -2.6]} phase={0} /><Balloons position={[5, 0.15, -2.6]} phase={2} /><Balloons position={[-5.4, 0.15, 2.6]} phase={4} />
    <SignPost position={[3, 0.15, 1.2]} />
    {/* plane stand + runway east toward the edge of the map */}
    <mesh position={[1.5, 0.16, 4.9]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[9.5, 1.6]} /><meshStandardMaterial color="#475569" /></mesh>
    {Array.from({ length: 6 }, (_, i) => <mesh key={'r' + i} position={[-2 + i * 1.5, 0.17, 4.9]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.7, 0.12]} /><meshBasicMaterial color="#f8fafc" /></mesh>)}
    <ThankYouPlane demo={demoFlight} />
    {[[-5.6, 2.2], [5.6, 2.2]].map(([x, z]) => <StreetLamp key={x} night={night} position={[x, 0.15, z]} h={2.4} />)}
  </group>;
}
