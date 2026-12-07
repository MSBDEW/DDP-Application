import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';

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
    default: return null;
  }
}
