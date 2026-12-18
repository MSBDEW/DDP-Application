import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { PetMeshV27 } from './PetsV27';

/** Pets (v0.19; bought from character Lv20 since v0.27). Each idles with its own little animation beside its owner. */
const M = ({ c, e = 0, m = 0, r = 0.6 }: { c: string; e?: number; m?: number; r?: number }) =>
  <meshStandardMaterial color={c} emissive={e ? c : '#000'} emissiveIntensity={e} metalness={m} roughness={r} />;

export function PetMesh({ id, position = [0, 0, 0], scale = 1 }: { id?: string; position?: [number, number, number]; scale?: number }) {
  const g = useRef<Group>(null); const tail = useRef<Group>(null); const wing = useRef<Group>(null); const prop = useRef<Group>(null); const ph = useRef(Math.random() * 6);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime + ph.current;
    if (g.current) {
      const fly = id === 'bird' || id === 'ship' || id === 'drone' || id === 'robot';
      g.current.position.y = position[1] + (fly ? 0.35 * scale + Math.sin(t * 2) * 0.06 * scale : Math.abs(Math.sin(t * 4)) * 0.03 * scale);
      if (id === 'ship') g.current.rotation.y += dt * 0.6; else g.current.rotation.y = Math.sin(t * 0.5) * 0.4;
    }
    if (tail.current) tail.current.rotation.z = Math.sin(t * (id === 'dog' ? 14 : 3)) * 0.5;
    if (wing.current) wing.current.children.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(t * 18) * 0.6); });
    if (prop.current) prop.current.children.forEach(c => { c.rotation.y += dt * 30; });
  });
  let body: JSX.Element | null = null;
  switch (id) {
    case 'dog': body = <group><mesh position={[0, 0.16, 0]} scale={[0.7, 0.6, 1]}><sphereGeometry args={[0.16, 12, 10]} /><M c="#c98b4a" /></mesh>
      <mesh position={[0, 0.26, 0.14]}><sphereGeometry args={[0.1, 12, 10]} /><M c="#c98b4a" /></mesh><mesh position={[0, 0.24, 0.23]}><sphereGeometry args={[0.035, 8, 6]} /><M c="#111" /></mesh>
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.07, 0.33, 0.12]} rotation={[0, 0, k * 0.5]} scale={[0.5, 1, 0.3]}><sphereGeometry args={[0.06, 8, 6]} /><M c="#8a5a2b" /></mesh>)}
      {[[-0.06, -0.08], [0.06, -0.08], [-0.06, 0.08], [0.06, 0.08]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.05, z]}><cylinderGeometry args={[0.025, 0.025, 0.1, 6]} /><M c="#8a5a2b" /></mesh>)}
      <group ref={tail} position={[0, 0.2, -0.15]}><mesh position={[0, 0.06, -0.02]} rotation={[-0.6, 0, 0]}><cylinderGeometry args={[0.015, 0.025, 0.14, 6]} /><M c="#c98b4a" /></mesh></group></group>; break;
    case 'cat': body = <group><mesh position={[0, 0.14, 0]} scale={[0.6, 0.55, 1]}><sphereGeometry args={[0.15, 12, 10]} /><M c="#6b7280" /></mesh>
      <mesh position={[0, 0.24, 0.13]}><sphereGeometry args={[0.09, 12, 10]} /><M c="#6b7280" /></mesh>
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.05, 0.33, 0.13]}><coneGeometry args={[0.03, 0.07, 4]} /><M c="#6b7280" /></mesh>)}
      {[-1, 1].map(k => <mesh key={'e' + k} position={[k * 0.035, 0.25, 0.21]}><sphereGeometry args={[0.015, 6, 6]} /><M c="#facc15" e={0.8} /></mesh>)}
      <group ref={tail} position={[0, 0.16, -0.14]}><mesh position={[0, 0.1, -0.03]} rotation={[-0.3, 0, 0]}><cylinderGeometry args={[0.015, 0.02, 0.22, 6]} /><M c="#6b7280" /></mesh></group></group>; break;
    case 'bird': body = <group><mesh scale={[0.8, 0.8, 1]}><sphereGeometry args={[0.1, 12, 10]} /><M c="#2fa7e0" /></mesh><mesh position={[0, 0.06, 0.08]}><sphereGeometry args={[0.06, 10, 8]} /><M c="#2fa7e0" /></mesh>
      <mesh position={[0, 0.05, 0.15]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.02, 0.06, 6]} /><M c="#f59e0b" /></mesh>
      <group ref={wing}>{[-1, 1].map(k => <mesh key={k} position={[k * 0.08, 0.02, 0]} scale={[1.4, 0.2, 0.8]}><sphereGeometry args={[0.06, 8, 6]} /><M c="#1b7fb0" /></mesh>)}</group></group>; break;
    case 'robot': body = <group><mesh><boxGeometry args={[0.22, 0.2, 0.18]} /><M c="#cbd5e1" m={0.6} r={0.3} /></mesh><mesh position={[0, 0, 0.091]}><planeGeometry args={[0.16, 0.08]} /><M c="#0f172a" /></mesh>
      {[-0.04, 0.04].map(x => <mesh key={x} position={[x, 0, 0.095]}><circleGeometry args={[0.018, 10]} /><M c="#22d3ee" e={2} /></mesh>)}
      <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.008, 0.008, 0.1, 6]} /><M c="#64748b" /></mesh><mesh position={[0, 0.21, 0]}><sphereGeometry args={[0.025, 8, 6]} /><M c="#ff6a3d" e={1.5} /></mesh>
      <mesh position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.05, 0.08, 10]} /><meshBasicMaterial color="#7dd3fc" transparent opacity={0.6} /></mesh></group>; break;
    case 'ship': body = <group><mesh scale={[1, 0.3, 1]}><sphereGeometry args={[0.2, 16, 10]} /><M c="#94a3b8" m={0.7} r={0.25} /></mesh><mesh position={[0, 0.05, 0]}><sphereGeometry args={[0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#7dd3fc" transparent opacity={0.8} /></mesh>
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[Math.cos(i) * 0.17, -0.02, Math.sin(i) * 0.17]}><sphereGeometry args={[0.015, 6, 6]} /><M c={i % 2 ? '#22c55e' : '#f472b6'} e={2} /></mesh>)}
      <mesh position={[0, -0.08, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.1, 0.12, 12, 1, true]} /><meshBasicMaterial color="#86efac" transparent opacity={0.35} /></mesh></group>; break;
    case 'drone': body = <group><mesh><boxGeometry args={[0.12, 0.05, 0.12]} /><M c="#1f2937" /></mesh><mesh position={[0, -0.03, 0.05]}><sphereGeometry args={[0.025, 8, 6]} /><M c="#22d3ee" e={1.5} /></mesh>
      {[0, 1].map(i => <mesh key={i} rotation={[0, Math.PI / 4 + (i * Math.PI) / 2, 0]}><boxGeometry args={[0.36, 0.015, 0.02]} /><M c="#475569" /></mesh>)}
      <group ref={prop}>{[[0.13, 0.13], [-0.13, 0.13], [0.13, -0.13], [-0.13, -0.13]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.03, z]}><boxGeometry args={[0.14, 0.005, 0.02]} /><M c="#e2e8f0" /></mesh>)}</group></group>; break;
    default: return <PetMeshV27 id={id} position={position} scale={scale} />;
  }
  return <group ref={g} position={position} scale={scale}>{body}</group>;
}
