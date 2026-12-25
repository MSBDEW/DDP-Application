import { useFrame } from '@react-three/fiber';
import { ReactNode, useMemo, useRef } from 'react';
import { AdditiveBlending, DoubleSide, Group } from 'three';
import { FONT, makeTexture, textTexture } from './labels';
import { ZoneLamps } from './Lights';

/** v0.33.0 (Dew 2026-12-25): Observer zone, a tethered observation balloon behind the Thank-you Station.
 *  Emissive only, no real lights (v0.29.2 rule). Observers who are online stand in the basket, the others on the ground. */
const TEAL = '#14b8a6', CREAM = '#fef3c7', NAVY = '#0f2a4a', GOLD = '#fbbf24';
type V3 = [number, number, number];
const BASKET_Y = 3.1;
const STEP = 0.3;
/** Up to 8 observers on the deck (5 expected). Local coords of the deck floor. The middle person and the back row stand on steps, so name tags don't cover each other. */
export const deckSpot = (i: number, n: number): V3 => {
  const row = Math.floor(i / 3); const inRow = Math.min(3, n - row * 3); const k = i % 3; const x = k - (inRow - 1) / 2;
  if (row === 0) return k === 1 && inRow === 3 ? [x, STEP, 0.2] : [x, 0, 0.95];
  return [x, STEP * 2, row === 1 ? -0.5 : -1.05];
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

function Balloon({ night, online, up }: { night: boolean; online: number; up: ReactNode }) {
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
  const R = 2.55, CY = 5.3;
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
      {online > 2 && <mesh position={[0, STEP / 2, 0.2]}><boxGeometry args={[0.8, STEP, 0.6]} /><meshStandardMaterial color="#92400e" roughness={0.9} /></mesh>}
      {online > 3 && <mesh position={[0, STEP, -0.7]}><boxGeometry args={[2.3, STEP * 2, 0.9]} /><meshStandardMaterial color="#92400e" roughness={0.9} /></mesh>}
      {up}
      {[45, 135, 225, 315].map(d => { const a = d * Math.PI / 180; return <Rope key={d} a={[Math.cos(a) * 1.58, 0.45, Math.sin(a) * 1.58]} b={[Math.cos(a) * 1.05, 3.3, Math.sin(a) * 1.05]} />; })}
      <mesh position={[0, 2.9, 0]}><cylinderGeometry args={[0.2, 0.26, 0.25, 12]} /><meshStandardMaterial color="#64748b" metalness={0.8} /></mesh>
      <group ref={flame} position={[0, 3.03, 0]}><mesh position={[0, 0.25, 0]}><coneGeometry args={[0.16, 0.55, 10]} /><meshBasicMaterial color="#fb923c" transparent opacity={0.9} toneMapped={false} /></mesh></group>
      {/* envelope: sphere on top of a tapered throat */}
      <mesh position={[0, CY, 0]} rotation={[0, -Math.PI / 4, 0]} scale={[1, 1.04, 1]}><sphereGeometry args={[R, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.72]} /><meshStandardMaterial map={skin} emissiveMap={skin} emissive="#ffffff" emissiveIntensity={night ? 0.5 : 0.12} roughness={0.7} side={DoubleSide} /></mesh>
      <mesh position={[0, CY - R * 0.66 - 0.36, 0]}><cylinderGeometry args={[R * 0.77, 1.0, 0.74, 32, 1, true]} /><meshStandardMaterial color={TEAL} emissive={night ? GOLD : TEAL} emissiveIntensity={0.25} side={DoubleSide} /></mesh>
      <mesh position={[0, CY + R * 1.04, 0]}><sphereGeometry args={[0.16, 12, 8]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.8} /></mesh>
    </group>
  </>;
}

export function ObserverZone({ position, night, online, total, up, down, onClick }: { position: V3; night: boolean; online: number; total: number; up: ReactNode; down: ReactNode; onClick: () => void }) {
  const tag = useMemo(() => textTexture(`🎈 บอลลูนสังเกตการณ์${total ? ` · ออนไลน์ ${online}/${total}` : ''}`, '#fff', 'rgba(15,42,74,0.92)', 48), [online, total]);
  const im = tag.image as HTMLCanvasElement; const y = BASKET_Y + 8.75;
  return <group position={position} onClick={e => { e.stopPropagation(); if (e.delta < 8) onClick(); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <mesh position={[0, -0.05, 0]}><boxGeometry args={[9, 0.3, 7]} /><meshStandardMaterial color="#1c3350" emissive={TEAL} emissiveIntensity={0.06} /></mesh>
    <gridHelper args={[9, 9, TEAL, '#334a73']} position={[0, 0.105, 0]} scale={[1, 1, 7 / 9]} />
    {[-4.5, 4.5].map(x => <mesh key={x} position={[x, 0.12, 0]}><boxGeometry args={[0.12, 0.05, 7]} /><meshBasicMaterial color={TEAL} /></mesh>)}
    {[-3.5, 3.5].map(z => <mesh key={z} position={[0, 0.12, z]}><boxGeometry args={[9, 0.05, 0.12]} /><meshBasicMaterial color={TEAL} /></mesh>)}
    {night && <mesh position={[0, 0.125, 0.5]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3.1, 32]} /><meshBasicMaterial color={TEAL} transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>}
    <ZoneLamps half={3.4} night={night} />
    <Balloon night={night} online={online} up={up} />
    {down}
    <sprite position={[0, y, 0]} scale={[(im.width / im.height) * 0.55, 0.55, 1]}><spriteMaterial map={tag} transparent depthWrite={false} /></sprite>
  </group>;
}
