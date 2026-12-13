/** v0.20: 13 tree decorations for team zones, each a clearly different silhouette, all swaying gently. */
import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';

const PI = Math.PI;
type V3 = [number, number, number];
function B({ p, r, s, c, e = 0, op, children }: { p?: V3; r?: V3; s?: V3; c: string; e?: number; op?: number; children: ReactNode }) {
  return <mesh position={p} rotation={r} scale={s}>{children}<meshStandardMaterial color={c} emissive={e ? c : '#000'} emissiveIntensity={e} roughness={0.75} flatShading transparent={op !== undefined} opacity={op ?? 1} /></mesh>;
}
function Sway({ children, amp = 0.04, speed = 1 }: { children: ReactNode; amp?: number; speed?: number }) {
  const g = useRef<Group>(null); const ph = useRef(Math.random() * 6);
  useFrame(({ clock }) => { if (g.current) { const t = clock.elapsedTime * speed + ph.current; g.current.rotation.z = Math.sin(t) * amp; g.current.rotation.x = Math.cos(t * 0.8) * amp * 0.7; } });
  return <group ref={g}>{children}</group>;
}
function Spin({ children }: { children: ReactNode }) { const r = useRef<Group>(null); useFrame((_, dt) => { if (r.current) r.current.rotation.y += dt * 0.3; }); return <group ref={r}>{children}</group>; }
function Hover({ children }: { children: ReactNode }) { const r = useRef<Group>(null); useFrame(({ clock }) => { if (r.current) { r.current.rotation.y = clock.elapsedTime * 0.5; r.current.position.y = Math.sin(clock.elapsedTime * 1.5) * 0.05; } }); return <group ref={r}>{children}</group>; }
const trunk = (h: number, r = 0.08, c = '#7c4a21') => <B p={[0, h / 2, 0]} c={c}><cylinderGeometry args={[r * 0.75, r, h, 7]} /></B>;
const ico = (r: number, d = 1) => <icosahedronGeometry args={[r, d]} />;
const leaf = '#22a34a', leafD = '#15803d', leafL = '#4ade80';

export function TreeDecoration({ id, position }: { id: string; position: V3 }) {
  const g = (children: ReactNode) => <group position={position}>{children}</group>;
  switch (id) {
    case 't_pine': return g(<Sway amp={0.03}>{trunk(0.4, 0.07)}{[0, 1, 2, 3].map(i => <B key={i} p={[0, 0.5 + i * 0.32, 0]} c={i % 2 ? leafD : '#166534'}><coneGeometry args={[0.5 - i * 0.1, 0.55, 8]} /></B>)}</Sway>);
    case 't_round': return g(<Sway>{trunk(0.6, 0.09)}<B p={[0, 1.0, 0]} c={leaf}>{ico(0.45)}</B><B p={[0.25, 0.85, 0.1]} c={leafL}>{ico(0.28)}</B><B p={[-0.22, 0.9, -0.12]} c={leafD}>{ico(0.3)}</B></Sway>);
    case 't_bush': return g(<><B p={[0, 0.06, 0]} c="#a8a29e"><cylinderGeometry args={[0.45, 0.48, 0.12, 12]} /></B><B p={[0, 0.35, 0]} s={[1.3, 0.75, 1.3]} c={leaf}><sphereGeometry args={[0.32, 10, 8]} /></B><B p={[0.15, 0.5, 0.1]} c="#facc15" e={0.2}>{ico(0.05, 0)}</B><B p={[-0.2, 0.45, -0.1]} c="#f472b6" e={0.2}>{ico(0.05, 0)}</B></>);
    case 't_palm': return g(<Sway amp={0.06} speed={0.8}>{[0, 1, 2, 3, 4].map(i => <B key={i} p={[i * 0.03, 0.15 + i * 0.27, 0]} r={[0, 0, -0.06]} c={i % 2 ? '#a16207' : '#854d0e'}><cylinderGeometry args={[0.07, 0.085, 0.28, 7]} /></B>)}
      {Array.from({ length: 7 }, (_, i) => <group key={i} position={[0.14, 1.5, 0]} rotation={[0, (i / 7) * PI * 2, 0]}><B p={[0.38, -0.12, 0]} r={[0, 0, -0.45]} s={[1, 0.08, 0.35]} c={i % 2 ? leaf : leafD}><boxGeometry args={[0.8, 1, 1]} /></B></group>)}
      {[0, 1, 2].map(i => <B key={'c' + i} p={[0.14 + Math.cos(i * 2.1) * 0.08, 1.4, Math.sin(i * 2.1) * 0.08]} c="#713f12"><sphereGeometry args={[0.06, 8, 6]} /></B>)}</Sway>);
    case 't_bamboo': return g(<>{[[0, 0, 1.6], [0.18, 0.1, 1.3], [-0.15, 0.12, 1.45], [0.05, -0.18, 1.15], [-0.1, -0.12, 1.0]].map(([x, z, h], i) => <Sway key={i} amp={0.05} speed={1.2}><group position={[x, 0, z]}>
      {Array.from({ length: 5 }, (_, k) => <B key={k} p={[0, (k + 0.5) * h / 5, 0]} c={k % 2 ? '#65a30d' : '#4d7c0f'}><cylinderGeometry args={[0.035, 0.04, h / 5 - 0.02, 6]} /></B>)}
      {[0.6, 0.85, 1].map(f => <B key={f} p={[0.08, h * f, 0]} r={[0, i, -0.7]} s={[1, 0.12, 0.3]} c={leafL}><boxGeometry args={[0.3, 1, 1]} /></B>)}</group></Sway>)}</>);
    case 't_golden': return g(<Sway>{trunk(0.7, 0.09)}<B p={[0, 1.15, 0]} s={[1.2, 0.8, 1.2]} c="#65a30d">{ico(0.42)}</B>
      {Array.from({ length: 9 }, (_, i) => <B key={i} p={[Math.cos(i * 0.7) * 0.42, 0.95 - (i % 3) * 0.12, Math.sin(i * 0.7) * 0.42]} s={[0.5, 1.6, 0.5]} c="#facc15" e={0.3}>{ico(0.08, 0)}</B>)}</Sway>);
    case 't_pink': return g(<Sway>{trunk(0.65, 0.09, '#6b3a1f')}<B p={[0, 1.1, 0]} c="#f9a8d4" e={0.12}>{ico(0.42)}</B><B p={[0.3, 0.95, 0.1]} c="#f472b6" e={0.12}>{ico(0.26)}</B><B p={[-0.28, 1.0, -0.1]} c="#fbcfe8" e={0.12}>{ico(0.28)}</B>
      {[[0.3, 0.2], [-0.25, 0.3], [0.1, -0.35]].map(([x, z], i) => <B key={i} p={[x, 0.02, z]} r={[-PI / 2, 0, 0]} c="#f9a8d4"><circleGeometry args={[0.07, 6]} /></B>)}</Sway>);
    case 't_cactus': return g(<><B p={[0, 0.55, 0]} c="#3f8f3a"><capsuleGeometry args={[0.13, 0.85, 6, 10]} /></B>
      {[-1, 1].map(k => <group key={k}><B p={[k * 0.2, 0.55, 0]} r={[0, 0, PI / 2]} c="#3f8f3a"><capsuleGeometry args={[0.07, 0.12, 4, 8]} /></B><B p={[k * 0.28, 0.75 + (k > 0 ? 0.1 : 0), 0]} c="#3f8f3a"><capsuleGeometry args={[0.07, 0.3, 4, 8]} /></B></group>)}
      <B p={[0, 1.12, 0]} c="#f472b6" e={0.3}>{ico(0.06, 0)}</B><B p={[0, 0.05, 0]} c="#d6b47a"><cylinderGeometry args={[0.35, 0.4, 0.1, 10]} /></B></>);
    case 't_bonsai': return g(<><B p={[0, 0.12, 0]} c="#1e3a8a"><boxGeometry args={[0.7, 0.22, 0.45]} /></B><B p={[0, 0.24, 0]} c="#57534e"><boxGeometry args={[0.64, 0.02, 0.4]} /></B>
      <B p={[0.05, 0.4, 0]} r={[0, 0, -0.5]} c="#6b3a1f"><cylinderGeometry args={[0.04, 0.06, 0.35, 6]} /></B><B p={[-0.05, 0.62, 0]} r={[0, 0, 0.7]} c="#6b3a1f"><cylinderGeometry args={[0.03, 0.04, 0.3, 6]} /></B>
      <Sway amp={0.02}><B p={[-0.2, 0.75, 0]} s={[1.4, 0.5, 1]} c={leafD}>{ico(0.15)}</B><B p={[0.18, 0.62, 0.05]} s={[1.4, 0.5, 1]} c={leaf}>{ico(0.13)}</B><B p={[0.02, 0.88, 0]} s={[1.3, 0.5, 1]} c={leafL}>{ico(0.12)}</B></Sway></>);
    case 't_topiary': {
      return g(<><B p={[0, 0.15, 0]} c="#b45309"><cylinderGeometry args={[0.28, 0.22, 0.3, 10]} /></B>{trunk(0.6, 0.04)}<Spin>{Array.from({ length: 10 }, (_, i) => <B key={i} p={[Math.cos(i * 0.9) * (0.3 - i * 0.022), 0.55 + i * 0.13, Math.sin(i * 0.9) * (0.3 - i * 0.022)]} c={i % 2 ? leaf : leafD}>{ico(0.15 - i * 0.008, 0)}</B>)}</Spin></>); }
    case 't_willow': return g(<>{trunk(0.9, 0.1, '#57534e')}<B p={[0, 1.15, 0]} s={[1.2, 0.6, 1.2]} c="#84cc16">{ico(0.4)}</B>
      {Array.from({ length: 12 }, (_, i) => <Sway key={i} amp={0.12} speed={0.7}><B p={[Math.cos(i * 0.52) * 0.42, 0.75, Math.sin(i * 0.52) * 0.42]} s={[0.12, 1, 0.12]} c={i % 2 ? '#a3e635' : '#65a30d'}><cylinderGeometry args={[0.6, 0.25, 0.75, 5]} /></B></Sway>)}</>);
    case 't_bodhi': return g(<Sway amp={0.02} speed={0.6}><B p={[0, 0.7, 0]} c="#78716c"><cylinderGeometry args={[0.22, 0.4, 1.4, 9]} /></B>
      {[-0.7, 0.7].map(k => <B key={k} p={[k * 0.4, 1.4, 0]} r={[0, 0, -k * 0.9]} c="#78716c"><cylinderGeometry args={[0.08, 0.12, 0.8, 7]} /></B>)}
      {[[0, 2.1, 0, 0.75], [-0.6, 1.8, 0.2, 0.55], [0.6, 1.8, -0.2, 0.55], [0, 1.85, 0.55, 0.5], [0, 1.8, -0.55, 0.5]].map(([x, y, z, r], i) => <B key={i} p={[x, y, z]} c={[leaf, leafD, leafL, leaf, leafD][i]}>{ico(r)}</B>)}
      <B p={[0, 0.85, 0]} c="#f59e0b"><torusGeometry args={[0.3, 0.035, 6, 18]} /></B>
      <B p={[0, 0.03, 0]} c="#d6d3d1"><cylinderGeometry args={[0.85, 0.9, 0.06, 16]} /></B></Sway>);
    case 't_crystal': {
      return g(<>{trunk(0.8, 0.07, '#c4b5fd')}<Hover>{[[0, 1.2, 0, 0.32, '#67e8f9'], [0.3, 0.95, 0.1, 0.2, '#a78bfa'], [-0.28, 1.0, -0.1, 0.22, '#f0abfc'], [0.05, 1.5, 0.05, 0.18, '#a5f3fc']].map(([x, y, z, r, c], i) => <B key={i} p={[x as number, y as number, z as number]} c={c as string} e={1.2} op={0.85}><octahedronGeometry args={[r as number]} /></B>)}</Hover>
        <B p={[0, 0.02, 0]} r={[-PI / 2, 0, 0]} c="#67e8f9" e={1.5} op={0.5}><ringGeometry args={[0.35, 0.45, 24]} /></B></>); }
    default: return null;
  }
}
