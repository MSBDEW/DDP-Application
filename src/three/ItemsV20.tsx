/** v0.20: meshes for the 30 new personal items (hats, face, back, outfits, hand). */
import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { HatV27, FaceV27, BackV27, HandV27, SuitDetailV27 } from './ItemsV27';

const PI = Math.PI;
type V3 = [number, number, number];
function M({ p, r, s, c, e, ei = 0.6, metal, rough, children, op }: { p?: V3; r?: V3; s?: V3 | number; c: string; e?: string; ei?: number; metal?: number; rough?: number; children: ReactNode; op?: number }) {
  return <mesh position={p} rotation={r} scale={s as any}>{children}<meshStandardMaterial color={c} emissive={e ?? '#000'} emissiveIntensity={e ? ei : 0} metalness={metal ?? 0} roughness={rough ?? 0.6} transparent={op !== undefined} opacity={op ?? 1} side={2} /></mesh>;
}

export const HIDE_HAIR_V20 = ['bucket', 'chef', 'viking', 'astronaut', 'chada', 'graduate', 'cowboy'];

export function HatV20({ id, color }: { id?: string; color: string }) {
  switch (id) {
    case 'bucket': return <group position={[0, 1.15, 0]}><M c="#d6c7a1"><sphereGeometry args={[0.35, 16, 10, 0, PI * 2, 0, PI / 2]} /></M><M p={[0, 0.02, 0]} r={[0, 0, 0]} c="#c2b280"><cylinderGeometry args={[0.36, 0.46, 0.08, 20, 1, true]} /></M></group>;
    case 'chef': return <group position={[0, 1.2, 0]}><M c="#fff"><cylinderGeometry args={[0.3, 0.3, 0.22, 18]} /></M>{[[-0.14, 0], [0.14, 0], [0, 0.13], [0, -0.13], [0, 0]].map(([x, z], i) => <M key={i} p={[x, 0.27, z]} c="#fff"><sphereGeometry args={[0.18, 12, 10]} /></M>)}</group>;
    case 'cowboy': return <group position={[0, 1.22, 0]}><M c="#92400e" s={[1, 1, 0.8]}><cylinderGeometry args={[0.55, 0.55, 0.03, 24]} /></M><M p={[0, 0.14, 0]} c="#78350f"><cylinderGeometry args={[0.22, 0.27, 0.28, 16]} /></M><M p={[0, 0.05, 0]} c={color}><cylinderGeometry args={[0.275, 0.275, 0.05, 16]} /></M></group>;
    case 'graduate': return <group position={[0, 1.2, 0]}><M c="#111827"><cylinderGeometry args={[0.3, 0.32, 0.16, 16]} /></M><M p={[0, 0.1, 0]} r={[0, PI / 4, 0]} c="#111827"><boxGeometry args={[0.66, 0.03, 0.66]} /></M><M p={[0.24, 0.0, 0.24]} c="#facc15"><cylinderGeometry args={[0.01, 0.01, 0.22, 4]} /></M><M p={[0.24, -0.12, 0.24]} c="#facc15"><sphereGeometry args={[0.03, 6, 6]} /></M></group>;
    case 'viking': return <group position={[0, 1.15, 0]}><M c="#9ca3af" metal={0.8} rough={0.3}><sphereGeometry args={[0.36, 16, 10, 0, PI * 2, 0, PI / 2]} /></M><M c="#6b7280" metal={0.8}><cylinderGeometry args={[0.37, 0.37, 0.06, 20, 1, true]} /></M>{[-1, 1].map(k => <M key={k} p={[k * 0.38, 0.22, 0]} r={[0, 0, -k * 0.6]} c="#fef3c7"><coneGeometry args={[0.07, 0.36, 10]} /></M>)}</group>;
    case 'astronaut': return <group position={[0, 0.98, 0]}><M c="#e0f2fe" op={0.35} metal={0.5} rough={0.05}><sphereGeometry args={[0.46, 20, 16]} /></M><M p={[0, -0.36, 0]} c="#f8fafc"><torusGeometry args={[0.3, 0.07, 8, 20]} /></M><M p={[0.3, 0.32, 0]} c="#ef4444" e="#ef4444"><sphereGeometry args={[0.035, 8, 6]} /></M></group>;
    case 'chada': return <group position={[0, 1.2, 0]}><M c="#fbbf24" metal={0.9} rough={0.2} e="#b45309" ei={0.25}><cylinderGeometry args={[0.24, 0.32, 0.18, 16]} /></M>{[0.15, 0.3, 0.44].map((y, i) => <M key={y} p={[0, y + 0.06, 0]} c="#fbbf24" metal={0.9} rough={0.2} e="#b45309" ei={0.25}><cylinderGeometry args={[0.17 - i * 0.05, 0.22 - i * 0.05, 0.14, 14]} /></M>)}<M p={[0, 0.78, 0]} c="#fbbf24" metal={0.9} rough={0.2} e="#b45309" ei={0.3}><coneGeometry args={[0.06, 0.35, 10]} /></M><M p={[0, 0.06, 0.3]} c="#dc2626" e="#dc2626" ei={0.5}><sphereGeometry args={[0.04, 8, 6]} /></M></group>;
    default: return <HatV27 id={id} color={color} />;
  }
}

export function FaceV20({ id }: { id?: string }) {
  switch (id) {
    case 'mask_med': return <group position={[0, 0.88, 0.27]}><M c="#bae6fd" s={[1, 0.75, 0.5]}><sphereGeometry args={[0.17, 14, 10, 0, PI * 2, 0, PI / 2]} /></M>{[-1, 1].map(k => <M key={k} p={[k * 0.2, 0.06, -0.12]} r={[0, k * 0.9, 0]} c="#f8fafc"><boxGeometry args={[0.18, 0.012, 0.01]} /></M>)}</group>;
    case 'goggles': return <group position={[0, 1.0, 0.3]}>{[-0.1, 0.1].map(x => <M key={x} p={[x, 0, 0]} r={[PI / 2, 0, 0]} c="#f59e0b"><cylinderGeometry args={[0.075, 0.075, 0.06, 14]} /></M>)}{[-0.1, 0.1].map(x => <M key={'l' + x} p={[x, 0, 0.032]} c="#7dd3fc" e="#38bdf8" ei={0.4} metal={0.6} rough={0.05}><circleGeometry args={[0.06, 14]} /></M>)}<M p={[0, 0, -0.18]} c="#374151"><torusGeometry args={[0.31, 0.02, 6, 24]} /></M></group>;
    case 'monocle': return <group position={[0.1, 1.0, 0.31]}><M c="#fbbf24" metal={0.9} rough={0.2}><torusGeometry args={[0.07, 0.012, 8, 18]} /></M><M c="#e0f2fe" op={0.4}><circleGeometry args={[0.065, 16]} /></M><M p={[0.05, -0.15, -0.02]} c="#fbbf24"><cylinderGeometry args={[0.004, 0.004, 0.22, 4]} /></M></group>;
    case 'vr': return <group position={[0, 1.0, 0.3]}><M c="#f8fafc"><boxGeometry args={[0.44, 0.17, 0.14]} /></M><M p={[0, 0, 0.072]} c="#6366f1" e="#818cf8" ei={1.2}><planeGeometry args={[0.38, 0.11]} /></M><M p={[0, 0.02, -0.2]} c="#1f2937"><torusGeometry args={[0.3, 0.025, 6, 22]} /></M></group>;
    case 'starglasses': return <group position={[0, 1.0, 0.31]}>{[-0.11, 0.11].map(x => <M key={x} p={[x, 0, 0]} c="#ec4899" e="#ec4899" ei={0.8}><circleGeometry args={[0.09, 5]} /></M>)}<M c="#ec4899"><boxGeometry args={[0.06, 0.015, 0.01]} /></M></group>;
    default: return <FaceV27 id={id} />;
  }
}

export function BackV20({ id, color }: { id?: string; color: string }) {
  const flap = useRef<any>(null);
  useFrame(({ clock }) => { if (flap.current) { const a = Math.sin(clock.elapsedTime * (id === 'butterfly' ? 6 : 2.5)); flap.current.children.forEach((c: any, i: number) => { c.rotation.y = (i ? -1 : 1) * (0.4 + a * 0.3); }); } });
  switch (id) {
    case 'backpack': return <group position={[0, 0.52, -0.27]}><M c={color} rough={0.7}><boxGeometry args={[0.36, 0.4, 0.16]} /></M><M p={[0, -0.08, -0.09]} c="#1f2937"><boxGeometry args={[0.26, 0.16, 0.04]} /></M>{[-0.12, 0.12].map(x => <M key={x} p={[x, 0.12, 0.1]} c="#1f2937"><boxGeometry args={[0.04, 0.26, 0.02]} /></M>)}</group>;
    case 'tube': return <group position={[0.05, 0.6, -0.28]} rotation={[0, 0, 0.5]}><M c="#a16207"><cylinderGeometry args={[0.06, 0.06, 0.7, 12]} /></M>{[-1, 1].map(k => <M key={k} p={[0, k * 0.36, 0]} c="#1f2937"><cylinderGeometry args={[0.065, 0.065, 0.04, 12]} /></M>)}</group>;
    case 'guitar': return <group position={[0, 0.55, -0.3]} rotation={[0, 0, -0.5]}><M c="#b45309" s={[1, 1.2, 0.35]}><sphereGeometry args={[0.18, 14, 10]} /></M><M p={[0, -0.12, 0]} c="#92400e" s={[1, 1, 0.35]}><sphereGeometry args={[0.21, 14, 10]} /></M><M p={[0, 0.36, 0]} c="#3f2a14"><boxGeometry args={[0.05, 0.42, 0.03]} /></M><M p={[0, 0, -0.07]} c="#1f2937"><circleGeometry args={[0.05, 12]} /></M></group>;
    case 'butterfly': return <group ref={flap} position={[0, 0.62, -0.26]}>{[-1, 1].map(k => <group key={k}><M p={[k * 0.22, 0.08, 0]} s={[1, 1.2, 0.1]} c="#a855f7" e="#c084fc" ei={0.4}><sphereGeometry args={[0.18, 12, 10]} /></M><M p={[k * 0.17, -0.16, 0]} s={[1, 1, 0.1]} c="#f472b6" e="#f472b6" ei={0.3}><sphereGeometry args={[0.12, 12, 10]} /></M></group>)}</group>;
    case 'dragonwings': return <group ref={flap} position={[0, 0.62, -0.26]}>{[-1, 1].map(k => <group key={k}><M p={[k * 0.34, 0.12, 0]} r={[0, 0, k * 0.35]} s={[1.5, 1, 0.08]} c="#7f1d1d" e="#dc2626" ei={0.35}><coneGeometry args={[0.25, 0.55, 3]} /></M><M p={[k * 0.5, 0.36, 0]} r={[0, 0, -k * 0.9]} c="#450a0a"><coneGeometry args={[0.03, 0.14, 6]} /></M></group>)}</group>;
    default: return <BackV27 id={id} color={color} />;
  }
}

export function HandV20({ id, color }: { id?: string; color: string }) {
  const g = useRef<any>(null);
  useFrame(({ clock }) => { if (!g.current) return; if (id === 'handflag') g.current.rotation.y = Math.sin(clock.elapsedTime * 5) * 0.35; if (id === 'balloon_h') g.current.position.x = Math.sin(clock.elapsedTime * 1.3) * 0.05; if (id === 'neonwand') g.current.rotation.y = clock.elapsedTime * 3; });
  switch (id) {
    case 'clipboard': return <group position={[0, 0.06, 0.05]} rotation={[-0.6, 0, 0]}><M c="#a16207"><boxGeometry args={[0.18, 0.25, 0.015]} /></M><M p={[0, -0.01, 0.009]} c="#fff"><planeGeometry args={[0.15, 0.2]} /></M><M p={[0, 0.12, 0.012]} c="#9ca3af" metal={0.8}><boxGeometry args={[0.07, 0.03, 0.01]} /></M></group>;
    case 'handflag': return <group position={[0, 0.05, 0]}><M p={[0, 0.2, 0]} c="#e5e7eb"><cylinderGeometry args={[0.008, 0.008, 0.45, 6]} /></M><group ref={g} position={[0, 0.36, 0]}><M p={[0.1, 0, 0]} c={color}><planeGeometry args={[0.2, 0.13]} /></M><M p={[0.1, -0.02, 0.001]} c="#fff"><planeGeometry args={[0.2, 0.03]} /></M></group></group>;
    case 'umbrella': return <group position={[0, 0.05, 0]}><M p={[0, 0.35, 0]} c="#1f2937"><cylinderGeometry args={[0.01, 0.01, 0.7, 6]} /></M><M p={[0, 0.72, 0]} c={color}><sphereGeometry args={[0.42, 16, 8, 0, PI * 2, 0, PI / 2.6]} /></M><M p={[0, 0.0, 0.03]} r={[PI / 2, 0, 0]} c="#1f2937"><torusGeometry args={[0.03, 0.01, 6, 10, PI]} /></M></group>;
    case 'balloon_h': return <group position={[0, 0.05, 0]}><M p={[0, 0.4, 0]} c="#e5e7eb"><cylinderGeometry args={[0.003, 0.003, 0.8, 4]} /></M><group ref={g}><M p={[0, 0.92, 0]} s={[1, 1.2, 1]} c="#ef4444" e="#ef4444" ei={0.2} rough={0.2}><sphereGeometry args={[0.16, 14, 12]} /></M></group></group>;
    case 'megaphone': return <group position={[0, 0.06, 0.08]} rotation={[PI / 2, 0, 0]}><M c="#f8fafc"><cylinderGeometry args={[0.04, 0.12, 0.25, 14, 1, true]} /></M><M p={[0, -0.09, 0.05]} c="#ef4444"><boxGeometry args={[0.04, 0.04, 0.1]} /></M></group>;
    case 'laptop': return <group position={[0, 0.0, 0.1]}><M c="#9ca3af" metal={0.7} rough={0.3}><boxGeometry args={[0.26, 0.015, 0.18]} /></M><group position={[0, 0.0, -0.09]} rotation={[-1.3, 0, 0]}><M p={[0, 0, -0.09]} c="#9ca3af" metal={0.7}><boxGeometry args={[0.26, 0.012, 0.18]} /></M><M p={[0, 0.008, -0.09]} r={[-PI / 2, 0, 0]} c="#22d3ee" e="#06b6d4" ei={0.9}><planeGeometry args={[0.23, 0.15]} /></M></group></group>;
    case 'neonwand': return <group position={[0, 0.05, 0]}><M p={[0, 0.18, 0]} c="#a855f7" e="#a855f7" ei={1.5}><cylinderGeometry args={[0.012, 0.012, 0.38, 6]} /></M><group ref={g} position={[0, 0.42, 0]}><M c="#fde047" e="#facc15" ei={2}><octahedronGeometry args={[0.07]} /></M><M c="#f0abfc" e="#e879f9" ei={1.5} op={0.7}><torusGeometry args={[0.11, 0.008, 6, 20]} /></M></group></group>;
    default: return <HandV27 id={id} color={color} />;
  }
}

export const SUIT_LOOK_V20: Record<string, { top: string; sleeve: string; legs: string; shoe?: string }> = {
  hoodie: { top: '#64748b', sleeve: '#64748b', legs: '#1e293b', shoe: '#f8fafc' },
  raincoat: { top: '#facc15', sleeve: '#facc15', legs: '#334155', shoe: '#1e3a8a' },
  chefsuit: { top: '#f8fafc', sleeve: '#f8fafc', legs: '#111827' },
  thaisilk: { top: '#7c3aed', sleeve: '#7c3aed', legs: '#b45309', shoe: '#3f2a14' },
  santasuit: { top: '#dc2626', sleeve: '#dc2626', legs: '#dc2626', shoe: '#111111' },
  astrosuit: { top: '#f1f5f9', sleeve: '#f1f5f9', legs: '#f1f5f9', shoe: '#94a3b8' },
};

export function SuitDetailV20({ id, color, w }: { id?: string; color: string; w: number }) {
  const r = w * 0.93 + 0.012;
  switch (id) {
    case 'hoodie': return <group><M p={[0, 0.72, -0.12]} s={[1, 0.6, 1]} c="#64748b"><sphereGeometry args={[0.2, 12, 8]} /></M><M p={[0, 0.38, r * 0.93]} c="#475569"><boxGeometry args={[0.24, 0.1, 0.02]} /></M>{[-0.04, 0.04].map(x => <M key={x} p={[x, 0.6, r * 0.9]} c="#f8fafc"><cylinderGeometry args={[0.006, 0.006, 0.12, 4]} /></M>)}</group>;
    case 'raincoat': return <group><M p={[0, 0.48, r * 0.93]} c="#ca8a04"><boxGeometry args={[0.015, 0.38, 0.01]} /></M>{[0.36, 0.48, 0.6].map(y => <M key={y} p={[0.04, y, r * 0.93]} c="#1f2937"><sphereGeometry args={[0.014, 6, 6]} /></M>)}<M p={[0, 0.27, 0]} c="#facc15"><cylinderGeometry args={[r + 0.02, r + 0.07, 0.12, 16, 1, true]} /></M></group>;
    case 'chefsuit': return <group>{[0.4, 0.5, 0.6].flatMap(y => [-0.06, 0.06].map(x => <M key={y + '' + x} p={[x, y, r * 0.93]} c="#111827"><sphereGeometry args={[0.014, 6, 6]} /></M>))}<M p={[0, 0.69, 0]} r={[PI / 2, 0, 0]} c={color}><torusGeometry args={[0.13, 0.03, 6, 16]} /></M></group>;
    case 'thaisilk': return <group><M p={[0, 0.48, r * 0.92]} c="#fbbf24" metal={0.8} rough={0.3}><boxGeometry args={[0.04, 0.38, 0.01]} /></M>{[0.35, 0.47, 0.59].map(y => <M key={y} p={[0, y, r * 0.95]} c="#fde68a" metal={0.9} rough={0.2}><sphereGeometry args={[0.018, 8, 6]} /></M>)}<M p={[0, 0.3, 0]} c="#fbbf24" metal={0.8}><cylinderGeometry args={[r + 0.01, r + 0.01, 0.04, 16, 1, true]} /></M></group>;
    case 'santasuit': return <group><M p={[0, 0.32, 0]} c="#111111"><cylinderGeometry args={[r + 0.012, r + 0.012, 0.06, 16, 1, true]} /></M><M p={[0, 0.32, r + 0.015]} c="#fbbf24" metal={0.9}><boxGeometry args={[0.08, 0.06, 0.01]} /></M><M p={[0, 0.48, r * 0.92]} c="#f8fafc"><boxGeometry args={[0.07, 0.3, 0.02]} /></M><M p={[0, 0.69, 0]} r={[PI / 2, 0, 0]} c="#f8fafc"><torusGeometry args={[0.14, 0.04, 6, 16]} /></M></group>;
    case 'astrosuit': return <group><M p={[0, 0.52, r * 0.93]} c="#cbd5e1"><boxGeometry args={[0.2, 0.14, 0.04]} /></M>{['#ef4444', '#22c55e', '#3b82f6'].map((c, i) => <M key={c} p={[-0.06 + i * 0.06, 0.53, r * 0.93 + 0.025]} c={c} e={c} ei={1}><sphereGeometry args={[0.015, 6, 6]} /></M>)}<M p={[-0.12, 0.62, r * 0.88]} c="#1d4ed8"><planeGeometry args={[0.07, 0.05]} /></M><M p={[0, 0.5, -r - 0.06]} c="#e2e8f0"><boxGeometry args={[0.34, 0.4, 0.14]} /></M></group>;
    default: return <SuitDetailV27 id={id} color={color} w={w} />;
  }
}
