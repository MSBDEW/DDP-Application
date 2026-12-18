/** v0.27 (Dew 2026-12-18): meshes for the 31 character items of Lv16–30 — realistic workwear, Thai touches and gala pieces. */
import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';

const PI = Math.PI;
type V3 = [number, number, number];
function M({ p, r, s, c, e, ei = 0.6, metal, rough, children, op, side }: { p?: V3; r?: V3; s?: V3 | number; c: string; e?: string; ei?: number; metal?: number; rough?: number; children: ReactNode; op?: number; side?: number }) {
  return <mesh position={p} rotation={r} scale={s as any}>{children}<meshStandardMaterial color={c} emissive={e ?? '#000'} emissiveIntensity={e ? ei : 0} metalness={metal ?? 0} roughness={rough ?? 0.6} transparent={op !== undefined} opacity={op ?? 1} side={side as any} /></mesh>;
}
const GOLD = { c: '#fbbf24', metal: 0.55, rough: 0.3, e: '#d97706', ei: 0.35 };

export const HIDE_HAIR_V27 = ['whitehelmet', 'captain', 'ngob', 'fedora'];

export function HatV27({ id, color }: { id?: string; color: string }) {
  switch (id) {
    case 'whitehelmet': return <group position={[0, 1.16, 0]}>
      <M c="#f8fafc" rough={0.25}><sphereGeometry args={[0.37, 18, 10, 0, PI * 2, 0, PI / 2]} /></M>
      <M p={[0, 0.02, 0.12]} s={[1, 1, 1.25]} c="#f8fafc" rough={0.25}><cylinderGeometry args={[0.4, 0.4, 0.03, 22]} /></M>
      <M p={[0, 0.3, 0]} c="#e2e8f0"><boxGeometry args={[0.06, 0.1, 0.62]} /></M>
      <M p={[0, 0.17, 0.33]} r={[-0.45, 0, 0]} c={color}><planeGeometry args={[0.16, 0.08]} /></M>
    </group>;
    case 'beret': return <group position={[0.04, 1.24, -0.02]} rotation={[0, 0, -0.25]}>
      <M s={[1, 0.32, 1]} c="#7f1d1d" rough={0.85}><sphereGeometry args={[0.37, 18, 12]} /></M>
      <M p={[0, 0.11, 0]} c="#450a0a"><cylinderGeometry args={[0.015, 0.02, 0.06, 6]} /></M>
    </group>;
    case 'ngob': return <group position={[0, 1.2, 0]}>
      <M p={[0, 0.16, 0]} c="#d6b370" rough={0.9}><coneGeometry args={[0.62, 0.38, 24, 1, true]} /></M>
      {[0.06, 0.16, 0.26].map(y => <M key={y} p={[0, y, 0]} r={[PI / 2, 0, 0]} c="#a16207"><torusGeometry args={[0.62 * (1 - (y - 0.0) / 0.38) * 0.98 + 0.005, 0.008, 4, 28]} /></M>)}
      <M p={[0, 0.0, 0]} c="#7c2d12"><cylinderGeometry args={[0.3, 0.3, 0.05, 16, 1, true]} /></M>
    </group>;
    case 'captain': return <group position={[0, 1.2, 0]}>
      <M p={[0, 0.07, 0]} c="#f8fafc"><cylinderGeometry args={[0.36, 0.31, 0.16, 20]} /></M>
      <M p={[0, 0.0, 0]} c="#111827"><cylinderGeometry args={[0.315, 0.315, 0.08, 20]} /></M>
      <M p={[0, -0.02, 0.3]} r={[0.35, 0, 0]} s={[1, 1, 0.6]} c="#111827" metal={0.5} rough={0.2}><cylinderGeometry args={[0.24, 0.24, 0.02, 16, 1, false, -PI / 2, PI]} /></M>
      <M p={[0, 0.06, 0.33]} {...GOLD}><boxGeometry args={[0.16, 0.06, 0.02]} /></M>
      <M p={[0, 0.0, 0.32]} {...GOLD}><boxGeometry args={[0.44, 0.015, 0.02]} /></M>
    </group>;
    case 'fedora': return <group position={[0, 1.22, 0]}>
      <M s={[1, 1, 0.85]} c="#57534e"><cylinderGeometry args={[0.52, 0.52, 0.025, 24]} /></M>
      <M p={[0, 0.15, 0]} s={[1, 1, 0.85]} c="#57534e"><cylinderGeometry args={[0.27, 0.31, 0.3, 20]} /></M>
      <M p={[0, 0.3, 0]} s={[1, 0.25, 0.7]} c="#44403c"><sphereGeometry args={[0.2, 12, 8]} /></M>
      <M p={[0, 0.05, 0]} s={[1, 1, 0.85]} c="#1c1917"><cylinderGeometry args={[0.315, 0.315, 0.06, 20, 1, true]} /></M>
    </group>;
    case 'laurel': return <group position={[0, 1.18, 0]}>
      {Array.from({ length: 16 }, (_, i) => { const k = i < 8 ? -1 : 1; const j = i % 8; const a = PI / 2 + k * (0.25 + j * 0.33); return <M key={i} p={[Math.cos(a) * 0.33, 0.02 + j * 0.008, Math.sin(a) * 0.33]} r={[0, -a, k * 0.6]} s={[1, 0.35, 0.5]} {...GOLD}><sphereGeometry args={[0.07, 8, 6]} /></M>; })}
    </group>;
    case 'diamondcrown': return <group position={[0, 1.33, 0]}>
      <M c="#f1f5f9" metal={0.4} rough={0.2} e="#94a3b8" ei={0.5} side={2}><cylinderGeometry args={[0.25, 0.25, 0.16, 18, 1, true]} /></M>
      {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2; return <M key={i} p={[Math.sin(a) * 0.25, 0.15, Math.cos(a) * 0.25]} c="#e0f2fe" e="#7dd3fc" ei={0.9} rough={0.05} op={0.9}><octahedronGeometry args={[0.065]} /></M>; })}
      <M p={[0, 0, 0.255]} c="#2563eb" e="#3b82f6" ei={1}><octahedronGeometry args={[0.05]} /></M>
      <M p={[0, 0.28, 0]} c="#e0f2fe" e="#bae6fd" ei={1.2} op={0.9}><octahedronGeometry args={[0.08]} /></M>
    </group>;
    default: return null;
  }
}

export function FaceV27({ id }: { id?: string }) {
  switch (id) {
    case 'aviator': return <group position={[0, 1.0, 0.31]}>
      {[-0.1, 0.1].map(x => <group key={x} position={[x, -0.01, 0]}><M s={[1, 1.15, 1]} c="#78350f" metal={0.6} rough={0.1} op={0.85}><circleGeometry args={[0.075, 18]} /></M><M s={[1, 1.15, 1]} {...GOLD}><torusGeometry args={[0.075, 0.009, 6, 18]} /></M></group>)}
      <M p={[0, 0.06, 0]} {...GOLD}><boxGeometry args={[0.1, 0.01, 0.01]} /></M>
    </group>;
    case 'arglasses': return <group position={[0, 1.0, 0.31]}>
      <M c="#22d3ee" e="#06b6d4" ei={0.9} op={0.55} rough={0.05}><boxGeometry args={[0.42, 0.1, 0.015]} /></M>
      <M p={[0, 0.06, 0]} c="#1f2937"><boxGeometry args={[0.44, 0.025, 0.03]} /></M>
      <M p={[0.21, 0.0, -0.08]} c="#1f2937"><boxGeometry args={[0.03, 0.04, 0.18]} /></M>
      <M p={[-0.12, 0.01, 0.01]} c="#a5f3fc" e="#67e8f9" ei={1.5}><planeGeometry args={[0.08, 0.03]} /></M>
    </group>;
    case 'mustache': return <group position={[0, 0.9, 0.31]}>
      {[-1, 1].map(k => <M key={k} p={[k * 0.06, 0, 0]} r={[0, 0, k * 0.35]} s={[1.6, 0.6, 0.6]} c="#3f2a14"><sphereGeometry args={[0.045, 10, 8]} /></M>)}
      {[-1, 1].map(k => <M key={'c' + k} p={[k * 0.13, 0.025, 0]} r={[0, 0, k * 1.1]} c="#3f2a14"><torusGeometry args={[0.025, 0.012, 6, 10, PI]} /></M>)}
    </group>;
    case 'goldmask': return <group position={[0, 1.01, 0.3]}>
      <M s={[1, 0.55, 0.4]} {...GOLD}><sphereGeometry args={[0.24, 16, 10, 0, PI * 2, 0, PI / 2]} /></M>
      {[-0.1, 0.1].map(x => <M key={x} p={[x, 0, 0.1]} c="#111827"><circleGeometry args={[0.045, 12]} /></M>)}
      {[-1, 1].map(k => <M key={'f' + k} p={[k * 0.25, 0.07, 0.02]} r={[0, 0, k * -0.5]} c="#a855f7" e="#a855f7" ei={0.4}><coneGeometry args={[0.03, 0.18, 6]} /></M>)}
    </group>;
    case 'diamondglasses': return <group position={[0, 1.0, 0.31]}>
      {[-0.1, 0.1].map(x => <group key={x} position={[x, 0, 0]}><M r={[0, 0, PI / 4]} c="#e0f2fe" e="#7dd3fc" ei={0.5} op={0.7} rough={0.05}><circleGeometry args={[0.08, 4]} /></M><M r={[0, 0, PI / 4]} c="#f1f5f9" metal={1} rough={0.1}><torusGeometry args={[0.08, 0.01, 4, 4]} /></M></group>)}
      <M c="#f1f5f9" metal={1}><boxGeometry args={[0.06, 0.012, 0.01]} /></M>
      {[-0.17, 0.17].map(x => <M key={'g' + x} p={[x, 0.06, 0.01]} c="#fef9c3" e="#fde047" ei={1.5}><octahedronGeometry args={[0.02]} /></M>)}
    </group>;
    default: return null;
  }
}

export function BackV27({ id, color }: { id?: string; color: string }) {
  const flap = useRef<any>(null);
  useFrame(({ clock }) => {
    if (!flap.current) return; const t = clock.elapsedTime;
    if (id === 'velvetcape') flap.current.rotation.x = 0.08 + Math.sin(t * 2.2) * 0.06;
    else if (id === 'bigbanner') flap.current.rotation.y = Math.sin(t * 3) * 0.25;
    else flap.current.children.forEach((c: any, i: number) => { c.rotation.z = (i % 2 ? -1 : 1) * (0.15 + Math.sin(t * (id === 'phoenix' ? 4 : 2)) * 0.12); });
  });
  switch (id) {
    case 'hikingpack': return <group position={[0, 0.52, -0.29]}>
      <M s={[1, 1, 0.8]} c="#15803d" rough={0.8}><boxGeometry args={[0.38, 0.5, 0.22]} /></M>
      <M p={[0, 0.3, -0.02]} r={[0, 0, PI / 2]} c="#78716c"><cylinderGeometry args={[0.07, 0.07, 0.4, 12]} /></M>
      <M p={[0, -0.05, -0.1]} c="#166534"><boxGeometry args={[0.28, 0.2, 0.06]} /></M>
      {[-1, 1].map(k => <M key={k} p={[k * 0.2, -0.05, 0]} c="#57534e"><cylinderGeometry args={[0.04, 0.04, 0.22, 8]} /></M>)}
    </group>;
    case 'parachute': return <group position={[0, 0.55, -0.27]}>
      <M c="#475569" rough={0.7}><boxGeometry args={[0.36, 0.42, 0.14]} /></M>
      <M p={[0, 0.1, -0.075]} c="#ef4444"><boxGeometry args={[0.2, 0.08, 0.01]} /></M>
      <M p={[0.14, -0.1, 0.12]} c="#f97316"><sphereGeometry args={[0.04, 8, 6]} /></M>
      {[-1, 1].map(k => <M key={k} p={[k * 0.12, 0.05, 0.1]} c="#1f2937"><boxGeometry args={[0.04, 0.4, 0.02]} /></M>)}
    </group>;
    case 'velvetcape': return <group ref={flap} position={[0, 0.72, -0.24]}>
      <M p={[0, -0.32, -0.02]} c="#991b1b" rough={0.9}><boxGeometry args={[0.66, 0.78, 0.025]} /></M>
      <M p={[0, -0.32, -0.005]} c="#fde68a" rough={0.4}><boxGeometry args={[0.6, 0.72, 0.01]} /></M>
      <M p={[0, 0.0, 0.02]} r={[PI / 2, 0, 0]} c="#f8fafc" rough={1}><torusGeometry args={[0.2, 0.05, 8, 18]} /></M>
      {Array.from({ length: 5 }, (_, i) => <M key={i} p={[-0.24 + i * 0.12, -0.5, -0.04]} c="#111827"><sphereGeometry args={[0.015, 6, 4]} /></M>)}
    </group>;
    case 'cyberwings': return <group ref={flap} position={[0, 0.62, -0.28]}>
      {[-1, 1].map(k => <group key={k}>{[0, 1, 2].map(j => <M key={j} p={[k * (0.22 + j * 0.1), 0.12 - j * 0.1, 0]} r={[0, 0, k * (0.6 - j * 0.3)]} c="#cbd5e1" metal={0.35} rough={0.35}><boxGeometry args={[0.36 - j * 0.06, 0.06, 0.02]} /></M>)}<M p={[k * 0.42, 0.02, 0.012]} r={[0, 0, k * 0.3]} c="#22d3ee" e="#22d3ee" ei={1.4}><boxGeometry args={[0.28, 0.012, 0.01]} /></M></group>)}
    </group>;
    case 'bigbanner': return <group position={[0.12, 0.5, -0.27]}>
      <M p={[0, 0.4, 0]} c="#e5e7eb" metal={0.6}><cylinderGeometry args={[0.012, 0.012, 1.2, 6]} /></M>
      <group ref={flap} position={[0, 0.82, 0]}><M p={[-0.2, 0, 0]} c={color} side={2}><planeGeometry args={[0.4, 0.26]} /></M><M p={[-0.2, -0.04, 0.002]} c="#fbbf24" side={2}><planeGeometry args={[0.4, 0.04]} /></M></group>
      <M p={[0, 1.02, 0]} {...GOLD}><sphereGeometry args={[0.03, 8, 6]} /></M>
    </group>;
    case 'phoenix': return <group ref={flap} position={[0, 0.64, -0.27]}>
      {[-1, 1].map(k => <group key={k}>{[0, 1, 2, 3].map(j => <M key={j} p={[k * (0.2 + j * 0.09), 0.18 - j * 0.07, 0]} r={[0, 0, k * (0.9 - j * 0.35)]} s={[1, 1, 0.15]} c={['#fde047', '#fb923c', '#ef4444', '#b91c1c'][j]} e={['#facc15', '#f97316', '#dc2626', '#991b1b'][j]} ei={0.9}><coneGeometry args={[0.07, 0.5, 6]} /></M>)}</group>)}
    </group>;
    default: return null;
  }
}

export function HandV27({ id, color }: { id?: string; color: string }) {
  const g = useRef<any>(null);
  useFrame(({ clock }) => { if (g.current && id === 'goldtrophy') g.current.rotation.y = Math.sin(clock.elapsedTime * 2) * 0.3; });
  switch (id) {
    case 'labelprinter': return <group position={[0, 0.04, 0.06]} rotation={[-0.5, 0, 0]}>
      <M c="#facc15"><boxGeometry args={[0.13, 0.22, 0.07]} /></M>
      <M p={[0, 0.05, 0.036]} c="#0f172a" e="#22d3ee" ei={0.3}><planeGeometry args={[0.09, 0.05]} /></M>
      <M p={[0, -0.04, 0.036]} c="#1f2937"><planeGeometry args={[0.09, 0.06]} /></M>
      <M p={[0, 0.13, 0]} c="#f8fafc"><boxGeometry args={[0.07, 0.05, 0.005]} /></M>
    </group>;
    case 'parcel': return <group position={[0, 0.06, 0.1]}>
      <M c="#c19a6b" rough={0.9}><boxGeometry args={[0.26, 0.2, 0.22]} /></M>
      <M p={[0, 0.101, 0]} c="#a16207"><boxGeometry args={[0.27, 0.005, 0.05]} /></M>
      <M p={[0.06, 0.02, 0.111]} c="#f8fafc"><planeGeometry args={[0.1, 0.07]} /></M>
      <M p={[-0.07, 0.04, 0.111]} c="#c8102e"><planeGeometry args={[0.06, 0.03]} /></M>
    </group>;
    case 'mic': return <group position={[0, 0.05, 0.03]}>
      <M p={[0, 0.1, 0]} c="#111827" metal={0.5}><cylinderGeometry args={[0.022, 0.018, 0.22, 10]} /></M>
      <M p={[0, 0.25, 0]} c="#9ca3af" metal={0.8} rough={0.4}><sphereGeometry args={[0.05, 12, 10]} /></M>
      <M p={[0, 0.17, 0]} c={color}><cylinderGeometry args={[0.03, 0.03, 0.04, 10]} /></M>
    </group>;
    case 'goldpen': return <group position={[0, 0.05, 0.04]} rotation={[0.3, 0, 0.6]}>
      <M p={[0, 0.08, 0]} c="#111827" metal={0.6} rough={0.2}><cylinderGeometry args={[0.014, 0.014, 0.18, 8]} /></M>
      <M p={[0, 0.18, 0]} {...GOLD}><cylinderGeometry args={[0.016, 0.016, 0.04, 8]} /></M>
      <M p={[0, -0.03, 0]} {...GOLD}><coneGeometry args={[0.014, 0.04, 8]} /></M>
    </group>;
    case 'binoculars': return <group position={[0, 0.06, 0.08]} rotation={[PI / 2, 0, 0]}>
      {[-0.05, 0.05].map(x => <group key={x} position={[x, 0, 0]}><M c="#1f2937"><cylinderGeometry args={[0.04, 0.045, 0.16, 12]} /></M><M p={[0, 0.081, 0]} c="#38bdf8" metal={0.6} rough={0.05}><circleGeometry args={[0.035, 12]} /></M></group>)}
      <M c="#374151"><boxGeometry args={[0.06, 0.06, 0.04]} /></M>
    </group>;
    case 'goldtrophy': return <group ref={g} position={[0, 0.05, 0.03]}>
      <M p={[0, 0.02, 0]} c="#1f2937"><boxGeometry args={[0.12, 0.05, 0.12]} /></M>
      <M p={[0, 0.09, 0]} {...GOLD}><cylinderGeometry args={[0.02, 0.03, 0.1, 10]} /></M>
      <M p={[0, 0.2, 0]} {...GOLD} side={2}><cylinderGeometry args={[0.09, 0.04, 0.14, 16, 1, true]} /></M>
      {[-1, 1].map(k => <M key={k} p={[k * 0.095, 0.21, 0]} r={[0, 0, k * -0.2]} {...GOLD}><torusGeometry args={[0.035, 0.008, 6, 12, PI]} /></M>)}
      <M p={[0, 0.3, 0]} c="#fef9c3" e="#fde047" ei={1.4}><octahedronGeometry args={[0.025]} /></M>
    </group>;
    default: return null;
  }
}

export const SUIT_LOOK_V27: Record<string, { top: string; sleeve: string; legs: string; shoe?: string }> = {
  techsuit: { top: '#1e40af', sleeve: '#1e40af', legs: '#1e3a8a', shoe: '#292524' },
  thaishirt: { top: '#0f766e', sleeve: '#0f766e', legs: '#f5f5f4', shoe: '#78350f' },
  freezersuit: { top: '#e2e8f0', sleeve: '#e2e8f0', legs: '#cbd5e1', shoe: '#1e293b' },
  f1suit: { top: '#dc2626', sleeve: '#dc2626', legs: '#dc2626', shoe: '#111827' },
  tuxedo: { top: '#0b0b0b', sleeve: '#0b0b0b', legs: '#0b0b0b', shoe: '#000000' },
  captainsuit: { top: '#0f172a', sleeve: '#0f172a', legs: '#0f172a', shoe: '#000000' },
  chakkraphat: { top: '#f8fafc', sleeve: '#f8fafc', legs: '#7c2d12', shoe: '#b45309' },
};

export function SuitDetailV27({ id, color, w }: { id?: string; color: string; w: number }) {
  const r = w * 0.93 + 0.012;
  switch (id) {
    case 'techsuit': return <group>
      {[0.42, 0.56].map(y => <M key={y} p={[0, y, 0]} c="#facc15" e="#facc15" ei={0.4} side={2}><cylinderGeometry args={[r * (1 - (y - 0.3) * 0.2) + 0.004, r * (1 - (y - 0.3) * 0.2) + 0.004, 0.035, 18, 1, true]} /></M>)}
      <M p={[0, 0.3, 0]} c="#292524" side={2}><cylinderGeometry args={[r + 0.012, r + 0.012, 0.05, 18, 1, true]} /></M>
      <M p={[0.1, 0.3, r + 0.01]} c="#9ca3af" metal={0.8}><boxGeometry args={[0.06, 0.08, 0.03]} /></M>
      <M p={[-0.1, 0.6, r * 0.88]} c={color}><planeGeometry args={[0.07, 0.05]} /></M>
    </group>;
    case 'thaishirt': return <group>
      {Array.from({ length: 8 }, (_, i) => { const a = -1.2 + (i % 4) * 0.8; const y = i < 4 ? 0.42 : 0.56; return <M key={i} p={[Math.sin(a) * (r + 0.002), y, Math.cos(a) * (r + 0.002)]} r={[0, a, PI / 4]} c="#fbbf24" metal={0.5}><planeGeometry args={[0.05, 0.05]} /></M>; })}
      <M p={[0, 0.49, r * 0.93]} c="#115e59"><boxGeometry args={[0.012, 0.36, 0.01]} /></M>
      <M p={[0, 0.68, 0.05]} r={[PI / 2 - 0.2, 0, 0]} c="#0f766e"><torusGeometry args={[0.12, 0.025, 6, 16, PI]} /></M>
    </group>;
    case 'freezersuit': return <group>
      <M p={[0, 0.72, -0.05]} s={[1, 0.7, 1]} c="#cbd5e1" rough={0.9}><torusGeometry args={[0.13, 0.06, 8, 18]} /></M>
      {[0.36, 0.48, 0.6].map(y => <M key={y} p={[0, y, 0]} r={[PI / 2, 0, 0]} c="#94a3b8"><torusGeometry args={[r * (1 - (y - 0.3) * 0.25) + 0.01, 0.018, 6, 20]} /></M>)}
      <M p={[0, 0.48, r * 0.95]} c="#334155"><boxGeometry args={[0.015, 0.36, 0.01]} /></M>
      <M p={[0.11, 0.56, r * 0.9]} c="#38bdf8" e="#38bdf8" ei={0.4}><planeGeometry args={[0.06, 0.04]} /></M>
    </group>;
    case 'f1suit': return <group>
      <M p={[0, 0.48, r * 0.95]} c="#f8fafc"><boxGeometry args={[0.06, 0.38, 0.005]} /></M>
      {[[-0.12, 0.58, '#facc15'], [0.12, 0.58, '#22c55e'], [0.1, 0.42, '#111827']].map(([x, y, c]: any) => <M key={c} p={[x, y, r * 0.9]} c={c}><planeGeometry args={[0.08, 0.04]} /></M>)}
      <M p={[0, 0.7, 0]} r={[PI / 2, 0, 0]} c="#111827"><torusGeometry args={[0.12, 0.025, 6, 16]} /></M>
    </group>;
    case 'tuxedo': return <group>
      <M p={[0, 0.56, r * 0.86]} r={[0, 0, PI]} c="#f8fafc"><coneGeometry args={[0.1, 0.24, 3]} /></M>
      <M p={[0, 0.65, r * 0.92]} c="#111827"><boxGeometry args={[0.1, 0.035, 0.02]} /></M>
      {[-1, 1].map(k => <M key={k} p={[k * 0.06, 0.55, r * 0.9]} r={[0, 0, k * 0.4]} c="#262626" rough={0.2}><planeGeometry args={[0.05, 0.22]} /></M>)}
      {[0.5, 0.44].map(y => <M key={y} p={[0, y, r * 0.93]} c="#f8fafc"><sphereGeometry args={[0.01, 6, 4]} /></M>)}
      <M p={[-0.11, 0.6, r * 0.88]} c="#dc2626"><sphereGeometry args={[0.025, 8, 6]} /></M>
    </group>;
    case 'captainsuit': return <group>
      {[-1, 1].map(k => <group key={k} position={[k * (w * 0.85 + 0.03), 0.69, 0]}><M c="#0f172a"><boxGeometry args={[0.12, 0.02, 0.1]} /></M>{[0, 1, 2].map(j => <M key={j} p={[0, 0.012, -0.03 + j * 0.03]} {...GOLD}><boxGeometry args={[0.11, 0.005, 0.012]} /></M>)}</group>)}
      {[0.36, 0.46, 0.56].map(y => <M key={y} p={[0.04, y, r * 0.93]} {...GOLD}><sphereGeometry args={[0.015, 8, 6]} /></M>)}
      <M p={[-0.11, 0.58, r * 0.88]} {...GOLD}><boxGeometry args={[0.1, 0.03, 0.01]} /></M>
      <M p={[0, 0.58, r * 0.86]} r={[0, 0, PI]} c="#f8fafc"><coneGeometry args={[0.07, 0.18, 3]} /></M>
    </group>;
    case 'chakkraphat': return <group>
      <M p={[0, 0.62, 0]} c="#fbbf24" metal={0.9} rough={0.2} e="#b45309" ei={0.3} side={2}><cylinderGeometry args={[r * 0.95, r + 0.02, 0.14, 18, 1, true]} /></M>
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * PI * 2; return <M key={i} p={[Math.sin(a) * (r + 0.025), 0.58, Math.cos(a) * (r + 0.025)]} c={i % 2 ? '#dc2626' : '#16a34a'} e={i % 2 ? '#dc2626' : '#16a34a'} ei={0.5}><octahedronGeometry args={[0.02]} /></M>; })}
      <M p={[0, 0.32, 0]} {...GOLD} side={2}><cylinderGeometry args={[r + 0.015, r + 0.015, 0.06, 18, 1, true]} /></M>
      <M p={[0, 0.45, r * 0.96]} {...GOLD}><boxGeometry args={[0.05, 0.2, 0.01]} /></M>
      <M p={[0, 0.25, 0]} c="#7c2d12"><coneGeometry args={[r + 0.06, 0.16, 18, 1, true]} /></M>
    </group>;
    default: return null;
  }
}
