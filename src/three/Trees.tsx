import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Instance, Instances } from '@react-three/drei';
import type { Group } from 'three';
import type { SkyState } from '../game/sky';

/** v0.20 city trees: pines, round shade trees, flowering trees (golden shower / pink trumpet), palms and bushes,
 *  swaying gently in the wind. Seasons tint the leaves; pines carry snow in the cool season. */
const rng = (seed: number) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
type T = { x: number; z: number; s: number; kind: 0 | 1 | 2 | 3; flower: 0 | 1; ry: number };

export function useTreeSpots() {
  return useMemo(() => {
    const r = rng(5); const pts: [number, number][] = [];
    for (let i = 0; i < 70; i++) pts.push([-40 + r() * 80, -22 - r() * 18]);
    for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1; pts.push([side * (24 + r() * 14), -18 + r() * 36]); }
    const r2 = rng(17);
    return pts.filter(([x, z]) => Math.hypot(x + 30, z - 3) > 6.2 && Math.hypot(x - 30, z - 3) > 7.6).map(([x, z]): T => {
      const k = r2(); return { x, z, s: 0.8 + r2() * 0.6, kind: (k < 0.35 ? 0 : k < 0.65 ? 1 : k < 0.85 ? 2 : 3) as T['kind'], flower: (r2() < 0.5 ? 0 : 1) as 0 | 1, ry: r2() * 6.28 };
    });
  }, []);
}

function Sway({ children, i }: { children: React.ReactNode; i: number }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) { const t = clock.elapsedTime; g.current.rotation.z = Math.sin(t * 0.9 + i) * 0.035; g.current.rotation.x = Math.cos(t * 0.7 + i * 1.3) * 0.025; } });
  return <group ref={g}>{children}</group>;
}

/** `clear` = [x, z, radius]: no trees there (a building stands on that spot). */
export function CityTrees({ sky, spots, clear }: { sky: SkyState; spots?: T[]; clear?: [number, number, number] }) {
  const all = useTreeSpots(); const pts = (spots ?? all).filter(p => !clear || Math.hypot(p.x - clear[0], p.z - clear[1]) > clear[2]);
  const cold = sky.season === 'cold', hot = sky.season === 'hot';
  const pine = cold ? '#2f6b4f' : '#166534', broad = hot ? '#65a30d' : cold ? '#4d8a5a' : '#16a34a', broad2 = hot ? '#84cc16' : '#22c55e';
  const flowers = ['#facc15', '#f472b6'];
  const by = (k: number) => pts.map((p, i) => ({ ...p, i })).filter(p => p.kind === k);
  const pines = by(0), rounds = by(1), blooms = by(2), palms = by(3);
  return (
    <group>
      {/* trunks */}
      <Instances limit={200}><cylinderGeometry args={[0.1, 0.17, 1, 7]} /><meshStandardMaterial color="#6b4423" roughness={0.9} />
        {pts.filter(p => p.kind !== 3).map((p, i) => <Instance key={i} position={[p.x, 0.5 * p.s, p.z]} scale={[p.s, p.s, p.s]} />)}</Instances>
      {/* pines: three stacked tiers + snow caps */}
      {[0, 1, 2].map(t => <Instances key={t} limit={120}><coneGeometry args={[1 - t * 0.25, 1.2, 8]} /><meshStandardMaterial color={pine} roughness={0.8} flatShading />
        {pines.map(p => <Instance key={p.i} position={[p.x, (1.1 + t * 0.65) * p.s, p.z]} scale={p.s} rotation={[0, p.ry, 0]} />)}</Instances>)}
      {cold && <Instances limit={120}><coneGeometry args={[0.36, 0.45, 8]} /><meshStandardMaterial color="#f8fafc" roughness={0.6} />
        {pines.map(p => <Instance key={p.i} position={[p.x, 2.65 * p.s, p.z]} scale={p.s} />)}</Instances>}
      {/* round shade trees: clustered canopy */}
      {[[0, 1.55, 0, 0.75], [0.45, 1.3, 0.15, 0.55], [-0.4, 1.35, -0.1, 0.55], [0.05, 1.95, -0.1, 0.5]].map(([dx, y, dz, r], j) =>
        <Instances key={j} limit={120}><icosahedronGeometry args={[r, 1]} /><meshStandardMaterial color={j % 2 ? broad2 : broad} roughness={0.85} flatShading />
          {rounds.map(p => <Instance key={p.i} position={[p.x + dx * p.s, y * p.s, p.z + dz * p.s]} scale={p.s} />)}</Instances>)}
      {/* flowering trees: green canopy dotted with blossom */}
      <Instances limit={120}><icosahedronGeometry args={[0.8, 1]} /><meshStandardMaterial color={broad} roughness={0.85} flatShading />
        {blooms.map(p => <Instance key={p.i} position={[p.x, 1.55 * p.s, p.z]} scale={[p.s * 1.15, p.s * 0.85, p.s * 1.15]} />)}</Instances>
      {[0, 1].map(f => <Instances key={f} limit={900}><icosahedronGeometry args={[0.16, 0]} /><meshStandardMaterial color={flowers[f]} emissive={flowers[f]} emissiveIntensity={sky.isDay ? 0.15 : 0.5} roughness={0.6} />
        {blooms.filter(p => p.flower === f).flatMap(p => Array.from({ length: 9 }, (_, k) => { const a = k * 2.4 + p.ry, h = (k % 3) * 0.25; return <Instance key={`${p.i}-${k}`} position={[p.x + Math.cos(a) * 0.75 * p.s, (1.4 + h) * p.s, p.z + Math.sin(a) * 0.75 * p.s]} scale={p.s} />; }))}</Instances>)}
      {/* palms with a gentle sway */}
      {palms.map(p => <group key={p.i} position={[p.x, 0, p.z]} scale={p.s}><Sway i={p.i}>
        {Array.from({ length: 5 }, (_, k) => <mesh key={k} position={[k * 0.04, 0.3 + k * 0.5, 0]} rotation={[0, 0, -0.05]}><cylinderGeometry args={[0.1 - k * 0.008, 0.13 - k * 0.008, 0.5, 7]} /><meshStandardMaterial color={k % 2 ? '#8b6a3e' : '#a07c4a'} roughness={0.9} /></mesh>)}
        {Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2 + p.ry; return <mesh key={'f' + k} position={[0.2 + Math.cos(a) * 0.55, 2.55, Math.sin(a) * 0.55]} rotation={[Math.sin(a) * 0.6, -a, -Math.cos(a) * 0.6 - 0.25]} scale={[1.3, 0.08, 0.32]}><sphereGeometry args={[0.6, 8, 4]} /><meshStandardMaterial color={hot ? '#4d7c0f' : '#15803d'} roughness={0.8} /></mesh>; })}
        {[0, 1, 2].map(k => <mesh key={'c' + k} position={[0.2 + Math.cos(k * 2) * 0.12, 2.45, Math.sin(k * 2) * 0.12]}><sphereGeometry args={[0.09, 8, 6]} /><meshStandardMaterial color="#78350f" /></mesh>)}
      </Sway></group>)}
      {/* bushes at tree feet */}
      <Instances limit={250}><icosahedronGeometry args={[0.38, 1]} /><meshStandardMaterial color={broad2} roughness={0.9} flatShading />
        {pts.filter((_, i) => i % 2 === 0).map(p => <Instance key={'b' + p.x} position={[p.x + 0.8, 0.22, p.z + 0.5]} scale={[1.2, 0.7, 1]} />)}</Instances>
    </group>
  );
}
