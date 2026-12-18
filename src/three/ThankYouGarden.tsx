import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group, Sprite } from 'three';
import { deptById } from '../game/catalog';
import { FONT, makeTexture } from './labels';
import { StreetLamp } from './Lights';

/** PROPOSAL (Dew 2026-12-18): a cheerful "thanks for the journey" station at the far right of the map.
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

export function ThankYouGarden({ position, list, night }: { position: [number, number, number]; list: Farewell[]; night: boolean }) {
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
  return <group position={position} rotation={[0, -0.35, 0]}>
    {/* bright paved plaza with a cyan edge */}
    <mesh position={[0, 0, 0]}><cylinderGeometry args={[6.6, 6.9, 0.3, 40]} /><meshStandardMaterial color="#e7dcc8" /></mesh>
    <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[6.3, 6.6, 64]} /><meshBasicMaterial color="#22d3ee" transparent opacity={night ? 0.9 : 0.7} toneMapped={false} /></mesh>
    {/* runway-style dashes leading in from the city side */}
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0, 0.17, 6 - i * 1.1]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.25, 0.7]} /><meshBasicMaterial color="#f59e0b" /></mesh>)}
    {/* the Wall of Thanks */}
    <group position={[0, 0.15, -2.6]}>
      {[-boardW / 2, boardW / 2].map(x => <mesh key={x} position={[x, (boardH + 0.6) / 2, 0]}><boxGeometry args={[0.22, boardH + 0.6, 0.22]} /><meshStandardMaterial color="#334155" /></mesh>)}
      <mesh position={[0, 0.6 + boardH / 2, -0.06]}><boxGeometry args={[boardW, boardH, 0.12]} /><meshStandardMaterial color="#1e3a8a" /></mesh>
      <mesh position={[0, 0.6 + boardH + 0.12, 0]}><boxGeometry args={[boardW + 0.3, 0.2, 0.3]} /><meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={night ? 0.8 : 0.2} /></mesh>
      {list.map((f, i) => <NameCard key={f.id} f={f} position={[(i % cols - (cols - 1) / 2) * 1.9, 0.6 + boardH - 0.25 - 0.62 - Math.floor(i / cols) * 1.25, 0.02]} />)}
      {/* empty slots wait for the next names */}
      {Array.from({ length: rowsN * cols - list.length }, (_, k) => { const i = list.length + k; return <mesh key={'e' + i} position={[(i % cols - (cols - 1) / 2) * 1.9, 0.6 + boardH - 0.25 - 0.62 - Math.floor(i / cols) * 1.25, 0.01]}><planeGeometry args={[1.58, 0.99]} /><meshBasicMaterial color="#3b5bb5" transparent opacity={0.5} /></mesh>; })}
      {night && <pointLight position={[0, 2.5, 2.5]} intensity={20} distance={9} color="#fde68a" />}
    </group>
    {/* gate arch with the THANK YOU sign, behind the wall */}
    {[-4.2, 4.2].map(x => <mesh key={x} position={[x, 2.6, -4.8]}><cylinderGeometry args={[0.24, 0.28, 5.2, 12]} /><meshStandardMaterial color="#f8fafc" /></mesh>)}
    <sprite ref={signRef} position={[0, 5.2, -4.6]} scale={[6.6, 6.6 * im.height / im.width, 1]}><spriteMaterial map={sign} toneMapped={false} /></sprite>
    <Bunting from={[-4.2, 4.9, -4.8]} to={[-6, 2.6, 0.5]} /><Bunting from={[4.2, 4.9, -4.8]} to={[6, 2.6, 0.5]} />
    {[[-6, 0.5], [6, 0.5]].map(([x, z]) => <mesh key={x} position={[x, 1.4, z]}><cylinderGeometry args={[0.06, 0.06, 2.6]} /><meshStandardMaterial color="#f8fafc" /></mesh>)}
    <Balloons position={[-5, 0.15, -2.6]} phase={0} /><Balloons position={[5, 0.15, -2.6]} phase={2} /><Balloons position={[-3.4, 0.15, 3.2]} phase={4} />
    <SignPost position={[3, 0.15, 1.2]} />
    {[[-5.2, 3.6], [5.2, 3.6]].map(([x, z]) => <StreetLamp key={x} night={night} position={[x, 0.15, z]} h={2.4} />)}
  </group>;
}
