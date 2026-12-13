import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { DecorationV20 } from './DecorV20';

const M = ({ c, e = 0, m = 0, r = 0.7 }: { c: string; e?: number; m?: number; r?: number }) =>
  <meshStandardMaterial color={c} emissive={e ? c : '#000'} emissiveIntensity={e} metalness={m} roughness={r} />;

function Spin({ speed = 1, axis = 'y', children, position }: { speed?: number; axis?: 'y' | 'z'; children: React.ReactNode; position?: [number, number, number] }) {
  const g = useRef<Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation[axis] += dt * speed; });
  return <group ref={g} position={position}>{children}</group>;
}
function Bob({ amp = 0.25, children, position }: { amp?: number; children: React.ReactNode; position?: [number, number, number] }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = (position?.[1] ?? 0) + Math.sin(clock.elapsedTime * 1.2) * amp; });
  return <group ref={g} position={position}>{children}</group>;
}

/** Boxes sliding along a conveyor belt. */
function Belt() {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (!g.current) return; g.current.children.forEach((c, i) => { c.position.x = ((clock.elapsedTime * 0.4 + i / 3) % 1) * 1.7 - 0.85; }); });
  return <group ref={g}>{[0, 1, 2].map(i => <mesh key={i} position={[0, 0.62, 0]}><boxGeometry args={[0.26, 0.22, 0.3]} /><meshStandardMaterial color="#d6a565" /></mesh>)}</group>;
}
/** An AGV robot cart driving a loop with a box on top. */
function Orbit() {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (!g.current) return; const a = clock.elapsedTime * 0.8; g.current.position.set(Math.cos(a) * 0.58, 0, Math.sin(a) * 0.58); g.current.rotation.y = -a; });
  return <group ref={g}><mesh position={[0, 0.1, 0]}><boxGeometry args={[0.3, 0.12, 0.4]} /><meshStandardMaterial color="#f97316" /></mesh>
    <mesh position={[0, 0.17, 0.2]}><boxGeometry args={[0.2, 0.03, 0.02]} /><meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2} /></mesh>
    <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.24, 0.2, 0.28]} /><meshStandardMaterial color="#d6a565" /></mesh></group>;
}

/** Zone decoration meshes. Kinds unlock by zone level (see DECORATIONS in catalog). */
export function Decoration({ id, color, position }: { id: string; color: string; position: [number, number, number] }) {
  switch (id) {
    case 'flowers': return <group position={position}><mesh position={[0, 0.1, 0]}><boxGeometry args={[0.9, 0.2, 0.5]} /><M c="#78350f" /></mesh>
      {[-0.3, 0, 0.3].map((x, i) => <mesh key={x} position={[x, 0.3, 0]}><sphereGeometry args={[0.13, 8, 6]} /><M c={['#f472b6', '#facc15', '#f87171'][i]} e={0.2} /></mesh>)}</group>;
    case 'tree': return <group position={position}><mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.08, 0.1, 0.6]} /><M c="#78350f" /></mesh><mesh position={[0, 0.9, 0]}><coneGeometry args={[0.45, 1, 8]} /><M c="#16a34a" /></mesh></group>;
    case 'bench': return <group position={position}><mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.08, 0.35]} /><M c="#a16207" /></mesh><mesh position={[0, 0.5, -0.15]}><boxGeometry args={[0.9, 0.3, 0.06]} /><M c="#a16207" /></mesh>
      {[-0.38, 0.38].map(x => <mesh key={x} position={[x, 0.15, 0]}><boxGeometry args={[0.06, 0.3, 0.3]} /><M c="#334155" /></mesh>)}</group>;
    case 'lamp': return <group position={position}><mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.04, 0.05, 1.4]} /><M c="#334155" /></mesh><mesh position={[0, 1.45, 0]}><sphereGeometry args={[0.16]} /><M c={color} e={2} /></mesh></group>;
    case 'flag': return <group position={position}><mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.03, 0.03, 1.8]} /><M c="#e2e8f0" /></mesh><mesh position={[0.35, 1.55, 0]}><boxGeometry args={[0.7, 0.45, 0.02]} /><M c={color} e={0.4} /></mesh></group>;
    case 'pallets': return <group position={position}>{[0, 1, 2].map(i => <group key={i} position={[0, 0.08 + i * 0.17, 0]} rotation={[0, i * 0.15, 0]}>
      <mesh><boxGeometry args={[0.8, 0.05, 0.8]} /><M c="#b45309" /></mesh><mesh position={[0, -0.06, 0]}><boxGeometry args={[0.7, 0.08, 0.7]} /><M c="#92400e" /></mesh></group>)}
      <mesh position={[0, 0.65, 0]}><boxGeometry args={[0.6, 0.3, 0.6]} /><M c="#1d4ed8" /></mesh></group>;
    case 'kiosk': return <group position={position}><mesh position={[0, 0.4, 0]}><boxGeometry args={[0.9, 0.8, 0.6]} /><M c="#fef3c7" /></mesh>
      <mesh position={[0, 0.95, 0.1]} rotation={[0.25, 0, 0]}><boxGeometry args={[1.1, 0.06, 0.9]} /><M c={color} e={0.3} /></mesh>
      <mesh position={[0, 0.55, 0.31]}><planeGeometry args={[0.6, 0.25]} /><meshBasicMaterial color="#7c2d12" /></mesh>
      <mesh position={[0.3, 0.88, 0]}><cylinderGeometry args={[0.07, 0.05, 0.14, 10]} /><M c="#fff" /></mesh></group>;
    case 'forklift': return <group position={position}><mesh position={[0, 0.3, 0]}><boxGeometry args={[0.5, 0.4, 0.8]} /><M c="#facc15" /></mesh><mesh position={[0, 0.7, -0.1]}><boxGeometry args={[0.45, 0.4, 0.4]} /><M c="#1e293b" /></mesh><mesh position={[0, 0.5, 0.5]}><boxGeometry args={[0.4, 0.9, 0.05]} /><M c="#64748b" /></mesh></group>;
    case 'arch': return <group position={position}><mesh position={[0, 0.05, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.7, 0.09, 8, 24, Math.PI]} /><M c="#16a34a" /></mesh>
      {Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return <mesh key={i} position={[Math.cos(a) * 0.7, Math.sin(a) * 0.7 + 0.05, 0.05]}><sphereGeometry args={[0.1, 8, 6]} /><M c={i % 2 ? '#f9a8d4' : '#fde047'} e={0.3} /></mesh>; })}</group>;
    case 'neon': return <group position={position}>{[-0.45, 0.45].map(x => <mesh key={x} position={[x, 0.6, 0]}><cylinderGeometry args={[0.04, 0.04, 1.2]} /><M c="#334155" /></mesh>)}
      <mesh position={[0, 1.25, 0]}><boxGeometry args={[1.1, 0.45, 0.08]} /><M c="#0f172a" /></mesh>
      <mesh position={[0, 1.25, 0.05]}><torusGeometry args={[0.15, 0.03, 6, 20]} /><M c={color} e={3} /></mesh>
      {[-0.35, 0.35].map(x => <mesh key={x} position={[x, 1.25, 0.05]}><boxGeometry args={[0.2, 0.06, 0.02]} /><M c="#f472b6" e={3} /></mesh>)}</group>;
    case 'fountain': return <group position={position}><mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.7, 0.8, 0.3, 16]} /><M c="#cbd5e1" /></mesh><mesh position={[0, 0.32, 0]}><cylinderGeometry args={[0.6, 0.6, 0.05, 16]} /><M c="#38bdf8" e={0.8} /></mesh><mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.05, 0.12, 0.8]} /><meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" transparent opacity={0.7} /></mesh></group>;
    case 'solar': return <group position={position}>{[-0.32, 0.32].map(x => <group key={x} position={[x, 0.45, 0]} rotation={[-0.6, 0, 0]}>
      <mesh><boxGeometry args={[0.55, 0.04, 0.8]} /><M c="#1e3a8a" m={0.6} r={0.2} /></mesh><mesh position={[0, 0.025, 0]}><boxGeometry args={[0.02, 0.01, 0.8]} /><M c="#cbd5e1" /></mesh></group>)}
      <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.08, 0.4, 0.08]} /><M c="#64748b" /></mesh></group>;
    case 'drone': return <group position={position}><mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.6, 0.6, 0.1, 6]} /><M c="#1e293b" /></mesh>
      <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.35, 0.45, 6]} /><meshBasicMaterial color={color} /></mesh>
      <Bob amp={0.2} position={[0, 1.2, 0]}><mesh><boxGeometry args={[0.3, 0.1, 0.3]} /><M c="#f8fafc" /></mesh>
        {[[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].map(([x, z]) => <Spin key={`${x}${z}`} speed={25} position={[x, 0.08, z]}><mesh><boxGeometry args={[0.28, 0.01, 0.04]} /><M c={color} e={1} /></mesh></Spin>)}</Bob></group>;
    case 'truck': return <group position={position} rotation={[0, Math.PI / 2, 0]}><mesh position={[-0.2, 0.55, 0]}><boxGeometry args={[1.3, 0.8, 0.7]} /><M c="#f8fafc" /></mesh>
      <mesh position={[-0.2, 0.55, 0.36]}><planeGeometry args={[1.1, 0.4]} /><meshBasicMaterial color={color} /></mesh>
      <mesh position={[0.65, 0.42, 0]}><boxGeometry args={[0.45, 0.55, 0.68]} /><M c="#dc2626" /></mesh>
      {[-0.6, 0.1, 0.65].map(x => [-0.36, 0.36].map(z => <mesh key={`${x}${z}`} position={[x, 0.15, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.15, 0.15, 0.1, 12]} /><M c="#111827" /></mesh>))}</group>;
    case 'statue': return <group position={position}><mesh position={[0, 0.25, 0]}><boxGeometry args={[0.8, 0.5, 0.8]} /><M c="#e2e8f0" /></mesh><mesh position={[0, 1, 0]}><capsuleGeometry args={[0.22, 0.6]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} emissive="#b45309" emissiveIntensity={0.3} /></mesh></group>;
    case 'balloon': return <group position={position}><Bob amp={0.4} position={[0, 3.2, 0]}>
      <mesh scale={[1, 1.2, 1]}><sphereGeometry args={[0.8, 16, 12]} /><M c={color} e={0.25} /></mesh>
      <mesh position={[0, 0.2, 0]} scale={[1.01, 0.25, 1.01]}><sphereGeometry args={[0.8, 16, 8]} /><M c="#fde047" /></mesh>
      <mesh position={[0, -1.35, 0]}><boxGeometry args={[0.35, 0.25, 0.35]} /><M c="#92400e" /></mesh>
      {[[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, -1.05, z]}><cylinderGeometry args={[0.01, 0.01, 0.5]} /><M c="#475569" /></mesh>)}</Bob></group>;
    case 'trophy': return <group position={position}><mesh position={[0, 0.2, 0]}><boxGeometry args={[0.7, 0.4, 0.7]} /><M c="#1f2937" /></mesh>
      <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.08, 0.2, 0.4, 12]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} /></mesh>
      <mesh position={[0, 1.15, 0]}><cylinderGeometry args={[0.45, 0.15, 0.7, 16, 1, true]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.15} emissive="#b45309" emissiveIntensity={0.4} side={2} /></mesh>
      {[-0.5, 0.5].map(x => <mesh key={x} position={[x, 1.2, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.15, 0.04, 6, 12]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} /></mesh>)}</group>;
    case 'ferris': return <group position={position}>{[-0.25, 0.25].map(z => <group key={z}>
      <mesh position={[-0.5, 0.9, z]} rotation={[0, 0, -0.45]}><boxGeometry args={[0.08, 2, 0.08]} /><M c="#64748b" /></mesh>
      <mesh position={[0.5, 0.9, z]} rotation={[0, 0, 0.45]}><boxGeometry args={[0.08, 2, 0.08]} /><M c="#64748b" /></mesh></group>)}
      <Spin speed={0.4} axis="z" position={[0, 1.8, 0]}><mesh><torusGeometry args={[1.3, 0.05, 6, 32]} /><M c={color} e={1.2} /></mesh>
        {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <group key={i}>
          <mesh rotation={[0, 0, a]}><boxGeometry args={[2.6, 0.03, 0.03]} /><M c="#e2e8f0" /></mesh>
          <mesh position={[Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0]}><boxGeometry args={[0.25, 0.25, 0.3]} /><M c={['#f472b6', '#facc15', '#38bdf8', '#4ade80'][i % 4]} e={0.4} /></mesh></group>; })}</Spin></group>;
    case 'gazebo': return <group position={position}><mesh position={[0, 0.08, 0]}><cylinderGeometry args={[1.1, 1.15, 0.16, 8]} /><M c="#e2e8f0" /></mesh>
      {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.9, 0.75, Math.sin(a) * 0.9]}><cylinderGeometry args={[0.05, 0.05, 1.3]} /><M c="#f8fafc" /></mesh>; })}
      <mesh position={[0, 1.65, 0]}><coneGeometry args={[1.3, 0.8, 8]} /><M c={color} e={0.2} /></mesh>
      <mesh position={[0, 2.1, 0]}><sphereGeometry args={[0.1, 8, 6]} /><M c="#fbbf24" e={0.6} /></mesh>
      <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.3, 0.3, 0.05, 12]} /><M c="#a16207" /></mesh></group>;
    case 'windmill': return <group position={position}><mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.3, 0.55, 2.4, 8]} /><M c="#f8fafc" /></mesh>
      <mesh position={[0, 2.6, 0]}><coneGeometry args={[0.42, 0.6, 8]} /><M c={color} /></mesh>
      <mesh position={[0, 0.35, 0.5]}><boxGeometry args={[0.3, 0.5, 0.05]} /><M c="#7c2d12" /></mesh>
      <Spin speed={1.2} axis="z" position={[0, 2.2, 0.42]}>{[0, 1, 2, 3].map(i => <mesh key={i} rotation={[0, 0, (i * Math.PI) / 2]} position={[Math.cos((i * Math.PI) / 2) * 0.6, Math.sin((i * Math.PI) / 2) * 0.6, 0]}><boxGeometry args={[1.2, 0.22, 0.03]} /><M c="#fef3c7" /></mesh>)}
        <mesh><sphereGeometry args={[0.1, 8, 6]} /><M c="#334155" /></mesh></Spin></group>;
    case 'rocket': return <group position={position}>{[0, 1, 2].map(i => { const a = (i / 3) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.45, 0.35, Math.sin(a) * 0.45]} rotation={[0, -a, 0]}><boxGeometry args={[0.05, 0.7, 0.45]} /><M c="#dc2626" /></mesh>; })}
      <mesh position={[0, 1.5, 0]}><cylinderGeometry args={[0.38, 0.42, 2.2, 16]} /><M c="#f8fafc" m={0.4} r={0.3} /></mesh>
      <mesh position={[0, 3, 0]}><coneGeometry args={[0.38, 0.8, 16]} /><M c={color} e={0.3} /></mesh>
      <mesh position={[0, 1.9, 0.39]}><circleGeometry args={[0.15, 16]} /><M c="#38bdf8" e={0.5} /></mesh>
      <Bob amp={0.08} position={[0, 0.3, 0]}><mesh rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.28, 0.6, 12]} /><meshBasicMaterial color="#fb923c" transparent opacity={0.85} /></mesh></Bob></group>;
    // ── v0.19 additions ──
    case 'cones': return <group position={position}>{[[-0.25, -0.2], [0.25, -0.2], [0, 0.25]].map(([x, z]) => <group key={`${x}${z}`} position={[x, 0, z]}>
      <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.3, 0.05, 0.3]} /><M c="#111827" /></mesh><mesh position={[0, 0.25, 0]}><coneGeometry args={[0.12, 0.42, 12]} /><M c="#f97316" /></mesh>
      <mesh position={[0, 0.27, 0]}><cylinderGeometry args={[0.065, 0.085, 0.07, 12]} /><M c="#f8fafc" e={0.3} /></mesh></group>)}</group>;
    case 'picnic': return <group position={position}><mesh position={[0, 0.42, 0]}><boxGeometry args={[0.9, 0.06, 0.45]} /><M c="#a16207" /></mesh>
      {[-0.32, 0.32].map(z => <mesh key={z} position={[0, 0.24, z]}><boxGeometry args={[0.9, 0.05, 0.16]} /><M c="#a16207" /></mesh>)}
      {[-0.35, 0.35].map(x => <mesh key={x} position={[x, 0.2, 0]} rotation={[0.5, 0, 0]}><boxGeometry args={[0.05, 0.05, 0.8]} /><M c="#78350f" /></mesh>)}
      <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.04, 0.04, 0.1, 8]} /><M c={color} /></mesh><mesh position={[0.2, 0.48, 0.05]}><boxGeometry args={[0.18, 0.06, 0.12]} /><M c="#f8fafc" /></mesh></group>;
    case 'busstop': return <group position={position}><mesh position={[0, 0.05, 0]}><boxGeometry args={[1.8, 0.1, 0.9]} /><M c="#cbd5e1" /></mesh>
      {[-0.8, 0.8].map(x => <mesh key={x} position={[x, 0.65, -0.3]}><boxGeometry args={[0.06, 1.2, 0.06]} /><M c="#334155" /></mesh>)}
      <mesh position={[0, 1.28, -0.05]} rotation={[0.15, 0, 0]}><boxGeometry args={[1.9, 0.06, 0.8]} /><M c={color} e={0.2} /></mesh>
      <mesh position={[0, 0.7, -0.38]}><boxGeometry args={[1.6, 1, 0.03]} /><meshStandardMaterial color="#bae6fd" transparent opacity={0.45} /></mesh>
      <mesh position={[0, 0.35, -0.2]}><boxGeometry args={[1.3, 0.06, 0.3]} /><M c="#a16207" /></mesh>
      <mesh position={[0.95, 1.1, 0.35]}><cylinderGeometry args={[0.03, 0.03, 2.2]} /><M c="#94a3b8" /></mesh><mesh position={[0.95, 2.1, 0.36]}><circleGeometry args={[0.2, 20]} /><M c="#2563eb" e={0.5} /></mesh></group>;
    case 'racking': return <group position={position}>{[-0.85, 0.85].map(x => [-0.3, 0.3].map(z => <mesh key={`${x}${z}`} position={[x, 1, z]}><boxGeometry args={[0.06, 2, 0.06]} /><M c="#2563eb" /></mesh>))}
      {[0.35, 1.0, 1.65].map((y, r) => <group key={y}><mesh position={[0, y, 0]}><boxGeometry args={[1.76, 0.05, 0.66]} /><M c="#f97316" /></mesh>
        {[-0.5, 0.05, 0.55].map((x, i) => <mesh key={x} position={[x, y + 0.2, 0]}><boxGeometry args={[0.42, 0.34, 0.5]} /><M c={['#d6a565', '#c08a4a', '#e2c08d'][(i + r) % 3]} /></mesh>)}</group>)}</group>;
    case 'greenhouse': return <group position={position}><mesh position={[0, 0.06, 0]}><boxGeometry args={[1.8, 0.12, 1.4]} /><M c="#e2e8f0" /></mesh>
      <mesh position={[0, 0.62, 0]}><boxGeometry args={[1.7, 1, 1.3]} /><meshStandardMaterial color="#bbf7d0" transparent opacity={0.35} /></mesh>
      <mesh position={[0, 1.12, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.5, 1.7, 0.75]}><cylinderGeometry args={[1, 1, 1, 3, 1, false, Math.PI / 2]} /><meshStandardMaterial color="#bbf7d0" transparent opacity={0.4} flatShading /></mesh>
      {[-0.5, 0, 0.5].map(x => [-0.35, 0.35].map(z => <mesh key={`${x}${z}`} position={[x, 0.4, z]}><sphereGeometry args={[0.2, 8, 6]} /><M c={z < 0 ? '#16a34a' : '#22c55e'} /></mesh>))}
      {[-0.85, 0.85].map(x => <mesh key={x} position={[x, 0.85, 0]}><boxGeometry args={[0.04, 1.5, 1.32]} /><M c="#f8fafc" /></mesh>)}</group>;
    case 'evcharger': return <group position={position}><mesh position={[0, 0.02, 0]}><boxGeometry args={[0.8, 0.04, 0.8]} /><M c="#22c55e" e={0.3} /></mesh>
      <mesh position={[0, 0.55, -0.2]}><boxGeometry args={[0.35, 1.1, 0.25]} /><M c="#f8fafc" m={0.2} r={0.3} /></mesh>
      <mesh position={[0, 0.8, -0.07]}><planeGeometry args={[0.24, 0.18]} /><M c="#22d3ee" e={1.5} /></mesh>
      <mesh position={[0, 1.12, -0.2]}><boxGeometry args={[0.37, 0.05, 0.27]} /><M c={color} e={1} /></mesh>
      <mesh position={[0.2, 0.45, -0.05]} rotation={[0, 0, 0.6]}><torusGeometry args={[0.18, 0.02, 6, 16, Math.PI]} /><M c="#111827" /></mesh></group>;
    case 'container': return <group position={position}><mesh position={[0, 0.55, 0]}><boxGeometry args={[1.85, 1.0, 0.95]} /><M c="#e2e8f0" m={0.3} r={0.5} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-0.8 + i * 0.2, 0.55, 0.48]}><boxGeometry args={[0.04, 0.92, 0.02]} /><M c="#cbd5e1" /></mesh>)}
      <mesh position={[0, 0.85, 0.49]}><planeGeometry args={[0.9, 0.22]} /><meshBasicMaterial color={color} /></mesh>
      <mesh position={[0.93, 0.55, 0]}><boxGeometry args={[0.03, 0.7, 0.6]} /><M c="#334155" /></mesh>
      <mesh position={[0.95, 0.55, 0.2]}><planeGeometry args={[0.01, 0.01]} /><M c="#000" /></mesh>
      <mesh position={[0.95, 0.75, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.12, 16]} /><M c="#38bdf8" e={1.2} /></mesh></group>;
    case 'dock': return <group position={position}><mesh position={[0, 0.25, -0.3]}><boxGeometry args={[1.9, 0.5, 1.2]} /><M c="#94a3b8" /></mesh>
      <mesh position={[0, 1.05, -0.75]}><boxGeometry args={[1.9, 2.1, 0.3]} /><M c="#e2e8f0" /></mesh>
      <Bob amp={0.15} position={[0, 1.15, -0.59]}><mesh><boxGeometry args={[1.2, 1, 0.04]} /><M c="#64748b" /></mesh>{[-0.3, -0.1, 0.1, 0.3].map(y => <mesh key={y} position={[0, y, 0.025]}><boxGeometry args={[1.2, 0.02, 0.01]} /><M c="#475569" /></mesh>)}</Bob>
      <mesh position={[0, 0.5, 0.32]}><boxGeometry args={[1.3, 0.06, 0.1]} /><M c="#facc15" /></mesh>
      {[-0.55, 0.55].map(x => <mesh key={x} position={[x, 0.3, 0.32]}><boxGeometry args={[0.18, 0.35, 0.12]} /><M c="#111827" /></mesh>)}
      <mesh position={[0.75, 1.95, -0.58]}><sphereGeometry args={[0.08, 8, 6]} /><M c="#22c55e" e={2} /></mesh></group>;
    case 'billboard': return <group position={position}>{[-0.6, 0.6].map(x => <mesh key={x} position={[x, 0.9, 0]}><boxGeometry args={[0.1, 1.8, 0.1]} /><M c="#334155" /></mesh>)}
      <mesh position={[0, 2.1, 0]}><boxGeometry args={[1.9, 1.0, 0.12]} /><M c="#0f172a" /></mesh>
      <Spin speed={0.6} axis="z" position={[0, 2.1, 0.07]}><mesh><ringGeometry args={[0.18, 0.3, 24, 1, 0, Math.PI * 1.5]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh></Spin>
      {[0, 1, 2, 3].map(i => <mesh key={i} position={[-0.75 + i * 0.12, 1.85 + i * 0.1, 0.07]}><planeGeometry args={[0.08, 0.2 + i * 0.2]} /><meshBasicMaterial color={['#22c55e', '#38bdf8', '#facc15', '#f472b6'][i]} toneMapped={false} /></mesh>)}
      <mesh position={[0.6, 2.1, 0.07]}><planeGeometry args={[0.5, 0.6]} /><meshBasicMaterial color="#1e3a8a" toneMapped={false} /></mesh></group>;
    case 'conveyor': return <group position={position}><mesh position={[0, 0.45, 0]}><boxGeometry args={[1.9, 0.08, 0.5]} /><M c="#1f2937" /></mesh>
      {[-0.8, 0, 0.8].map(x => [-0.2, 0.2].map(z => <mesh key={`${x}${z}`} position={[x, 0.2, z]}><boxGeometry args={[0.06, 0.4, 0.06]} /><M c="#94a3b8" /></mesh>))}
      {[-0.22, 0.22].map(z => <mesh key={z} position={[0, 0.52, z * 1.2]}><boxGeometry args={[1.9, 0.06, 0.03]} /><M c="#facc15" /></mesh>)}
      <Belt /></group>;
    case 'watertower': return <group position={position}>{[[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 1.1, z]} rotation={[z * 0.12, 0, -x * 0.12]}><cylinderGeometry args={[0.05, 0.06, 2.2]} /><M c="#64748b" /></mesh>)}
      <mesh position={[0, 2.6, 0]}><cylinderGeometry args={[0.8, 0.8, 1, 20]} /><M c="#f8fafc" m={0.3} r={0.4} /></mesh>
      <mesh position={[0, 3.3, 0]}><coneGeometry args={[0.85, 0.45, 20]} /><M c={color} e={0.2} /></mesh>
      <mesh position={[0, 2.6, 0.81]}><planeGeometry args={[0.8, 0.35]} /><meshBasicMaterial color={color} /></mesh>
      <mesh position={[0, 3.6, 0]}><sphereGeometry args={[0.08, 8, 6]} /><M c="#ef4444" e={2} /></mesh></group>;
    case 'agv': return <group position={position}><mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.55, 0.62, 32]} /><meshBasicMaterial color="#facc15" /></mesh><Orbit /></group>;
    case 'helipad': return <group position={position}><mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.95, 0.95, 0.12, 32]} /><M c="#1f2937" /></mesh>
      <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.7, 0.78, 32]} /><meshBasicMaterial color="#f8fafc" /></mesh>
      {[-0.22, 0.22].map(x => <mesh key={x} position={[x, 0.126, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.08, 0.6]} /><meshBasicMaterial color="#f8fafc" /></mesh>)}
      <mesh position={[0, 0.126, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.44, 0.08]} /><meshBasicMaterial color="#f8fafc" /></mesh>
      <Bob amp={0.1} position={[0, 0.55, 0]}><mesh scale={[1, 0.8, 1.5]}><sphereGeometry args={[0.3, 16, 12]} /><M c={color} m={0.3} r={0.3} /></mesh>
        <mesh position={[0, 0.05, 0.25]} scale={[0.8, 0.6, 0.6]}><sphereGeometry args={[0.25, 12, 10]} /><meshStandardMaterial color="#7dd3fc" transparent opacity={0.8} /></mesh>
        <mesh position={[0, 0.08, -0.6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.08, 0.6, 8]} /><M c={color} /></mesh>
        <Spin speed={18} position={[0, 0.3, 0]}><mesh><boxGeometry args={[1.5, 0.02, 0.07]} /><M c="#111827" /></mesh><mesh rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[1.5, 0.02, 0.07]} /><M c="#111827" /></mesh></Spin>
        {[-0.2, 0.2].map(x => <mesh key={x} position={[x, -0.3, 0]}><boxGeometry args={[0.03, 0.03, 0.6]} /><M c="#94a3b8" /></mesh>)}</Bob></group>;
    case 'wigmonument': return <group position={position}><mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.95, 1.0, 0.3, 8]} /><M c="#e2e8f0" /></mesh>
      <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.7, 0.8, 0.3, 8]} /><M c="#cbd5e1" /></mesh>
      <mesh position={[0, 1.7, 0]}><boxGeometry args={[0.35, 2.2, 0.35]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} emissive="#b45309" emissiveIntensity={0.3} /></mesh>
      <mesh position={[0, 3.0, 0]}><coneGeometry args={[0.25, 0.5, 4]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} /></mesh>
      <Spin speed={0.8} position={[0, 2.0, 0]}><mesh rotation={[Math.PI / 2.4, 0, 0]}><torusGeometry args={[0.75, 0.04, 8, 40]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh></Spin>
      <Bob amp={0.15} position={[0, 3.55, 0]}><mesh><octahedronGeometry args={[0.22]} /><M c="#fde68a" e={2} /></mesh></Bob>
      <mesh position={[0, 0.45, 0.76]}><planeGeometry args={[0.8, 0.22]} /><meshBasicMaterial color={color} /></mesh></group>;
    default: return <DecorationV20 id={id} color={color} position={position} />;
  }
}
