import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import type { Festival } from '../game/festival';

const GIFT_COLORS = [['#dc2626', '#fde047'], ['#16a34a', '#f8fafc'], ['#2563eb', '#f472b6'], ['#a855f7', '#fde047'], ['#f59e0b', '#dc2626']];

function Gift({ position, size = 0.45, c }: { position: [number, number, number]; size?: number; c: string[] }) {
  return <group position={position} rotation={[0, position[0] * 2, 0]}>
    <mesh position={[0, size / 2, 0]}><boxGeometry args={[size, size, size]} /><meshStandardMaterial color={c[0]} /></mesh>
    <mesh position={[0, size / 2, 0]}><boxGeometry args={[size * 1.02, size * 1.02, size * 0.18]} /><meshStandardMaterial color={c[1]} /></mesh>
    <mesh position={[0, size / 2, 0]}><boxGeometry args={[size * 0.18, size * 1.02, size * 1.02]} /><meshStandardMaterial color={c[1]} /></mesh>
    <mesh position={[0, size + 0.06, 0]}><torusGeometry args={[size * 0.18, size * 0.05, 6, 12]} /><meshStandardMaterial color={c[1]} /></mesh>
  </group>;
}

/** Big decorated Christmas tree: layered cones, glowing baubles, spiral fairy lights, spinning star. */
function ChristmasTree({ position }: { position: [number, number, number] }) {
  const star = useRef<Group>(null); const lights = useRef<Group>(null);
  const bulbs = useMemo(() => Array.from({ length: 42 }, (_, i) => {
    const t = i / 42; const y = 0.9 + t * 3.1; const r = 1.55 * (1 - t) + 0.15; const a = t * Math.PI * 9;
    return { p: [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number], c: ['#fde047', '#f87171', '#60a5fa', '#f0abfc'][i % 4] };
  }), []);
  const baubles = useMemo(() => Array.from({ length: 18 }, (_, i) => {
    const y = 1 + (i % 6) * 0.5; const r = 1.45 * (1 - (y - 0.8) / 3.4) + 0.12; const a = i * 2.4;
    return { p: [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number], c: ['#dc2626', '#fbbf24', '#e2e8f0', '#2563eb'][i % 4] };
  }), []);
  useFrame(({ clock }) => {
    if (star.current) star.current.rotation.y = clock.elapsedTime * 1.2;
    lights.current?.children.forEach((m, i) => { const mat = (m as Mesh).material as MeshStandardMaterial; mat.emissiveIntensity = 1 + Math.sin(clock.elapsedTime * 3 + i) * 1.2; });
  });
  return <group position={position}>
    <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.6, 0.7, 0.5, 12]} /><meshStandardMaterial color="#b91c1c" /></mesh>
    <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.18, 0.22, 0.6]} /><meshStandardMaterial color="#78350f" /></mesh>
    {[[1.75, 1.6, 1.5], [1.4, 1.4, 2.4], [1.0, 1.2, 3.2], [0.6, 1.0, 3.9]].map(([r, h, y], i) =>
      <mesh key={i} position={[0, y, 0]}><coneGeometry args={[r, h, 12]} /><meshStandardMaterial color={i % 2 ? '#15803d' : '#166534'} roughness={0.8} /></mesh>)}
    <group ref={lights}>{bulbs.map((b, i) => <mesh key={i} position={b.p}><sphereGeometry args={[0.06, 6, 6]} /><meshStandardMaterial color={b.c} emissive={b.c} emissiveIntensity={1.5} toneMapped={false} /></mesh>)}</group>
    {baubles.map((b, i) => <mesh key={i} position={b.p}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color={b.c} metalness={0.7} roughness={0.2} /></mesh>)}
    <group ref={star} position={[0, 4.65, 0]}>
      {[0, 1, 2, 3, 4].map(i => <mesh key={i} rotation={[0, 0, (i / 5) * Math.PI * 2]} position={[0, 0, 0]}><coneGeometry args={[0.12, 0.55, 4]} /><meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={2} toneMapped={false} /></mesh>)}
      <pointLight intensity={6} distance={7} color="#fde68a" />
    </group>
    {/* gifts under the tree */}
    {[[-1.3, 0, 1.2], [-0.5, 0, 1.6], [0.5, 0, 1.55], [1.3, 0, 1.1], [0.1, 0, 2.2]].map((p, i) =>
      <Gift key={i} position={p as [number, number, number]} c={GIFT_COLORS[i]} size={0.35 + (i % 3) * 0.1} />)}
  </group>;
}

function Snowman({ position }: { position: [number, number, number] }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 1.5) * 0.06; });
  const W = <meshStandardMaterial color="#f8fafc" roughness={0.9} />;
  return <group position={position} rotation={[0, -0.5, 0]}><group ref={g}>
    <mesh position={[0, 0.55, 0]}><sphereGeometry args={[0.6, 16, 12]} />{W}</mesh>
    <mesh position={[0, 1.35, 0]}><sphereGeometry args={[0.43, 16, 12]} />{W}</mesh>
    <mesh position={[0, 1.95, 0]}><sphereGeometry args={[0.32, 16, 12]} />{W}</mesh>
    {[-0.1, 0.1].map(x => <mesh key={x} position={[x, 2.02, 0.28]}><sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color="#111827" /></mesh>)}
    <mesh position={[0, 1.95, 0.38]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.05, 0.28, 8]} /><meshStandardMaterial color="#f97316" /></mesh>
    {[1.25, 1.45].map(y => <mesh key={y} position={[0, y, 0.42]}><sphereGeometry args={[0.045, 6, 6]} /><meshBasicMaterial color="#111827" /></mesh>)}
    <mesh position={[0, 1.68, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.07, 8, 20]} /><meshStandardMaterial color="#dc2626" /></mesh>
    <mesh position={[0.18, 1.5, 0.25]} rotation={[0.3, 0, -0.2]}><boxGeometry args={[0.12, 0.35, 0.04]} /><meshStandardMaterial color="#dc2626" /></mesh>
    <mesh position={[0, 2.25, 0]}><cylinderGeometry args={[0.36, 0.36, 0.04, 16]} /><meshStandardMaterial color="#111827" /></mesh>
    <mesh position={[0, 2.45, 0]}><cylinderGeometry args={[0.22, 0.22, 0.38, 16]} /><meshStandardMaterial color="#111827" /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[s * 0.6, 1.5, 0]} rotation={[0, 0, s * -0.9]}><cylinderGeometry args={[0.025, 0.035, 0.7]} /><meshStandardMaterial color="#78350f" /></mesh>)}
  </group>
    <Gift position={[0.8, 0, 0.4]} c={GIFT_COLORS[3]} size={0.4} />
    <Gift position={[-0.75, 0, 0.5]} c={GIFT_COLORS[0]} size={0.32} />
  </group>;
}

function Reindeer({ position }: { position: [number, number, number] }) {
  const B = <meshStandardMaterial color="#92400e" />;
  return <group position={position}>
    <mesh><boxGeometry args={[0.9, 0.4, 0.4]} />{B}</mesh>
    <mesh position={[0.55, 0.35, 0]}><boxGeometry args={[0.3, 0.3, 0.3]} />{B}</mesh>
    <mesh position={[0.72, 0.33, 0]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2} /></mesh>
    {[-0.1, 0.1].map(z => <mesh key={z} position={[0.5, 0.62, z]} rotation={[z * 4, 0, -0.3]}><coneGeometry args={[0.04, 0.35, 5]} /><meshStandardMaterial color="#fde68a" /></mesh>)}
    {[[-0.3, -0.12], [-0.3, 0.12], [0.3, -0.12], [0.3, 0.12]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, -0.35, z]} rotation={[0, 0, x > 0 ? -0.6 : 0.6]}><boxGeometry args={[0.08, 0.35, 0.08]} />{B}</mesh>)}
  </group>;
}

const SANTA_PERIOD = 45, SANTA_TRIP = 16, SANTA_FIRST = 5;
/** Santa's sleigh crosses the sky every 45 s. Tapping it claims free team bricks (once a day, checked by the game rules). */
function Santa({ onClaim }: { onClaim: () => void }) {
  const g = useRef<Group>(null); const [hit, setHit] = useState(false);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime - SANTA_FIRST) % SANTA_PERIOD; const on = clock.elapsedTime >= SANTA_FIRST && t < SANTA_TRIP;
    if (!g.current) return; g.current.visible = on;
    if (on) { const k = t / SANTA_TRIP; g.current.position.set(-38 + k * 76, 12 + Math.sin(k * Math.PI) * 3 + Math.sin(clock.elapsedTime * 3) * 0.3, -4); g.current.rotation.z = Math.cos(k * Math.PI) * -0.08; }
  });
  return <group ref={g} visible={false} scale={1.6}
    onClick={e => { e.stopPropagation(); if (!g.current?.visible) return; setHit(true); setTimeout(() => setHit(false), 1500); onClaim(); }}>
    {/* generous invisible hit area for phones */}
    <mesh position={[1.2, 0.3, 0]}><sphereGeometry args={[3, 8, 6]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    {/* sleigh */}
    <mesh position={[0, 0.25, 0]}><boxGeometry args={[1.4, 0.6, 0.9]} /><meshStandardMaterial color="#dc2626" /></mesh>
    <mesh position={[-0.6, 0.65, 0]}><boxGeometry args={[0.25, 0.6, 0.9]} /><meshStandardMaterial color="#b91c1c" /></mesh>
    {[-0.4, 0.4].map(z => <mesh key={z} position={[0, -0.15, z]}><boxGeometry args={[1.8, 0.06, 0.06]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.2} /></mesh>)}
    <mesh position={[-0.2, 0.7, 0]} scale={[0.9, 0.6, 0.9]}><sphereGeometry args={[0.45, 10, 8]} /><meshStandardMaterial color="#7c2d12" /></mesh>
    {/* Santa */}
    <mesh position={[0.25, 0.85, 0]}><sphereGeometry args={[0.38, 12, 10]} /><meshStandardMaterial color="#dc2626" /></mesh>
    <mesh position={[0.25, 1.3, 0]}><sphereGeometry args={[0.24, 12, 10]} /><meshStandardMaterial color="#fcd5b5" /></mesh>
    <mesh position={[0.4, 1.18, 0]}><sphereGeometry args={[0.2, 10, 8]} /><meshStandardMaterial color="#f8fafc" /></mesh>
    <mesh position={[0.2, 1.55, 0]} rotation={[0, 0, 0.4]}><coneGeometry args={[0.22, 0.45, 10]} /><meshStandardMaterial color="#dc2626" /></mesh>
    <mesh position={[0.05, 1.72, 0]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#f8fafc" /></mesh>
    {/* reindeer */}
    <Reindeer position={[2.0, 0.2, 0]} /><Reindeer position={[3.3, 0.35, 0]} />
    <mesh position={[1.6, 0.25, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.015, 0.015, 3.2]} /><meshStandardMaterial color="#fbbf24" /></mesh>
    <pointLight intensity={hit ? 30 : 0} distance={10} color="#fde047" />
  </group>;
}

/** Seasonal decorations for the central plaza + sky Easter egg. */
export function Festive({ festival, plaza, onSanta }: { festival: Festival | null; plaza: [number, number, number]; onSanta: () => void }) {
  if (festival !== 'christmas') return null;
  return <group>
    <group position={[plaza[0] - 6.3, 0, plaza[2] - 3.2]}><ChristmasTree position={[0, 0, 0]} /></group>
    <Snowman position={[plaza[0] + 5.8, 0, plaza[2] - 0.8]} />
    <Santa onClaim={onSanta} />
  </group>;
}
