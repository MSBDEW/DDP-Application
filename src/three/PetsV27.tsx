/** v0.27 (Dew 2026-12-18): 12 new pets (bought from character Lv20). Each idles beside its owner with its own little animation. */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';

const PI = Math.PI;
type V3 = [number, number, number];
const M = ({ c, e = 0, m = 0, r = 0.6, op }: { c: string; e?: number; m?: number; r?: number; op?: number }) =>
  <meshStandardMaterial color={c} emissive={e ? c : '#000'} emissiveIntensity={e} metalness={m} roughness={r} transparent={op !== undefined} opacity={op ?? 1} />;
const S = ({ p, s, r = 0.1, c, e, seg = 12 }: { p: V3; s?: V3; r?: number; c: string; e?: number; seg?: number }) =>
  <mesh position={p} scale={s}><sphereGeometry args={[r, seg, Math.max(6, seg - 2)]} /><M c={c} e={e} /></mesh>;
const Eyes = ({ y, z, x = 0.04, r = 0.018 }: { y: number; z: number; x?: number; r?: number }) =>
  <>{[-x, x].map(k => <mesh key={k} position={[k, y, z]}><sphereGeometry args={[r, 8, 6]} /><meshBasicMaterial color="#111" /></mesh>)}</>;
const Legs = ({ c, y = 0.04, h = 0.08, xs = 0.06, zs = 0.07, r = 0.022 }: { c: string; y?: number; h?: number; xs?: number; zs?: number; r?: number }) =>
  <>{[[-xs, -zs], [xs, -zs], [-xs, zs], [xs, zs]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, y, z]}><cylinderGeometry args={[r, r, h, 6]} /><M c={c} /></mesh>)}</>;

const FLY = new Set(['owl', 'dragon']);

export function PetMeshV27({ id, position = [0, 0, 0], scale = 1 }: { id?: string; position?: V3; scale?: number }) {
  const g = useRef<Group>(null); const part = useRef<Group>(null); const ph = useRef(Math.random() * 6);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + ph.current;
    if (g.current) {
      const fly = FLY.has(id ?? '');
      g.current.position.y = position[1] + (fly ? 0.4 * scale + Math.sin(t * 2) * 0.06 * scale : id === 'rabbit' ? Math.abs(Math.sin(t * 3)) * 0.08 * scale : Math.abs(Math.sin(t * 4)) * 0.02 * scale);
      g.current.rotation.y = Math.sin(t * 0.5) * 0.4;
    }
    const p = part.current; if (!p) return;
    if (id === 'dragon' || id === 'owl') p.children.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(t * (id === 'owl' ? 6 : 4)) * 0.5); });
    else if (id === 'peacock') p.scale.setScalar(0.85 + (Math.sin(t * 0.8) * 0.5 + 0.5) * 0.25);
    else if (id === 'elephant') p.rotation.x = -0.3 + Math.sin(t * 1.5) * 0.35;
    else if (id === 'minifork') p.position.y = 0.06 + (Math.sin(t * 1.2) * 0.5 + 0.5) * 0.12;
    else if (id === 'turtle') p.position.z = 0.16 + Math.sin(t * 1) * 0.02;
    else p.rotation.z = Math.sin(t * 6) * 0.4; // tails
  });
  let body: JSX.Element | null = null;
  switch (id) {
    case 'rabbit': body = <group>
      <S p={[0, 0.13, 0]} s={[0.8, 0.8, 1]} r={0.13} c="#f5f5f4" /><S p={[0, 0.23, 0.11]} r={0.09} c="#f5f5f4" />
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.035, 0.36, 0.09]} rotation={[0, 0, k * 0.15]} scale={[0.35, 1, 0.25]}><sphereGeometry args={[0.08, 8, 6]} /><M c="#f5f5f4" /></mesh>)}
      {[-1, 1].map(k => <mesh key={'i' + k} position={[k * 0.035, 0.36, 0.105]} rotation={[0, 0, k * 0.15]} scale={[0.18, 0.8, 0.1]}><sphereGeometry args={[0.08, 8, 6]} /><M c="#fda4af" /></mesh>)}
      <Eyes y={0.25} z={0.19} /><S p={[0, 0.22, 0.2]} r={0.015} c="#f472b6" />
      <group ref={part} position={[0, 0.12, -0.13]}><S p={[0, 0, 0]} r={0.045} c="#fff" /></group>
    </group>; break;
    case 'duck': body = <group>
      <S p={[0, 0.11, 0]} s={[0.85, 0.75, 1]} r={0.12} c="#fde047" /><S p={[0, 0.24, 0.08]} r={0.075} c="#fde047" />
      <mesh position={[0, 0.23, 0.16]} scale={[1, 0.4, 1]}><sphereGeometry args={[0.04, 8, 6]} /><M c="#f97316" /></mesh>
      <Eyes y={0.26} z={0.14} x={0.035} r={0.014} />
      <group ref={part} position={[0, 0.14, -0.11]}><mesh rotation={[-0.6, 0, 0]}><coneGeometry args={[0.04, 0.08, 6]} /><M c="#facc15" /></mesh></group>
      {[-0.04, 0.04].map(x => <mesh key={x} position={[x, 0.01, 0.03]}><boxGeometry args={[0.04, 0.01, 0.06]} /><M c="#f97316" /></mesh>)}
    </group>; break;
    case 'turtle': body = <group>
      <mesh position={[0, 0.08, 0]} scale={[1, 0.55, 1.15]}><sphereGeometry args={[0.15, 12, 8, 0, PI * 2, 0, PI / 2]} /><M c="#15803d" r={0.8} /></mesh>
      {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.08, 0.135, Math.sin(a) * 0.09]} rotation={[-PI / 2, 0, 0]}><circleGeometry args={[0.03, 6]} /><M c="#4d7c0f" /></mesh>; })}
      <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.152, 0.152, 0.02, 14]} /><M c="#a3a33a" /></mesh>
      <group ref={part} position={[0, 0.08, 0.16]}><S p={[0, 0, 0]} r={0.05} c="#84cc16" /><Eyes y={0.02} z={0.04} x={0.022} r={0.009} /></group>
      <Legs c="#84cc16" y={0.04} h={0.05} xs={0.1} zs={0.1} r={0.025} />
    </group>; break;
    case 'minipig': body = <group>
      <S p={[0, 0.14, 0]} s={[0.85, 0.8, 1.1]} r={0.14} c="#fbcfe8" /><S p={[0, 0.2, 0.15]} r={0.085} c="#fbcfe8" />
      <mesh position={[0, 0.19, 0.235]} rotation={[PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.02, 10]} /><M c="#f9a8d4" /></mesh>
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.05, 0.28, 0.14]} rotation={[0.3, 0, k * 0.4]}><coneGeometry args={[0.03, 0.05, 4]} /><M c="#f9a8d4" /></mesh>)}
      <Eyes y={0.23} z={0.22} x={0.035} r={0.012} /><Legs c="#f9a8d4" />
      <group ref={part} position={[0, 0.17, -0.15]}><mesh rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.02, 0.007, 4, 8, PI * 1.5]} /><M c="#f9a8d4" /></mesh></group>
    </group>; break;
    case 'owl': body = <group>
      <S p={[0, 0, 0]} s={[0.9, 1.1, 0.85]} r={0.12} c="#92400e" /><S p={[0, 0.01, 0.07]} s={[0.7, 0.9, 0.5]} r={0.1} c="#fde68a" />
      {[-0.045, 0.045].map(x => <group key={x} position={[x, 0.06, 0.1]}><mesh><sphereGeometry args={[0.035, 10, 8]} /><meshBasicMaterial color="#fef3c7" /></mesh><mesh position={[0, 0, 0.025]}><sphereGeometry args={[0.018, 8, 6]} /><meshBasicMaterial color="#111" /></mesh></group>)}
      <mesh position={[0, 0.03, 0.13]} rotation={[PI / 2, 0, 0]}><coneGeometry args={[0.015, 0.04, 4]} /><M c="#f59e0b" /></mesh>
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.06, 0.13, 0]} rotation={[0, 0, k * -0.3]}><coneGeometry args={[0.025, 0.06, 4]} /><M c="#78350f" /></mesh>)}
      <group ref={part}>{[-1, 1].map(k => <group key={k} position={[k * 0.1, 0.02, -0.02]}><mesh position={[k * 0.05, 0, 0]} scale={[1, 0.6, 0.2]}><sphereGeometry args={[0.08, 8, 6]} /><M c="#78350f" /></mesh></group>)}</group>
    </group>; break;
    case 'penguin': body = <group>
      <S p={[0, 0.15, 0]} s={[0.85, 1.2, 0.85]} r={0.13} c="#111827" /><S p={[0, 0.14, 0.05]} s={[0.7, 1.05, 0.6]} r={0.12} c="#f8fafc" />
      <S p={[0, 0.32, 0.02]} r={0.08} c="#111827" />
      <mesh position={[0, 0.31, 0.1]} rotation={[PI / 2, 0, 0]}><coneGeometry args={[0.02, 0.05, 6]} /><M c="#f59e0b" /></mesh>
      {[-0.03, 0.03].map(x => <mesh key={x} position={[x, 0.34, 0.085]}><sphereGeometry args={[0.012, 6, 4]} /><meshBasicMaterial color="#fff" /></mesh>)}
      <group ref={part}>{[-1, 1].map(k => <mesh key={k} position={[k * 0.095, 0.17, 0]} rotation={[0, 0, k * 0.3]} scale={[0.3, 1, 0.6]}><sphereGeometry args={[0.07, 8, 6]} /><M c="#111827" /></mesh>)}</group>
      {[-0.04, 0.04].map(x => <mesh key={x} position={[x, 0.01, 0.04]}><boxGeometry args={[0.05, 0.015, 0.07]} /><M c="#f59e0b" /></mesh>)}
    </group>; break;
    case 'redpanda': body = <group>
      <S p={[0, 0.13, 0]} s={[0.75, 0.65, 1.1]} r={0.14} c="#c2410c" /><S p={[0, 0.23, 0.14]} r={0.09} c="#c2410c" />
      <S p={[0, 0.21, 0.21]} s={[1, 0.7, 0.6]} r={0.05} c="#fef3c7" />
      {[-1, 1].map(k => <S key={k} p={[k * 0.065, 0.31, 0.12]} r={0.035} c="#fef3c7" />)}
      <Eyes y={0.25} z={0.22} x={0.035} r={0.013} /><Legs c="#1c1917" />
      <group ref={part} position={[0, 0.14, -0.15]}>{[0, 1, 2, 3].map(i => <mesh key={i} position={[0, 0.02 * i, -0.05 * i]}><sphereGeometry args={[0.05 - i * 0.003, 8, 6]} /><M c={i % 2 ? '#fef3c7' : '#c2410c'} /></mesh>)}</group>
    </group>; break;
    case 'fox': body = <group>
      <S p={[0, 0.14, 0]} s={[0.65, 0.6, 1.1]} r={0.14} c="#ea580c" /><S p={[0, 0.24, 0.14]} r={0.08} c="#ea580c" />
      <mesh position={[0, 0.22, 0.23]} rotation={[PI / 2, 0, 0]}><coneGeometry args={[0.04, 0.08, 6]} /><M c="#f8fafc" /></mesh>
      <mesh position={[0, 0.22, 0.275]}><sphereGeometry args={[0.012, 6, 4]} /><meshBasicMaterial color="#111" /></mesh>
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.045, 0.33, 0.13]} rotation={[0, 0, k * -0.2]}><coneGeometry args={[0.03, 0.08, 4]} /><M c="#c2410c" /></mesh>)}
      <Eyes y={0.26} z={0.2} x={0.035} r={0.012} /><Legs c="#1c1917" />
      <group ref={part} position={[0, 0.16, -0.15]}><mesh position={[0, 0.02, -0.07]} rotation={[-1, 0, 0]} scale={[0.6, 1, 0.6]}><sphereGeometry args={[0.08, 8, 6]} /><M c="#ea580c" /></mesh><mesh position={[0, 0.07, -0.13]}><sphereGeometry args={[0.035, 8, 6]} /><M c="#f8fafc" /></mesh></group>
    </group>; break;
    case 'elephant': body = <group>
      <S p={[0, 0.17, 0]} s={[0.9, 0.85, 1.1]} r={0.16} c="#9ca3af" /><S p={[0, 0.26, 0.15]} r={0.1} c="#9ca3af" />
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.1, 0.27, 0.12]} rotation={[0, k * 0.4, 0]} scale={[0.2, 1, 0.9]}><sphereGeometry args={[0.08, 8, 6]} /><M c="#a8a29e" /></mesh>)}
      <group ref={part} position={[0, 0.22, 0.24]}><mesh position={[0, -0.06, 0.02]} rotation={[0.3, 0, 0]}><cylinderGeometry args={[0.02, 0.03, 0.13, 8]} /><M c="#9ca3af" /></mesh></group>
      {[-1, 1].map(k => <mesh key={'t' + k} position={[k * 0.04, 0.2, 0.23]} rotation={[0.8, 0, 0]}><coneGeometry args={[0.01, 0.05, 6]} /><M c="#f8fafc" /></mesh>)}
      <Eyes y={0.29} z={0.23} x={0.045} r={0.012} /><Legs c="#9ca3af" h={0.1} y={0.05} xs={0.07} zs={0.08} r={0.03} />
      <mesh position={[0, 0.34, 0.03]} scale={[1, 0.25, 1]}><sphereGeometry args={[0.09, 10, 6]} /><M c="#dc2626" /></mesh>
      <mesh position={[0, 0.36, 0.03]}><cylinderGeometry args={[0.09, 0.09, 0.01, 12]} /><M c="#fbbf24" m={0.8} r={0.3} /></mesh>
    </group>; break;
    case 'peacock': body = <group>
      <S p={[0, 0.13, 0]} s={[0.7, 0.8, 0.9]} r={0.1} c="#1d4ed8" /><S p={[0, 0.3, 0.06]} r={0.05} c="#1d4ed8" />
      <mesh position={[0, 0.22, 0.04]} rotation={[0.3, 0, 0]}><cylinderGeometry args={[0.025, 0.035, 0.13, 8]} /><M c="#1d4ed8" /></mesh>
      <mesh position={[0, 0.3, 0.11]} rotation={[PI / 2, 0, 0]}><coneGeometry args={[0.012, 0.035, 4]} /><M c="#f59e0b" /></mesh>
      {[-1, 0, 1].map(k => <mesh key={k} position={[k * 0.015, 0.37, 0.05]}><sphereGeometry args={[0.01, 6, 4]} /><M c="#22d3ee" e={0.5} /></mesh>)}
      <Eyes y={0.31} z={0.1} x={0.025} r={0.008} /><Legs c="#a8a29e" xs={0.03} zs={0.02} r={0.01} />
      <group ref={part} position={[0, 0.15, -0.08]}>{Array.from({ length: 9 }, (_, i) => { const a = -1.2 + i * 0.3; return <group key={i} rotation={[0, 0, a]}><mesh position={[0, 0.2, 0]} scale={[0.35, 1, 0.08]}><sphereGeometry args={[0.12, 8, 6]} /><M c="#047857" /></mesh><mesh position={[0, 0.3, 0.01]}><sphereGeometry args={[0.025, 8, 6]} /><M c="#2563eb" e={0.4} /></mesh><mesh position={[0, 0.3, 0.015]}><sphereGeometry args={[0.012, 6, 4]} /><M c="#facc15" e={0.6} /></mesh></group>; })}</group>
    </group>; break;
    case 'minifork': body = <group>
      <mesh position={[0, 0.1, -0.03]}><boxGeometry args={[0.16, 0.1, 0.2]} /><M c="#f59e0b" /></mesh>
      <mesh position={[0, 0.17, -0.1]}><boxGeometry args={[0.15, 0.06, 0.06]} /><M c="#1f2937" /></mesh>
      {[-0.06, 0.06].map(x => <mesh key={x} position={[x, 0.22, 0.0]}><boxGeometry args={[0.012, 0.16, 0.012]} /><M c="#1f2937" /></mesh>)}
      <mesh position={[0, 0.3, 0.0]}><boxGeometry args={[0.14, 0.01, 0.14]} /><M c="#1f2937" /></mesh>
      <mesh position={[0, 0.09, 0.09]}><boxGeometry args={[0.02, 0.18, 0.02]} /><M c="#64748b" m={0.8} /></mesh>
      <group ref={part} position={[0, 0.06, 0.12]}>{[-0.035, 0.035].map(x => <mesh key={x} position={[x, 0, 0.04]}><boxGeometry args={[0.015, 0.008, 0.1]} /><M c="#94a3b8" m={0.8} /></mesh>)}<mesh position={[0, 0.02, 0.05]}><boxGeometry args={[0.1, 0.03, 0.08]} /><M c="#a16207" /></mesh></group>
      {[[-0.08, 0.04], [0.08, 0.04], [-0.08, -0.08], [0.08, -0.08]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.03, z]} rotation={[0, 0, PI / 2]}><cylinderGeometry args={[0.03, 0.03, 0.03, 10]} /><M c="#111827" /></mesh>)}
      <mesh position={[0, 0.34, -0.06]}><sphereGeometry args={[0.015, 6, 4]} /><M c="#f97316" e={1.5} /></mesh>
    </group>; break;
    case 'dragon': body = <group>
      <S p={[0, 0, 0]} s={[0.75, 0.7, 1.15]} r={0.12} c="#16a34a" /><S p={[0, 0.08, 0.13]} r={0.08} c="#16a34a" />
      <mesh position={[0, 0.06, 0.21]} scale={[0.8, 0.6, 1]}><sphereGeometry args={[0.05, 8, 6]} /><M c="#22c55e" /></mesh>
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.04, 0.16, 0.1]} rotation={[-0.4, 0, k * -0.2]}><coneGeometry args={[0.015, 0.07, 5]} /><M c="#fde68a" /></mesh>)}
      <Eyes y={0.11} z={0.19} x={0.035} r={0.014} />
      <S p={[0, -0.03, 0.06]} s={[0.6, 0.6, 1]} r={0.08} c="#fde68a" />
      {[0, 1, 2].map(i => <mesh key={'sp' + i} position={[0, 0.08, 0.02 - i * 0.06]}><coneGeometry args={[0.015, 0.04, 4]} /><M c="#f97316" /></mesh>)}
      <mesh position={[0, 0.0, -0.17]} rotation={[-1.2, 0, 0]}><coneGeometry args={[0.04, 0.16, 6]} /><M c="#16a34a" /></mesh>
      <group ref={part}>{[-1, 1].map(k => <group key={k} position={[k * 0.07, 0.05, 0]}><mesh position={[k * 0.1, 0.02, 0]} rotation={[0, 0, k * 0.2]} scale={[1.4, 0.15, 1]}><coneGeometry args={[0.09, 0.16, 3]} /><M c="#15803d" /></mesh></group>)}</group>
    </group>; break;
    default: return null;
  }
  return <group ref={g} position={position} scale={scale}>{body}</group>;
}
