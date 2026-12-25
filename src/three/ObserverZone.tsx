import { useFrame } from '@react-three/fiber';
import { ReactNode, useMemo, useRef } from 'react';
import { AdditiveBlending, DoubleSide, Group } from 'three';
import { FONT, makeTexture, textTexture } from './labels';
import { ZoneLamps } from './Lights';
import type { ObsVariant } from '../ui/observerProposal';

/** PROPOSAL (Dew 2026-12-25): Observer zone in front of the Asset zone, mirroring the HAVI warehouse on the other side.
 *  A = tethered observation balloon, B = guest house with a roof deck. Emissive only, no real lights (v0.29.2 rule).
 *  Observers who are online stand up on the deck; the others stand on the ground in front. */
const TEAL = '#14b8a6', CREAM = '#fef3c7', NAVY = '#0f2a4a', GOLD = '#fbbf24';
type V3 = [number, number, number];
export const BASKET_Y = 3.1, ROOF_Y = 3.05;
/** Up to 8 observers on the deck (5 expected). Local coords of the deck floor. */
export const deckSpot = (v: ObsVariant, i: number, n: number): V3 => {
  const perRow = v === 'house' ? 5 : 3; const row = Math.floor(i / perRow); const inRow = Math.min(perRow, n - row * perRow); const k = i % perRow;
  const gap = v === 'house' ? 1.15 : 1.0; const back = k % 2 ? 0.75 : 0; // every other person half a step back, so name tags don't cover each other
  return [(k - (inRow - 1) / 2) * gap, 0, v === 'house' ? 0.95 - row * 1.1 - back : 0.95 - row * 1.1 - back];
};
export const groundSpot = (i: number, n: number): V3 => { const row = Math.floor(i / 6); const c = Math.min(6, n - row * 6); return [((i % 6) - (c - 1) / 2) * 1.35, 0.1, 2.7 - (i % 2) * 0.7 + row * 0.8]; };

function Rail({ r, y, n = 20 }: { r: number; y: number; n?: number }) {
  return <group position={[0, y, 0]}>
    {[0.24, 0.48].map(h => <mesh key={h} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, h > 0.4 ? 0.05 : 0.02, 6, 40]} /><meshStandardMaterial color={h > 0.4 ? '#92400e' : '#cbd5e1'} roughness={0.6} /></mesh>)}
    {Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * r, 0.24, Math.sin(a) * r]}><cylinderGeometry args={[0.018, 0.018, 0.48, 5]} /><meshStandardMaterial color="#cbd5e1" /></mesh>; })}
  </group>;
}
function Telescope({ position, ry = 0 }: { position: V3; ry?: number }) {
  return <group position={position} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.03, 0.07, 0.7, 8]} /><meshStandardMaterial color="#475569" metalness={0.6} /></mesh>
    <mesh position={[0, 0.76, 0.05]} rotation={[Math.PI / 2 - 0.2, 0, 0]}><cylinderGeometry args={[0.1, 0.06, 0.55, 12]} /><meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} /></mesh>
  </group>;
}
/** One tether, from a ground anchor up to the basket rim. */
function Rope({ a, b }: { a: V3; b: V3 }) {
  const g = useMemo(() => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const len = Math.hypot(...d); return { len, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as V3, yaw: Math.atan2(d[0], d[2]), tilt: Math.acos(d[1] / len) }; }, [a, b]);
  return <group position={g.mid} rotation={[0, g.yaw, 0]}><mesh rotation={[g.tilt, 0, 0]}><cylinderGeometry args={[0.02, 0.02, g.len, 5]} /><meshStandardMaterial color="#e7d3a8" /></mesh></group>;
}

function Balloon({ night, up }: { night: boolean; up: ReactNode }) {
  const g = useRef<Group>(null); const flame = useRef<Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime;
    if (g.current) { g.current.position.y = BASKET_Y + Math.sin(t * 0.7) * 0.1; g.current.rotation.z = Math.sin(t * 0.5) * 0.012; }
    if (flame.current) flame.current.scale.set(1, 0.8 + Math.abs(Math.sin(t * 7)) * 0.5, 1); });
  // striped envelope with a HAVI band; drawn once as a wrap-around texture
  const skin = useMemo(() => makeTexture(2048, 1024, c => {
    const cols = [TEAL, CREAM, NAVY, CREAM]; for (let i = 0; i < 16; i++) { c.fillStyle = cols[i % 4]; c.fillRect(i * 128, 0, 129, 1024); }
    c.fillStyle = NAVY; c.fillRect(0, 430, 2048, 190); c.fillStyle = GOLD; c.fillRect(0, 418, 2048, 14); c.fillRect(0, 618, 2048, 14);
    c.fillStyle = '#fff'; c.font = `900 120px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    [0, 1, 2, 3].forEach(i => c.fillText('OBSERVER', 256 + i * 512, 530, 440));
  }), []);
  const R = 2.55, CY = 4.75;
  return <>
    {[[-3.4, -2], [3.4, -2], [-3.4, 2], [3.4, 2]].map(([x, z]) => <group key={`${x}${z}`}>
      <mesh position={[x, 0.22, z]}><cylinderGeometry args={[0.16, 0.24, 0.26, 10]} /><meshStandardMaterial color="#334155" metalness={0.5} /></mesh>
      <Rope a={[x, 0.3, z]} b={[Math.sign(x) * 1.2, BASKET_Y - 0.1, Math.sign(z) * 0.95]} /></group>)}
    {/* landing ring + rope ladder */}
    <mesh position={[0, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.5, 1.72, 48]} /><meshBasicMaterial color={GOLD} toneMapped={false} /></mesh>
    {[-0.2, 0.2].map(x => <mesh key={x} position={[x, BASKET_Y / 2, -1.55]}><cylinderGeometry args={[0.018, 0.018, BASKET_Y, 5]} /><meshStandardMaterial color="#e7d3a8" /></mesh>)}
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0, 0.3 + i * 0.32, -1.55]}><boxGeometry args={[0.42, 0.04, 0.05]} /><meshStandardMaterial color="#92400e" /></mesh>)}
    <group ref={g} position={[0, BASKET_Y, 0]}>
      <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[1.62, 1.3, 0.44, 28]} /><meshStandardMaterial color="#b45309" roughness={0.9} /></mesh>
      {[-0.05, -0.38].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[y < -0.2 ? 1.38 : 1.62, 0.05, 6, 36]} /><meshStandardMaterial color="#78350f" /></mesh>)}
      <Rail r={1.6} y={0} />
      <Telescope position={[-1.3, 0, 0.35]} ry={0.6} /><Telescope position={[1.3, 0, 0.35]} ry={-0.6} />
      {up}
      {[45, 135, 225, 315].map(d => { const a = d * Math.PI / 180; return <Rope key={d} a={[Math.cos(a) * 1.58, 0.45, Math.sin(a) * 1.58]} b={[Math.cos(a) * 1.05, 2.75, Math.sin(a) * 1.05]} />; })}
      <mesh position={[0, 2.35, 0]}><cylinderGeometry args={[0.2, 0.26, 0.25, 12]} /><meshStandardMaterial color="#64748b" metalness={0.8} /></mesh>
      <group ref={flame} position={[0, 2.48, 0]}><mesh position={[0, 0.25, 0]}><coneGeometry args={[0.16, 0.55, 10]} /><meshBasicMaterial color="#fb923c" transparent opacity={0.9} toneMapped={false} /></mesh></group>
      {/* envelope: sphere on top of a tapered throat */}
      <mesh position={[0, CY, 0]} rotation={[0, -Math.PI / 4, 0]} scale={[1, 1.04, 1]}><sphereGeometry args={[R, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.72]} /><meshStandardMaterial map={skin} emissiveMap={skin} emissive="#ffffff" emissiveIntensity={night ? 0.5 : 0.12} roughness={0.7} side={DoubleSide} /></mesh>
      <mesh position={[0, CY - R * 0.66 - 0.36, 0]}><cylinderGeometry args={[R * 0.77, 1.0, 0.74, 32, 1, true]} /><meshStandardMaterial color={TEAL} emissive={night ? GOLD : TEAL} emissiveIntensity={0.25} side={DoubleSide} /></mesh>
      <mesh position={[0, CY + R * 1.04, 0]}><sphereGeometry args={[0.16, 12, 8]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.8} /></mesh>
    </group>
  </>;
}

function GuestHouse({ night, up }: { night: boolean; up: ReactNode }) {
  const sign = useMemo(() => textTexture('👁 บ้านผู้สังเกตการณ์', '#fff', TEAL, 56), []); const im = sign.image as HTMLCanvasElement;
  const glass = <meshStandardMaterial color={night ? '#fde68a' : '#7dd3fc'} emissive={night ? '#fbbf24' : '#0ea5e9'} emissiveIntensity={night ? 0.9 : 0.15} metalness={0.4} roughness={0.15} />;
  const W = 6, D = 3;
  return <group position={[0, 0.1, -1.4]}>
    <mesh position={[0, 0.07, 0]}><boxGeometry args={[W + 0.4, 0.14, D + 0.5]} /><meshStandardMaterial color="#94a3b8" /></mesh>
    <mesh position={[0, 1.45, 0]}><boxGeometry args={[W, 2.7, D]} /><meshStandardMaterial color="#f8fafc" roughness={0.8} /></mesh>
    {/* full-height glass front, door in the middle */}
    {[-2.2, -1.25, 1.25, 2.2].map(x => <mesh key={x} position={[x, 1.1, D / 2 + 0.02]}><boxGeometry args={[0.82, 1.75, 0.05]} />{glass}</mesh>)}
    <mesh position={[0, 0.95, D / 2 + 0.03]}><boxGeometry args={[1, 1.6, 0.06]} /><meshStandardMaterial color="#7c2d12" roughness={0.5} /></mesh>
    <mesh position={[0.35, 0.95, D / 2 + 0.09]}><sphereGeometry args={[0.05, 8, 6]} /><meshStandardMaterial color={GOLD} metalness={0.9} /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[s * (W / 2 + 0.02), 1.3, 0]}><boxGeometry args={[0.05, 1.2, 1.8]} />{glass}</mesh>)}
    <mesh position={[0, 1.92, D / 2 + 0.4]} rotation={[0.2, 0, 0]}><boxGeometry args={[1.9, 0.07, 0.8]} /><meshStandardMaterial color={TEAL} /></mesh>
    <mesh position={[0, 2.42, D / 2 + 0.06]}><planeGeometry args={[(im.width / im.height) * 0.5, 0.5]} /><meshBasicMaterial map={sign} transparent toneMapped={false} /></mesh>
    {/* roof deck with a rail, telescopes, parasol and a stair on the left */}
    <mesh position={[0, 2.88, 0]}><boxGeometry args={[W + 0.4, 0.16, D + 0.4]} /><meshStandardMaterial color="#b98a5a" roughness={0.9} /></mesh>
    <group position={[0, 2.95, 0]}>
      {[[0, D / 2 + 0.12, W + 0.3, 0], [0, -D / 2 - 0.12, W + 0.3, 0], [W / 2 + 0.13, 0, D + 0.25, 1], [-W / 2 - 0.13, 0, D + 0.25, 1]].map(([x, z, l, r], i) => <group key={i} position={[x, 0, z]} rotation={[0, r * Math.PI / 2, 0]}>
        <mesh position={[0, 0.46, 0]}><boxGeometry args={[l, 0.06, 0.06]} /><meshStandardMaterial color={TEAL} /></mesh>
        <mesh position={[0, 0.22, 0]}><boxGeometry args={[l, 0.4, 0.02]} /><meshStandardMaterial color="#bae6fd" transparent opacity={0.3} /></mesh></group>)}
      <Telescope position={[-2.7, 0, 1.2]} ry={0.5} /><Telescope position={[2.7, 0, 1.2]} ry={-0.5} />
      <group position={[2.1, 0, -0.75]}><mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.03, 0.03, 1.8, 6]} /><meshStandardMaterial color="#e2e8f0" /></mesh><mesh position={[0, 1.85, 0]}><coneGeometry args={[0.95, 0.42, 8]} /><meshStandardMaterial color={GOLD} flatShading /></mesh></group>
      <group position={[0, 0.1, 0]}>{up}</group>
    </group>
    {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-W / 2 - 0.55, 0.15 + i * 0.29, D / 2 - 0.1 - i * 0.29]}><boxGeometry args={[0.7, 0.09, 0.34]} /><meshStandardMaterial color="#cbd5e1" /></mesh>)}
    {[-2.4, 2.4].map(x => <group key={x} position={[x, 0, D / 2 + 0.55]}><mesh position={[0, 0.2, 0]}><boxGeometry args={[1, 0.26, 0.34]} /><meshStandardMaterial color="#92400e" /></mesh>{[-0.3, 0, 0.3].map(k => <mesh key={k} position={[k, 0.42, 0]}><sphereGeometry args={[0.18, 8, 6]} /><meshStandardMaterial color={k ? '#22c55e' : '#f472b6'} flatShading /></mesh>)}</group>)}
  </group>;
}

export function ObserverZone({ variant, position, night, online, total, up, down, onClick }: { variant: ObsVariant; position: V3; night: boolean; online: number; total: number; up: ReactNode; down: ReactNode; onClick: () => void }) {
  const tag = useMemo(() => textTexture(`${variant === 'balloon' ? '🎈 บอลลูนสังเกตการณ์' : '🏡 บ้านผู้สังเกตการณ์'} · ออนไลน์ ${online}/${total}`, '#fff', 'rgba(15,42,74,0.92)', 48), [variant, online, total]);
  const im = tag.image as HTMLCanvasElement; const y = variant === 'balloon' ? BASKET_Y + 8.2 : 6.0;
  return <group position={position} onClick={e => { e.stopPropagation(); if (e.delta < 8) onClick(); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <mesh position={[0, -0.05, 0]}><boxGeometry args={[9, 0.3, 7]} /><meshStandardMaterial color="#1c3350" emissive={TEAL} emissiveIntensity={0.06} /></mesh>
    <gridHelper args={[9, 9, TEAL, '#334a73']} position={[0, 0.105, 0]} scale={[1, 1, 7 / 9]} />
    {[-4.5, 4.5].map(x => <mesh key={x} position={[x, 0.12, 0]}><boxGeometry args={[0.12, 0.05, 7]} /><meshBasicMaterial color={TEAL} /></mesh>)}
    {[-3.5, 3.5].map(z => <mesh key={z} position={[0, 0.12, z]}><boxGeometry args={[9, 0.05, 0.12]} /><meshBasicMaterial color={TEAL} /></mesh>)}
    {night && <mesh position={[0, 0.125, 0.5]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3.1, 32]} /><meshBasicMaterial color={TEAL} transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>}
    <ZoneLamps half={3.4} night={night} />
    {variant === 'balloon' ? <Balloon night={night} up={up} /> : <GuestHouse night={night} up={up} />}
    {down}
    <sprite position={[0, y, 0]} scale={[(im.width / im.height) * 0.55, 0.55, 1]}><spriteMaterial map={tag} transparent depthWrite={false} /></sprite>
  </group>;
}
