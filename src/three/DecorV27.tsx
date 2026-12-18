/** v0.27 (Dew 2026-12-18): meshes for the 30 team decorations of Lv51–80. Small = 1 cell (~1 unit), big = 2×2 (~2 units). */
import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';

const PI = Math.PI;
type V3 = [number, number, number];
function B({ p, r, s, c, e = 0, m = 0, ro = 0.6, op, children }: { p?: V3; r?: V3; s?: V3; c: string; e?: number; m?: number; ro?: number; op?: number; children: ReactNode }) {
  return <mesh position={p} rotation={r} scale={s}>{children}<meshStandardMaterial color={c} emissive={e ? c : '#000'} emissiveIntensity={e} metalness={m} roughness={ro} transparent={op !== undefined} opacity={op ?? 1} /></mesh>;
}
function Anim({ fn, children, position }: { fn: (g: Group, t: number) => void; children: ReactNode; position?: V3 }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) fn(g.current, clock.elapsedTime); });
  return <group ref={g} position={position}>{children}</group>;
}
const box = (w: number, h: number, d: number) => <boxGeometry args={[w, h, d]} />;
const cyl = (a: number, b: number, h: number, n = 14) => <cylinderGeometry args={[a, b, h, n]} />;
const sph = (r: number, a = 12, b = 10) => <sphereGeometry args={[r, a, b]} />;
const GOLD = { c: '#fbbf24', m: 0.55, ro: 0.3, e: 0.25 };

function Wheels({ xs, z, r = 0.12, y }: { xs: number[]; z: number; r?: number; y?: number }) {
  return <>{xs.flatMap(x => [-z, z].map(zz => <B key={`${x},${zz}`} p={[x, y ?? r, zz]} r={[PI / 2, 0, 0]} c="#111827">{cyl(r, r, 0.08, 12)}</B>))}</>;
}

export function DecorationV27({ id, color, position }: { id: string; color: string; position: V3 }) {
  const g = (children: ReactNode) => <group position={position}>{children}</group>;
  switch (id) {
    case 'asrs': return g(<>
      <B p={[0, 0.05, 0]} c="#475569">{box(1.9, 0.1, 1.6)}</B>
      {[-0.7, 0, 0.7].map(x => <group key={x}>{[0, 1, 2, 3].map(j => <B key={j} p={[x, 0.3 + j * 0.42, -0.3]} c="#cbd5e1" m={0.7} ro={0.3}>{box(0.5, 0.03, 0.7)}</B>)}
        {[-0.24, 0.24].map(dx => <B key={dx} p={[x + dx, 0.9, -0.3]} c="#64748b" m={0.8}>{box(0.04, 1.7, 0.7)}</B>)}
        {[0, 1, 2].map(j => <B key={'b' + j} p={[x, 0.45 + j * 0.42, -0.3]} c={j % 2 ? '#c19a6b' : color}>{box(0.38, 0.22, 0.5)}</B>)}</group>)}
      <Anim fn={(o, t) => { o.position.x = Math.sin(t * 0.6) * 0.7; o.position.y = 0.9 + Math.sin(t * 1.1) * 0.5; }}><B p={[0, 0, 0.2]} c="#f97316" e={0.3}>{box(0.3, 0.12, 0.2)}</B></Anim>
      <B p={[0, 1.85, 0.25]} c="#f97316">{box(1.8, 0.06, 0.06)}</B>
    </>);
    case 'parcellocker': return g(<>
      <B p={[0, 0.65, 0]} c={color}>{box(0.8, 1.3, 0.4)}</B>
      {Array.from({ length: 9 }, (_, i) => <B key={i} p={[-0.25 + (i % 3) * 0.25, 0.35 + Math.floor(i / 3) * 0.32, 0.201]} c="#e2e8f0">{box(0.21, 0.27, 0.01)}</B>)}
      <B p={[0, 1.2, 0.205]} c="#22d3ee" e={0.8}>{box(0.3, 0.12, 0.01)}</B>
    </>);
    case 'evtruck': return g(<>
      <B p={[-0.25, 0.6, 0]} c="#f8fafc">{box(1.3, 0.8, 0.8)}</B>
      <B p={[-0.25, 0.6, 0.401]} c={color}>{box(1.0, 0.18, 0.01)}</B>
      <B p={[0.65, 0.5, 0]} c="#16a34a">{box(0.5, 0.6, 0.78)}</B>
      <B p={[0.86, 0.6, 0]} c="#bae6fd" ro={0.1} m={0.4}>{box(0.1, 0.3, 0.7)}</B>
      <B p={[0.65, 0.84, 0]} c="#22c55e" e={0.6}>{box(0.2, 0.05, 0.3)}</B>
      <Wheels xs={[-0.7, -0.1, 0.65]} z={0.4} r={0.15} />
    </>);
    case 'vintagelamp': return g(<>
      <B p={[0, 0.05, 0]} c="#1f2937">{cyl(0.15, 0.2, 0.1)}</B>
      <B p={[0, 0.8, 0]} c="#1f2937" m={0.6}>{cyl(0.035, 0.05, 1.5, 8)}</B>
      {[-1, 1].map(k => <group key={k} position={[k * 0.22, 1.45, 0]}><B p={[-k * 0.1, 0.08, 0]} r={[0, 0, PI / 2]} c="#1f2937">{cyl(0.02, 0.02, 0.22, 6)}</B><B c="#fde68a" e={1.2} op={0.9}>{cyl(0.08, 0.06, 0.18, 6)}</B><B p={[0, 0.12, 0]} c="#1f2937">{<coneGeometry args={[0.1, 0.08, 6]} />}</B></group>)}
    </>);
    case 'futsal': return g(<>
      <B p={[0, 0.02, 0]} c="#15803d">{box(1.95, 0.04, 1.95)}</B>
      <B p={[0, 0.045, 0]} r={[-PI / 2, 0, 0]} c="#f8fafc">{<ringGeometry args={[0.25, 0.28, 24]} />}</B>
      <B p={[0, 0.045, 0]} c="#f8fafc">{box(0.03, 0.005, 1.9)}</B>
      {[-1, 1].map(k => <group key={k} position={[k * 0.88, 0, 0]}>{[-0.3, 0.3].map(z => <B key={z} p={[0, 0.25, z]} c="#f8fafc">{cyl(0.02, 0.02, 0.5, 6)}</B>)}<B p={[0, 0.5, 0]} r={[PI / 2, 0, 0]} c="#f8fafc">{cyl(0.02, 0.02, 0.62, 6)}</B><B p={[k * 0.08, 0.25, 0]} c="#e5e7eb" op={0.4}>{box(0.16, 0.48, 0.6)}</B></group>)}
      <Anim fn={(o, t) => { o.position.x = Math.sin(t * 0.8) * 0.5; o.position.y = 0.1 + Math.abs(Math.sin(t * 3)) * 0.15; o.rotation.z = -t * 3; }}><B c="#f8fafc">{sph(0.08)}</B></Anim>
    </>);
    case 'deliverybot': return g(<Anim fn={(o, t) => { o.rotation.y = Math.sin(t * 0.5) * 0.6; }}>
      <B p={[0, 0.3, 0]} c="#f8fafc" ro={0.3}>{box(0.45, 0.35, 0.6)}</B>
      <B p={[0, 0.49, 0]} c={color}>{box(0.46, 0.04, 0.61)}</B>
      <B p={[0, 0.32, 0.301]} c="#0f172a" e={0.2}>{box(0.3, 0.12, 0.01)}</B>
      {[-0.07, 0.07].map(x => <B key={x} p={[x, 0.33, 0.307]} c="#22d3ee" e={1.5}>{sph(0.025, 8, 6)}</B>)}
      <B p={[0.15, 0.75, -0.2]} c="#f97316" e={0.6}>{cyl(0.01, 0.01, 0.5, 6)}</B>
      <Wheels xs={[-0.2, 0, 0.2]} z={0.24} r={0.08} />
    </Anim>);
    case 't_chamchuri': return g(<>
      <B p={[0, 0.7, 0]} c="#57381f" ro={0.9}>{cyl(0.14, 0.24, 1.4, 10)}</B>
      {[[-0.4, 1.3, 0.2], [0.45, 1.35, -0.1], [0, 1.45, -0.35]].map(([x, y, z], i) => <B key={i} p={[x * 0.5, y - 0.1, z * 0.5]} r={[z, 0, -x]} c="#57381f">{cyl(0.05, 0.08, 0.6, 6)}</B>)}
      <B p={[0, 1.85, 0]} s={[1, 0.42, 1]} c="#15803d" ro={0.9}>{sph(1.05, 16, 12)}</B>
      {[[-0.55, 1.75, 0.3], [0.5, 1.8, 0.35], [0.1, 2.05, -0.4], [-0.3, 1.95, -0.45]].map(([x, y, z], i) => <B key={'l' + i} p={[x, y, z]} s={[1, 0.5, 1]} c="#16a34a" ro={0.9}>{sph(0.5, 12, 10)}</B>)}
      {Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, rr = 0.4 + (i % 4) * 0.15; return <B key={'f' + i} p={[Math.cos(a) * rr, 2.25 - (i % 3) * 0.08, Math.sin(a) * rr]} c="#f472b6" e={0.2}>{sph(0.05, 6, 5)}</B>; })}
    </>);
    case 'tuktuk': return g(<>
      <B p={[0.05, 0.42, 0]} c="#1d4ed8">{box(0.7, 0.4, 0.6)}</B>
      <B p={[0.05, 0.9, 0]} c={color}>{box(0.8, 0.06, 0.66)}</B>
      {[[-0.3, 0.3], [0.38, 0.3], [-0.3, -0.3], [0.38, -0.3]].map(([x, z]) => <B key={`${x}${z}`} p={[x, 0.68, z * 0.95]} c="#cbd5e1" m={0.8}>{cyl(0.015, 0.015, 0.45, 6)}</B>)}
      <B p={[0.42, 0.42, 0]} c="#facc15">{box(0.12, 0.25, 0.5)}</B>
      <B p={[0.5, 0.48, 0]} c="#fde68a" e={0.8}>{sph(0.05, 8, 6)}</B>
      <B p={[-0.1, 0.48, 0]} c="#7f1d1d">{box(0.35, 0.12, 0.5)}</B>
      <Wheels xs={[-0.22]} z={0.3} r={0.11} /><B p={[0.42, 0.11, 0]} r={[PI / 2, 0, 0]} c="#111827">{cyl(0.11, 0.11, 0.08, 12)}</B>
    </>);
    case 'clocktower': return g(<>
      <B p={[0, 0.15, 0]} c="#a8a29e">{box(1.4, 0.3, 1.4)}</B>
      <B p={[0, 1.4, 0]} c="#e7e5e4">{box(0.9, 2.3, 0.9)}</B>
      {[0, 1, 2, 3].map(i => <group key={i} rotation={[0, (i * PI) / 2, 0]}><group position={[0, 2.2, 0.455]}>
        <B c="#f8fafc" e={0.3}>{<circleGeometry args={[0.3, 24]} />}</B>
        <Anim fn={(o, t) => { o.rotation.z = -t * 0.5; }}><B p={[0, 0.1, 0.01]} c="#111827">{box(0.025, 0.22, 0.01)}</B></Anim>
        <Anim fn={(o, t) => { o.rotation.z = -t * 0.05; }}><B p={[0, 0.06, 0.012]} c="#111827">{box(0.035, 0.14, 0.01)}</B></Anim>
      </group></group>)}
      <B p={[0, 2.85, 0]} c="#7f1d1d">{<coneGeometry args={[0.7, 0.8, 4]} />}</B>
      <B p={[0, 3.35, 0]} {...GOLD}>{sph(0.08)}</B>
    </>);
    case 'controltower': return g(<>
      <B p={[0, 1.1, 0]} c="#cbd5e1">{cyl(0.3, 0.45, 2.2, 14)}</B>
      <B p={[0, 2.4, 0]} c="#334155">{cyl(0.75, 0.55, 0.45, 12)}</B>
      <B p={[0, 2.45, 0]} c="#7dd3fc" e={0.4} ro={0.1} m={0.5}>{cyl(0.76, 0.6, 0.3, 12)}</B>
      <B p={[0, 2.7, 0]} c="#1e293b">{cyl(0.8, 0.8, 0.06, 12)}</B>
      <Anim fn={(o, t) => { o.rotation.y = t * 1.5; }} position={[0, 2.9, 0]}><B p={[0, 0.05, 0]} c="#e2e8f0" m={0.7}>{box(0.6, 0.05, 0.12)}</B></Anim>
      <B p={[0, 3.1, 0]} c="#ef4444" e={1.5}>{sph(0.06)}</B>
    </>);
    case 'icecart': return g(<>
      <B p={[0, 0.45, 0]} c="#fbcfe8">{box(0.7, 0.4, 0.45)}</B>
      <B p={[0, 0.66, 0]} c="#7dd3fc" op={0.6}>{box(0.6, 0.05, 0.4)}</B>
      {['#fef08a', '#f472b6', '#a16207'].map((c, i) => <B key={c} p={[-0.18 + i * 0.18, 0.72, 0]} c={c}>{sph(0.07, 10, 8)}</B>)}
      <B p={[0.25, 1.0, 0]} c="#94a3b8">{cyl(0.012, 0.012, 0.7, 6)}</B>
      <B p={[0.25, 1.35, 0]} c={color}>{<coneGeometry args={[0.45, 0.25, 10, 1, true]} />}</B>
      <Wheels xs={[-0.25, 0.25]} z={0.25} r={0.1} />
    </>);
    case 'lighthouse': return g(<>
      <B p={[0, 0.15, 0]} c="#78716c" ro={0.9}>{cyl(0.9, 1.0, 0.3, 12)}</B>
      {[0, 1, 2, 3].map(i => <B key={i} p={[0, 0.55 + i * 0.55, 0]} c={i % 2 ? '#dc2626' : '#f8fafc'}>{cyl(0.42 - (i + 1) * 0.04, 0.42 - i * 0.04, 0.55, 14)}</B>)}
      <B p={[0, 2.6, 0]} c="#1f2937">{cyl(0.4, 0.4, 0.06, 14)}</B>
      <B p={[0, 2.82, 0]} c="#fde68a" e={1.3} op={0.85}>{cyl(0.22, 0.22, 0.38, 12)}</B>
      <B p={[0, 3.1, 0]} c="#1f2937">{<coneGeometry args={[0.3, 0.3, 12]} />}</B>
      <Anim fn={(o, t) => { o.rotation.y = t * 1.2; }} position={[0, 2.82, 0]}><B p={[1.2, 0, 0]} r={[0, 0, PI / 2]} c="#fef9c3" e={1} op={0.25}>{<coneGeometry args={[0.35, 2.2, 12, 1, true]} />}</B></Anim>
    </>);
    case 'dronehub': return g(<>
      <B p={[0, 0.06, 0]} c="#334155">{box(0.85, 0.12, 0.85)}</B>
      <B p={[0, 0.125, 0]} r={[-PI / 2, 0, 0]} c="#22d3ee" e={0.9}>{<ringGeometry args={[0.25, 0.3, 20]} />}</B>
      <B p={[0, 0.126, 0]} c="#f8fafc">{box(0.05, 0.005, 0.25)}</B>
      <Anim fn={(o, t) => { o.position.y = 0.5 + Math.sin(t * 1.5) * 0.25; o.rotation.y = t; }}>
        <B c="#1f2937">{box(0.18, 0.06, 0.18)}</B>
        {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => <group key={`${x}${z}`}><B p={[x * 0.12, 0, z * 0.12]} r={[0, PI / 4, 0]} c="#475569">{box(0.18, 0.02, 0.03)}</B><B p={[x * 0.18, 0.03, z * 0.18]} c="#94a3b8" op={0.6}>{cyl(0.07, 0.07, 0.01, 12)}</B></group>)}
      </Anim>
    </>);
    case 'pool': return g(<>
      <B p={[0, 0.07, 0]} c="#e7e5e4">{box(1.95, 0.14, 1.95)}</B>
      <B p={[0, 0.12, 0]} c="#0ea5e9" e={0.25} ro={0.1} m={0.2} op={0.9}>{box(1.6, 0.06, 1.6)}</B>
      {[-0.4, 0, 0.4].map(x => <B key={x} p={[x, 0.155, 0]} c={x ? '#f8fafc' : color}>{box(0.03, 0.01, 1.55)}</B>)}
      {[-0.15, 0.15].map(x => <B key={x} p={[x, 0.4, 0.86]} c="#cbd5e1" m={0.9}>{<torusGeometry args={[0.12, 0.015, 6, 12, PI]} />}</B>)}
      <B p={[0.85, 0.3, -0.85]} c="#f8fafc">{box(0.1, 0.35, 0.1)}</B>
      <B p={[-0.6, 0.18, 0.6]} c="#f97316">{<torusGeometry args={[0.12, 0.04, 8, 16]} />}</B>
    </>);
    case 'trainloco': return g(<>
      {[-0.3, 0.3].map(z => <B key={z} p={[0, 0.03, z]} c="#78716c" m={0.8}>{box(1.95, 0.04, 0.05)}</B>)}
      {Array.from({ length: 7 }, (_, i) => <B key={i} p={[-0.9 + i * 0.3, 0.01, 0]} c="#57381f">{box(0.1, 0.02, 0.8)}</B>)}
      <B p={[-0.15, 0.5, 0]} c="#1e3a8a">{box(1.3, 0.55, 0.6)}</B>
      <B p={[-0.15, 0.5, 0]} c={color}>{box(1.31, 0.08, 0.61)}</B>
      <B p={[0.55, 0.6, 0]} c="#1e3a8a">{box(0.35, 0.75, 0.62)}</B>
      <B p={[0.73, 0.75, 0]} c="#bae6fd" ro={0.1}>{box(0.01, 0.25, 0.5)}</B>
      <B p={[0.73, 0.4, 0]} c="#fde68a" e={1.2}>{sph(0.06, 8, 6)}</B>
      <B p={[-0.5, 0.9, 0]} c="#111827">{cyl(0.06, 0.08, 0.25, 8)}</B>
      <Wheels xs={[-0.6, -0.2, 0.2, 0.55]} z={0.3} r={0.12} y={0.17} />
    </>);
    case 'basketball': return g(<>
      <B p={[0, 0.05, -0.2]} c="#1f2937">{box(0.3, 0.1, 0.3)}</B>
      <B p={[0, 0.9, -0.2]} c="#475569" m={0.7}>{cyl(0.04, 0.04, 1.7, 8)}</B>
      <B p={[0, 1.65, -0.12]} c="#f8fafc">{box(0.6, 0.4, 0.03)}</B>
      <B p={[0, 1.6, -0.1]} c={color}>{box(0.22, 0.16, 0.01)}</B>
      <B p={[0, 1.48, 0.03]} r={[PI / 2, 0, 0]} c="#ea580c">{<torusGeometry args={[0.1, 0.012, 6, 16]} />}</B>
      <B p={[0, 1.38, 0.03]} c="#f8fafc" op={0.5}>{cyl(0.1, 0.07, 0.18, 10)}</B>
      <B p={[0.25, 0.1, 0.25]} c="#ea580c">{sph(0.1)}</B>
    </>);
    case 'japangarden': return g(<>
      <B p={[0, 0.03, 0]} c="#e7e5e4" ro={1}>{box(1.95, 0.06, 1.95)}</B>
      {[0.2, 0.4, 0.6].map(r => <B key={r} p={[0.3, 0.062, 0.3]} r={[-PI / 2, 0, 0]} c="#d6d3d1">{<ringGeometry args={[r, r + 0.03, 24]} />}</B>)}
      <B p={[0.3, 0.18, 0.3]} s={[1, 0.7, 0.9]} c="#57534e" ro={0.9}>{<dodecahedronGeometry args={[0.18]} />}</B>
      <B p={[-0.55, 0.15, 0.5]} s={[1.3, 0.6, 1]} c="#78716c" ro={0.9}>{<dodecahedronGeometry args={[0.16]} />}</B>
      <group position={[-0.5, 0, -0.5]}><B p={[0, 0.35, 0]} c="#57534e">{cyl(0.06, 0.08, 0.6, 6)}</B><B p={[0, 0.7, 0]} c="#57534e">{<coneGeometry args={[0.18, 0.15, 4]} />}</B><B p={[0, 0.58, 0]} c="#fde68a" e={0.8}>{box(0.1, 0.1, 0.1)}</B></group>
      <group position={[0.55, 0, -0.55]}><B p={[0, 0.3, 0]} c="#57381f">{cyl(0.04, 0.06, 0.6, 6)}</B><B p={[0, 0.7, 0]} s={[1, 0.45, 1]} c="#b91c1c">{sph(0.35, 12, 10)}</B></group>
      <B p={[-0.1, 0.07, 0.75]} s={[1, 1, 0.5]} c="#0ea5e9" op={0.8}>{cyl(0.35, 0.35, 0.02, 16)}</B>
    </>);
    case 'cargoship': return g(<>
      <B p={[0, 0.04, 0]} c="#0369a1" e={0.15} op={0.9}>{box(1.95, 0.08, 1.95)}</B>
      <B p={[-0.75, 0.15, 0]} c="#78716c">{box(0.4, 0.3, 1.9)}</B>
      <group position={[0.25, 0, 0]}>
        <B p={[0, 0.22, 0]} c="#1e3a8a">{box(0.6, 0.3, 1.6)}</B>
        <B p={[0, 0.22, 0.85]} r={[0, PI / 4, 0]} c="#1e3a8a">{box(0.42, 0.3, 0.42)}</B>
        {[-0.45, -0.1, 0.25].map((z, i) => [0, 1].map(j => <B key={`${z}${j}`} p={[0, 0.47 + j * 0.18, z]} c={['#dc2626', color, '#16a34a', '#f59e0b'][(i + j) % 4]}>{box(0.5, 0.16, 0.3)}</B>))}
        <B p={[0, 0.6, -0.65]} c="#f8fafc">{box(0.5, 0.5, 0.25)}</B>
        <B p={[0, 0.95, -0.7]} c="#111827">{cyl(0.05, 0.05, 0.2, 8)}</B>
      </group>
      <B p={[-0.75, 0.9, -0.5]} c="#f59e0b">{box(0.08, 1.2, 0.08)}</B>
      <B p={[-0.4, 1.45, -0.5]} c="#f59e0b">{box(0.8, 0.08, 0.08)}</B>
    </>);
    case 'gong': return g(<>
      {[-0.35, 0.35].map(x => <B key={x} p={[x, 0.55, 0]} c="#7f1d1d">{box(0.07, 1.1, 0.07)}</B>)}
      <B p={[0, 1.1, 0]} c="#7f1d1d">{box(0.85, 0.08, 0.1)}</B>
      <Anim fn={(o, t) => { o.rotation.x = Math.sin(t * 1.5) * 0.06; }} position={[0, 1.05, 0]}><B p={[0, -0.04, 0]} c="#94a3b8">{cyl(0.008, 0.008, 0.08, 4)}</B><B p={[0, -0.38, 0]} r={[PI / 2, 0, 0]} {...GOLD}>{cyl(0.3, 0.3, 0.04, 24)}</B><B p={[0, -0.38, 0.025]} r={[PI / 2, 0, 0]} c="#b45309" m={0.9}>{cyl(0.09, 0.09, 0.03, 16)}</B></Anim>
      <B p={[0.3, 0.1, 0.25]} r={[0, 0, 0.6]} c="#57381f">{cyl(0.02, 0.02, 0.4, 6)}</B>
    </>);
    case 'solarfarm': return g(<>
      {[-0.5, 0.5].flatMap(x => [-0.5, 0.5].map(z => <group key={`${x}${z}`} position={[x, 0, z]}><B p={[0, 0.25, 0]} c="#94a3b8">{cyl(0.03, 0.03, 0.5, 6)}</B><B p={[0, 0.52, 0]} r={[-0.5, 0, 0]} c="#1e3a8a" m={0.6} ro={0.2}>{box(0.8, 0.03, 0.6)}</B>
        {[-0.2, 0, 0.2].map(dx => <B key={dx} p={[dx, 0.535, 0.01]} r={[-0.5, 0, 0]} c="#93c5fd">{box(0.01, 0.005, 0.58)}</B>)}</group>))}
      <B p={[0, 0.2, 0]} c={color}>{box(0.2, 0.4, 0.2)}</B>
      <B p={[0, 0.45, 0]} c="#22c55e" e={1}>{sph(0.05, 8, 6)}</B>
    </>);
    case 'cargoplane': return g(<group rotation={[0, PI / 4, 0]}>
      <B p={[0, 0.45, 0]} r={[0, 0, PI / 2]} c="#f8fafc">{cyl(0.22, 0.2, 2.0, 14)}</B>
      <B p={[1.02, 0.45, 0]} r={[0, 0, -PI / 2]} c="#f8fafc">{<coneGeometry args={[0.2, 0.25, 14]} />}</B>
      <B p={[1.0, 0.52, 0]} c="#0f172a">{box(0.1, 0.07, 0.3)}</B>
      <B p={[0.05, 0.45, 0]} c="#e2e8f0">{box(0.45, 0.04, 2.0)}</B>
      <B p={[-0.9, 0.8, 0]} c={color}>{box(0.3, 0.55, 0.04)}</B>
      <B p={[-0.9, 0.55, 0]} c="#e2e8f0">{box(0.25, 0.03, 0.75)}</B>
      {[-0.6, 0.6].map(z => <B key={z} p={[0.1, 0.35, z]} r={[0, 0, PI / 2]} c="#94a3b8" m={0.7}>{cyl(0.08, 0.08, 0.3, 10)}</B>)}
      <B p={[0, 0.45, 0.21]} c={color}>{box(1.6, 0.06, 0.01)}</B>
      {[[0.7, 0], [-0.2, 0.25], [-0.2, -0.25]].map(([x, z]) => <B key={`${x}${z}`} p={[x, 0.1, z]} r={[PI / 2, 0, 0]} c="#111827">{cyl(0.07, 0.07, 0.05, 10)}</B>)}
    </group>);
    case 'glassdome': return g(<>
      <B p={[0, 0.06, 0]} c="#a8a29e">{cyl(0.95, 0.95, 0.12, 24)}</B>
      <B p={[0, 0.12, 0]} c="#bae6fd" ro={0.05} m={0.3} op={0.35}>{<sphereGeometry args={[0.9, 20, 12, 0, PI * 2, 0, PI / 2]} />}</B>
      {[0, 1, 2, 3].map(i => <B key={i} p={[0, 0.12, 0]} r={[0, (i * PI) / 4, 0]} c="#e2e8f0" m={0.8}>{<torusGeometry args={[0.9, 0.012, 4, 24, PI]} />}</B>)}
      <B p={[0, 0.5, 0]} c="#57381f">{cyl(0.05, 0.07, 0.6, 6)}</B>
      <B p={[0, 0.85, 0]} c="#16a34a">{sph(0.3)}</B>
      {[[-0.45, 0.25], [0.45, -0.2], [0.2, 0.5]].map(([x, z]) => <B key={`${x}${z}`} p={[x, 0.25, z]} c={x > 0 ? '#f472b6' : '#22c55e'}>{sph(0.16, 10, 8)}</B>)}
    </>);
    case 'mascot': return g(<Anim fn={(o, t) => { o.rotation.y = Math.sin(t * 0.7) * 0.3; o.position.y = Math.abs(Math.sin(t * 1.4)) * 0.05; }}>
      <B p={[0, 0.15, 0]} c="#334155">{cyl(0.7, 0.8, 0.3, 16)}</B>
      <B p={[0, 0.9, 0]} s={[1, 1.1, 0.9]} c={color}>{sph(0.55, 16, 12)}</B>
      <B p={[0, 1.0, 0.42]} s={[1, 0.8, 0.5]} c="#f8fafc">{sph(0.3, 12, 10)}</B>
      <B p={[0, 1.75, 0]} c={color}>{sph(0.42, 16, 12)}</B>
      {[-0.32, 0.32].map(x => <B key={x} p={[x, 2.1, 0]} c={color}>{sph(0.14, 10, 8)}</B>)}
      {[-0.14, 0.14].map(x => <B key={'e' + x} p={[x, 1.82, 0.38]} c="#111827">{sph(0.06, 8, 6)}</B>)}
      <B p={[0, 1.66, 0.4]} r={[0, 0, PI]} c="#111827">{<torusGeometry args={[0.1, 0.02, 6, 12, PI]} />}</B>
      {[-1, 1].map(k => <B key={'a' + k} p={[k * 0.6, 1.15, 0]} r={[0, 0, k * -0.9]} c={color}>{cyl(0.1, 0.12, 0.5, 8)}</B>)}
      <B p={[0, 2.3, 0]} {...GOLD}>{<coneGeometry args={[0.12, 0.2, 5]} />}</B>
    </Anim>);
    case 'hologlobe': return g(<>
      <B p={[0, 0.1, 0]} c="#1e293b" m={0.7}>{cyl(0.3, 0.35, 0.2, 16)}</B>
      <B p={[0, 0.21, 0]} c="#22d3ee" e={1.2}>{cyl(0.25, 0.25, 0.02, 16)}</B>
      <Anim fn={(o, t) => { o.rotation.y = t * 0.6; o.position.y = 0.75 + Math.sin(t * 1.2) * 0.05; }}>
        <mesh><sphereGeometry args={[0.38, 16, 12]} /><meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.7} toneMapped={false} /></mesh>
        <B c="#0ea5e9" e={0.8} op={0.3}>{sph(0.36, 16, 12)}</B>
        <B r={[PI / 2.4, 0, 0]} c="#fde68a" e={1}>{<torusGeometry args={[0.5, 0.01, 6, 32]} />}</B>
      </Anim>
    </>);
    case 'thaisala': return g(<>
      <B p={[0, 0.1, 0]} c="#e7e5e4">{box(1.9, 0.2, 1.9)}</B>
      {[[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].map(([x, z]) => <B key={`${x}${z}`} p={[x, 0.75, z]} c="#f8fafc">{box(0.12, 1.1, 0.12)}</B>)}
      <B p={[0, 1.33, 0]} c="#b91c1c">{box(1.7, 0.06, 1.7)}</B>
      {[0, PI / 2].map(r => <group key={r} rotation={[0, r, 0]}><B p={[0, 1.65, 0]} c="#b91c1c">{<cylinderGeometry args={[0.02, 1.0, 0.6, 4, 1, false, PI / 4]} />}</B><B p={[0, 1.6, 0]} c="#16a34a">{<cylinderGeometry args={[0.02, 0.85, 0.5, 4, 1, false, PI / 4]} />}</B></group>)}
      <B p={[0, 2.05, 0]} {...GOLD}>{<coneGeometry args={[0.15, 0.7, 8]} />}</B>
      {[[0.95, 0], [-0.95, 0], [0, 0.95], [0, -0.95]].map(([x, z]) => <B key={'c' + x + z} p={[x * 0.9, 1.45, z * 0.9]} {...GOLD}>{<coneGeometry args={[0.04, 0.2, 6]} />}</B>)}
    </>);
    case 'bullettrain': return g(<>
      <B p={[0, 0.05, 0]} c="#94a3b8">{box(1.95, 0.1, 0.6)}</B>
      <Anim fn={(o, t) => { o.position.x = Math.sin(t * 0.5) * 0.15; }}>
        <B p={[-0.15, 0.4, 0]} c="#f8fafc" ro={0.2}>{box(1.4, 0.5, 0.5)}</B>
        <B p={[0.6, 0.38, 0]} r={[0, 0, -PI / 2]} s={[1, 1, 0.9]} c="#f8fafc" ro={0.2}>{<coneGeometry args={[0.27, 0.55, 14]} />}</B>
        <B p={[-0.15, 0.35, 0]} c="#1d4ed8">{box(1.41, 0.06, 0.51)}</B>
        <B p={[-0.15, 0.52, 0]} c="#0f172a">{box(1.3, 0.1, 0.505)}</B>
        <B p={[0.58, 0.5, 0]} r={[0, 0, -0.4]} c="#0f172a">{box(0.22, 0.08, 0.36)}</B>
        <B p={[-0.15, 0.25, 0]} c={color}>{box(1.41, 0.03, 0.51)}</B>
      </Anim>
    </>);
    case 'auroratower': return g(<>
      <B p={[0, 0.1, 0]} c="#1e293b">{cyl(0.8, 0.9, 0.2, 16)}</B>
      <B p={[0, 1.4, 0]} c="#e0f2fe" m={0.5} ro={0.1} op={0.85}>{cyl(0.12, 0.4, 2.4, 6)}</B>
      {[0, 1, 2].map(i => <Anim key={i} fn={(o, t) => { o.rotation.y = t * (0.5 + i * 0.3) * (i % 2 ? -1 : 1); }} position={[0, 0.9 + i * 0.7, 0]}>
        <B r={[PI / 2, 0, 0]} c={['#22d3ee', '#a78bfa', '#4ade80'][i]} e={1.4} op={0.8}>{<torusGeometry args={[0.55 - i * 0.1, 0.03, 6, 28]} />}</B></Anim>)}
      <B p={[0, 2.75, 0]} c="#f0abfc" e={1.5}>{<octahedronGeometry args={[0.2]} />}</B>
      <B p={[0, 3.4, 0]} c="#a78bfa" e={1} op={0.2}>{<coneGeometry args={[0.6, 1.4, 16, 1, true]} />}</B>
    </>);
    case 'goldfountain': return g(<>
      <B p={[0, 0.12, 0]} {...GOLD}>{cyl(0.95, 0.95, 0.24, 24)}</B>
      <B p={[0, 0.2, 0]} c="#38bdf8" e={0.3} op={0.85}>{cyl(0.85, 0.85, 0.12, 24)}</B>
      <B p={[0, 0.55, 0]} {...GOLD}>{cyl(0.12, 0.18, 0.6, 12)}</B>
      <B p={[0, 0.9, 0]} {...GOLD}>{cyl(0.45, 0.25, 0.12, 18)}</B>
      <B p={[0, 1.2, 0]} {...GOLD}>{cyl(0.06, 0.1, 0.5, 10)}</B>
      <B p={[0, 1.5, 0]} c="#fef9c3" e={1}>{sph(0.12)}</B>
      <Anim fn={(o, t) => { o.children.forEach((c, i) => { const k = ((t * 0.8 + i / 8) % 1); c.position.set(Math.cos(i * 0.785) * 0.45 * k, 1.0 + Math.sin(k * PI) * 0.4, Math.sin(i * 0.785) * 0.45 * k); }); }}>
        {Array.from({ length: 8 }, (_, i) => <B key={i} c="#bae6fd" e={0.6}>{sph(0.04, 6, 5)}</B>)}
      </Anim>
    </>);
    case 'diamondtree': return g(<>
      <B p={[0, 0.1, 0]} c="#e2e8f0" m={0.8}>{cyl(0.25, 0.3, 0.2, 12)}</B>
      <B p={[0, 0.55, 0]} c="#f1f5f9" m={1} ro={0.15}>{cyl(0.04, 0.07, 0.8, 8)}</B>
      {Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, y = 0.85 + (i % 3) * 0.22, rr = 0.28 - (i % 3) * 0.06; return <B key={i} p={[Math.cos(a) * rr, y, Math.sin(a) * rr]} c={['#e0f2fe', '#ddd6fe', '#fce7f3'][i % 3]} e={0.7} ro={0.05} op={0.9}>{<octahedronGeometry args={[0.13]} />}</B>; })}
      <Anim fn={(o, t) => { o.rotation.y = t; }} position={[0, 1.55, 0]}><B c="#fef9c3" e={1.6}>{<octahedronGeometry args={[0.1]} />}</B></Anim>
    </>);
    case 'legendstatue': return g(<>
      <B p={[0, 0.2, 0]} c="#1f2937" m={0.4}>{box(1.8, 0.4, 1.8)}</B>
      <B p={[0, 0.45, 0]} c="#334155">{box(1.5, 0.1, 1.5)}</B>
      <B p={[0, 0.25, 0.905]} c={color} e={0.5}>{box(1.2, 0.18, 0.01)}</B>
      {[-0.45, 0, 0.45].map((x, i) => <group key={x} position={[x, 0.5, i === 1 ? -0.1 : 0.1]} scale={i === 1 ? 1.15 : 1}>
        <B p={[0, 0.35, 0]} {...GOLD}>{cyl(0.14, 0.18, 0.6, 10)}</B>
        <B p={[0, 0.8, 0]} {...GOLD}>{sph(0.15)}</B>
        <B p={[i - 1 ? 0.2 * (i - 1) : 0.12, 0.85, 0]} r={[0, 0, i - 1 ? (1 - i) * 0.6 : -0.3]} {...GOLD}>{cyl(0.04, 0.05, 0.45, 8)}</B>
      </group>)}
      <Anim fn={(o, t) => { o.rotation.y = t * 0.8; o.position.y = 2.15 + Math.sin(t * 1.5) * 0.06; }}><B {...GOLD}>{<torusGeometry args={[0.16, 0.035, 8, 20]} />}</B><B c="#fef9c3" e={1.5}>{<octahedronGeometry args={[0.08]} />}</B></Anim>
    </>);
    default: return null;
  }
}
