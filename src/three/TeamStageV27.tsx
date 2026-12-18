/** v0.27 (Dew 2026-12-18): what a team's zone gains at stages 11–16 (team Lv51–80), on top of the stage-10 house. */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';

const PI = Math.PI;

/** Stage 11: flower hedges along the zone's side and back edges. */
function Hedges({ half, color }: { half: number; color: string }) {
  // just outside the platform so they never cover a decoration cell
  const e = half + 0.75, len = half * 2 + 1.2; const blooms = ['#f472b6', '#facc15', color, '#f8fafc'];
  const rows: { p: [number, number, number]; r: number }[] = [
    { p: [0, -0.2, -e], r: 0 }, { p: [-e, -0.2, 0.6], r: PI / 2 }, { p: [e, -0.2, 0.6], r: PI / 2 },
  ];
  return <group>{rows.map((w, k) => <group key={k} position={w.p} rotation={[0, w.r, 0]}>
    <mesh position={[0, 0.28, 0]}><boxGeometry args={[k ? len - 1.2 : len, 0.32, 0.3]} /><meshStandardMaterial color="#166534" roughness={0.9} /></mesh>
    {Array.from({ length: Math.floor((k ? len - 1.2 : len) / 0.6) }, (_, i) => <mesh key={i} position={[-(k ? len - 1.2 : len) / 2 + 0.3 + i * 0.6, 0.47, 0]}><sphereGeometry args={[0.07, 6, 5]} /><meshStandardMaterial color={blooms[(i + k) % blooms.length]} emissive={blooms[(i + k) % blooms.length]} emissiveIntensity={0.15} /></mesh>)}
  </group>)}</group>;
}

/** Stage 12: golden gate arch at the front edge of the zone. */
function GoldGate({ half, color }: { half: number; color: string }) {
  const gold = <meshStandardMaterial color="#fbbf24" metalness={0.5} roughness={0.3} emissive="#d97706" emissiveIntensity={0.4} />;
  return <group position={[0, -0.2, half + 0.8]}>
    {[-1.6, 1.6].map(x => <group key={x} position={[x, 0, 0]}><mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.12, 0.15, 2.2, 12]} />{gold}</mesh><mesh position={[0, 2.28, 0]}><sphereGeometry args={[0.18, 12, 10]} />{gold}</mesh></group>)}
    <mesh position={[0, 2.25, 0]} rotation={[0, 0, 0]}><torusGeometry args={[1.6, 0.09, 8, 28, PI]} />{gold}</mesh>
    <mesh position={[0, 2.1, 0.02]}><boxGeometry args={[1.6, 0.34, 0.06]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} /></mesh>
  </group>;
}

/** Stage 13: glowing paving along the rim of the 15×15 zone. */
function GlowRim({ half, color }: { half: number; color: string }) {
  return <mesh position={[0, 0.115, 0]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[half * 1.414 - 0.25, half * 1.414 + 0.05, 4, 1, PI / 4]} /><meshBasicMaterial color={color} transparent opacity={0.55} toneMapped={false} /></mesh>;
}

/** Stage 14: two searchlights at the back corners sweeping the sky (stronger at night). */
function Searchlights({ half, color, night }: { half: number; color: string; night: boolean }) {
  const a = useRef<Group>(null); const b = useRef<Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime; if (a.current) a.current.rotation.z = 0.35 + Math.sin(t * 0.6) * 0.3; if (b.current) b.current.rotation.z = -0.35 - Math.sin(t * 0.6 + 1.5) * 0.3; });
  return <group>{[[-1, a], [1, b]].map(([k, ref]: any) => <group key={k} position={[k * (half + 1.1), -0.2, -half - 1.1]}>
    <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.25, 0.3, 0.5, 12]} /><meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} /></mesh>
    <group ref={ref} position={[0, 0.5, 0]}><mesh position={[0, 6, 0]}><cylinderGeometry args={[0.9, 0.12, 12, 16, 1, true]} /><meshBasicMaterial color={color} transparent opacity={night ? 0.22 : 0.08} depthWrite={false} side={2} toneMapped={false} /></mesh></group>
  </group>)}</group>;
}

/** Stage 15: translucent hologram ring orbiting above the house. */
function HoloRing({ y, color }: { y: number; color: string }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 0.5; g.current.rotation.x = 0.25 + Math.sin(clock.elapsedTime * 0.7) * 0.1; } });
  return <group ref={g} position={[0, y, -1.5]}>
    <mesh rotation={[PI / 2, 0, 0]}><torusGeometry args={[2.2, 0.05, 8, 48]} /><meshBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} /></mesh>
    <mesh rotation={[PI / 2, 0, 0]}><torusGeometry args={[1.9, 0.02, 6, 48]} /><meshBasicMaterial color="#e0f2fe" transparent opacity={0.7} toneMapped={false} /></mesh>
    {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2; return <mesh key={i} position={[Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2]}><octahedronGeometry args={[0.12]} /><meshBasicMaterial color="#fde68a" toneMapped={false} /></mesh>; })}
  </group>;
}

/** Stage 16: diamond crown (replaces the gold crown) with orbiting sparkles. */
export function DiamondCrown({ y, color }: { y: number; color: string }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 0.8; g.current.position.y = y + Math.sin(clock.elapsedTime * 1.5) * 0.2; } });
  const gem = <meshStandardMaterial color="#e0f2fe" metalness={0.3} roughness={0.05} emissive="#7dd3fc" emissiveIntensity={0.9} transparent opacity={0.9} />;
  return <group ref={g} position={[0, y, -1.5]}>
    <mesh><cylinderGeometry args={[0.75, 0.62, 0.42, 12, 1, true]} /><meshStandardMaterial color="#f1f5f9" metalness={1} roughness={0.15} emissive="#94a3b8" emissiveIntensity={0.4} side={2} /></mesh>
    {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.7, 0.5, Math.sin(a) * 0.7]}><octahedronGeometry args={[0.17]} />{gem}</mesh>; })}
    <mesh position={[0, 0.85, 0]}><octahedronGeometry args={[0.3]} />{gem}</mesh>
    <mesh position={[0, 0, 0.7]}><sphereGeometry args={[0.11, 8, 6]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} /></mesh>
    {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * PI * 2; return <mesh key={'s' + i} position={[Math.cos(a) * 1.3, 0.3 + (i % 2) * 0.4, Math.sin(a) * 1.3]}><octahedronGeometry args={[0.06]} /><meshBasicMaterial color="#fef9c3" toneMapped={false} /></mesh>; })}
  </group>;
}

export function TeamStageV27({ st, half, color, night, roofTop }: { st: number; half: number; color: string; night: boolean; roofTop: number }) {
  if (st < 11) return null;
  return <group>
    <Hedges half={half} color={color} />
    {st >= 12 && <GoldGate half={half} color={color} />}
    {st >= 13 && <GlowRim half={half} color={color} />}
    {st >= 14 && <Searchlights half={half} color={color} night={night} />}
    {st >= 15 && <HoloRing y={roofTop + 1.6} color={color} />}
  </group>;
}
