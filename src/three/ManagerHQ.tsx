import { useFrame } from '@react-three/fiber';
import { ReactNode, useMemo, useRef } from 'react';
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshStandardMaterial, Sprite } from 'three';
import { textTexture } from './labels';
import { StreetLamp } from './Lights';

const CYAN = '#22d3ee', GOLD = '#fde68a', VIOLET = '#a78bfa';

/** Small AI robot: capsule body, glowing visor, antenna; walks a loop and carries a crate or a tablet. */
function Robot({ radius, speed, phase, carry, online }: { radius: number; speed: number; phase: number; carry: 'crate' | 'tablet' | 'scan'; online: boolean }) {
  const g = useRef<Group>(null); const arm = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase; if (!g.current) return;
    g.current.position.set(Math.cos(t) * radius, 0.12 + Math.abs(Math.sin(t * 6)) * 0.04, Math.sin(t) * radius);
    g.current.rotation.y = -t + (speed > 0 ? Math.PI : 0);
    if (arm.current) arm.current.rotation.x = Math.sin(clock.elapsedTime * 4 + phase) * 0.3 - 0.4;
  });
  const eye = online ? CYAN : '#64748b';
  return <group ref={g} scale={1.05}>
    <mesh position={[0, 0.55, 0]}><capsuleGeometry args={[0.22, 0.35, 6, 12]} /><meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.25} /></mesh>
    <mesh position={[0, 0.55, 0.2]}><boxGeometry args={[0.18, 0.12, 0.04]} /><meshStandardMaterial color={eye} emissive={eye} emissiveIntensity={online ? 2 : 0.3} toneMapped={false} /></mesh>
    <mesh position={[0, 1.02, 0]}><sphereGeometry args={[0.2, 16, 12]} /><meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.2} /></mesh>
    <mesh position={[0, 1.04, 0.15]}><boxGeometry args={[0.28, 0.08, 0.1]} /><meshStandardMaterial color="#0f172a" emissive={eye} emissiveIntensity={online ? 1.5 : 0.2} toneMapped={false} /></mesh>
    <mesh position={[0, 1.3, 0]}><cylinderGeometry args={[0.012, 0.012, 0.22]} /><meshStandardMaterial color="#94a3b8" /></mesh>
    <mesh position={[0, 1.43, 0]}><sphereGeometry args={[0.04]} /><meshStandardMaterial color={online ? '#f43f5e' : '#475569'} emissive={online ? '#f43f5e' : '#000'} emissiveIntensity={2} toneMapped={false} /></mesh>
    <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.18, 0.22, 0.12, 16]} /><meshStandardMaterial color="#334155" /></mesh>
    <group ref={arm} position={[0, 0.7, 0.12]}>
      {[-0.27, 0.27].map(x => <mesh key={x} position={[x, -0.15, 0.1]} rotation={[0.9, 0, 0]}><capsuleGeometry args={[0.05, 0.25, 4, 8]} /><meshStandardMaterial color="#94a3b8" metalness={0.6} /></mesh>)}
      {carry === 'crate' && <mesh position={[0, -0.18, 0.35]}><boxGeometry args={[0.42, 0.3, 0.3]} /><meshStandardMaterial color="#b45309" /></mesh>}
      {carry === 'tablet' && <mesh position={[0, -0.12, 0.34]} rotation={[-0.6, 0, 0]}><boxGeometry args={[0.36, 0.24, 0.03]} /><meshStandardMaterial color="#0f172a" emissive={VIOLET} emissiveIntensity={online ? 1.2 : 0.2} toneMapped={false} /></mesh>}
      {carry === 'scan' && online && <mesh position={[0, -0.3, 0.55]} rotation={[Math.PI / 2.4, 0, 0]}><coneGeometry args={[0.25, 0.7, 16, 1, true]} /><meshBasicMaterial color={CYAN} transparent opacity={0.25} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} /></mesh>}
    </group>
  </group>;
}

/** Manager HQ: a sci-fi lighthouse with AI robots at work. Beacon, beams and sign light up only while the Manager is in the city. */
export function ManagerHQ({ position, online, night, name, children, onClick }: { position: [number, number, number]; online: boolean; night: boolean; name: string; children?: ReactNode; onClick?: () => void }) {
  const beam = useRef<Group>(null); const ring = useRef<Mesh>(null); const holo = useRef<Group>(null); const blink = useRef<MeshStandardMaterial>(null);
  const signRef = useRef<Sprite>(null);
  const sign = useMemo(() => textTexture('👑 MANAGER HQ', '#0b1230', GOLD, 64), []);
  const status = useMemo(() => textTexture(online ? `🟢 ${name} อยู่ในเมือง` : '⚪ Manager ออฟไลน์', online ? '#ecfeff' : '#cbd5e1', online ? 'rgba(8,145,178,0.9)' : 'rgba(30,41,59,0.85)', 44), [online, name]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (beam.current) beam.current.rotation.y = t * 0.9;
    if (ring.current) ring.current.rotation.z = t * 0.4;
    if (holo.current) { holo.current.rotation.y = -t * 0.6; holo.current.position.y = 7.2 + Math.sin(t * 1.5) * 0.15; }
    if (blink.current) blink.current.emissiveIntensity = online ? (Math.sin(t * 4) > 0 ? 3 : 0.3) : 0.2;
    if (signRef.current) signRef.current.position.y = 15.6 + Math.sin(t * 2) * 0.15;
  });
  const glow = online ? 1 : 0.15; const sImg = sign.image as HTMLCanvasElement; const stImg = status.image as HTMLCanvasElement;
  const bands = [1.6, 3.4, 5.2, 7.0, 8.6];
  return <group position={position} onClick={e => { e.stopPropagation(); if (e.delta < 8) onClick?.(); }}>
    {/* hexagonal deck with neon edge + landing pad */}
    <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 6, 0]}><cylinderGeometry args={[4.6, 4.9, 0.3, 6]} /><meshStandardMaterial color="#111827" metalness={0.7} roughness={0.35} /></mesh>
    <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 6]}><ringGeometry args={[4.35, 4.6, 6]} /><meshBasicMaterial color={GOLD} transparent opacity={0.35 + 0.6 * glow} toneMapped={false} /></mesh>
    <mesh ref={ring} position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.9, 3.05, 48, 1, 0, Math.PI * 1.6]} /><meshBasicMaterial color={CYAN} transparent opacity={0.25 + 0.6 * glow} toneMapped={false} /></mesh>
    {/* ground lights (Dew 2026-12-09): six lamps round the deck like the other zones + cyan uplights at the tower foot */}
    {[0, 1, 2, 3, 4, 5].map(i => { const a = (i * Math.PI) / 3; return <StreetLamp key={i} night={night} position={[Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4]} h={2.6} />; })}
    {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 + Math.PI / 8; return <group key={i} position={[Math.cos(a) * 2.2, 0.17, Math.sin(a) * 2.2]}>
      <mesh><cylinderGeometry args={[0.16, 0.18, 0.12, 12]} /><meshStandardMaterial color="#e0f2fe" emissive={CYAN} emissiveIntensity={night ? 3 * glow + 0.6 : 0.4 + glow} toneMapped={false} /></mesh>
      {night && <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.05, 0.22, 1.8, 10, 1, true]} /><meshBasicMaterial color={CYAN} transparent opacity={0.12 + 0.18 * glow} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} /></mesh>}
    </group>; })}
    {night && <pointLight position={[0, 2.5, 3]} intensity={22} distance={12} color="#fcd34d" />}
    {/* tower: tapered white body with glowing glass bands */}
    <mesh position={[0, 4.8, 0]}><cylinderGeometry args={[0.95, 1.6, 9.3, 24]} /><meshStandardMaterial color="#f1f5f9" metalness={0.35} roughness={0.3} /></mesh>
    {bands.map((y, i) => { const r = 1.6 - (y / 9.3) * 0.65 + 0.02; return <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[r, r + 0.04, 0.32, 24, 1, true]} /><meshStandardMaterial color={i % 2 ? VIOLET : CYAN} emissive={i % 2 ? VIOLET : CYAN} emissiveIntensity={0.3 + 1.6 * glow} toneMapped={false} side={DoubleSide} /></mesh>; })}
    {/* door + entrance light */}
    <mesh position={[0, 0.85, 1.5]}><boxGeometry args={[0.9, 1.4, 0.12]} /><meshStandardMaterial color="#0f172a" emissive={GOLD} emissiveIntensity={0.15 + 0.8 * glow} /></mesh>
    {/* gallery balcony */}
    <mesh position={[0, 9.55, 0]}><cylinderGeometry args={[1.55, 1.3, 0.25, 24]} /><meshStandardMaterial color="#1e293b" metalness={0.8} /></mesh>
    <mesh position={[0, 9.95, 0]}><torusGeometry args={[1.5, 0.04, 6, 32]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.3 + glow} toneMapped={false} /></mesh>
    {/* lantern room */}
    <mesh position={[0, 10.5, 0]}><cylinderGeometry args={[0.9, 0.9, 1.5, 20, 1, true]} /><meshStandardMaterial color="#a5f3fc" emissive={online ? '#fef9c3' : '#1e293b'} emissiveIntensity={online ? 2.2 : 0.3} transparent opacity={0.75} toneMapped={false} side={DoubleSide} /></mesh>
    <mesh position={[0, 10.5, 0]}><sphereGeometry args={[0.42, 16, 12]} /><meshStandardMaterial color="#fff" emissive={online ? '#fde047' : '#334155'} emissiveIntensity={online ? 4 : 0.2} toneMapped={false} /></mesh>
    <mesh position={[0, 11.55, 0]}><coneGeometry args={[1.1, 0.9, 20]} /><meshStandardMaterial color="#b45309" metalness={0.6} roughness={0.3} /></mesh>
    <mesh position={[0, 12.5, 0]}><cylinderGeometry args={[0.03, 0.03, 1.2]} /><meshStandardMaterial color="#94a3b8" /></mesh>
    <mesh position={[0, 13.15, 0]}><sphereGeometry args={[0.11]} /><meshStandardMaterial ref={blink} color="#f43f5e" emissive="#f43f5e" toneMapped={false} /></mesh>
    {/* rotating lighthouse beams (only when the Manager is in the city) */}
    {online && <group ref={beam} position={[0, 10.5, 0]}>
      {[0, Math.PI].map(r => <mesh key={r} rotation={[0, r, Math.PI / 2]} position={[Math.cos(r) * 7, 0, -Math.sin(r) * 7]}><coneGeometry args={[1.4, 14, 24, 1, true]} /><meshBasicMaterial color="#fef08a" transparent opacity={night ? 0.16 : 0.08} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} /></mesh>)}
      <pointLight intensity={night ? 40 : 15} distance={30} color="#fef08a" />
    </group>}
    {/* holographic AI ring orbiting the tower */}
    <group ref={holo} position={[0, 7.2, 0]}>
      <mesh rotation={[Math.PI / 2.3, 0, 0]}><torusGeometry args={[2.1, 0.03, 6, 64]} /><meshBasicMaterial color={CYAN} transparent opacity={0.2 + 0.6 * glow} toneMapped={false} /></mesh>
      {[0, 1, 2].map(i => { const a = (i / 3) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 2.1, Math.sin(a) * 0.6, Math.sin(a) * 2.1]}><octahedronGeometry args={[0.16]} /><meshStandardMaterial color={VIOLET} emissive={VIOLET} emissiveIntensity={0.3 + 2 * glow} toneMapped={false} /></mesh>; })}
    </group>
    {/* AI robots at work around the deck */}
    <Robot radius={2.6} speed={0.5} phase={0} carry="crate" online={online} />
    <Robot radius={3.4} speed={-0.35} phase={2} carry="tablet" online={online} />
    <Robot radius={2.2} speed={0.28} phase={4} carry="scan" online={online} />
    {/* solar/server pods */}
    {[[-3.2, -1.6], [3.2, -1.6]].map(([x, z]) => <group key={x} position={[x, 0.15, z]}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.8, 1, 0.8]} /><meshStandardMaterial color="#1e293b" metalness={0.7} /></mesh>
      {[0.25, 0.5, 0.75].map(y => <mesh key={y} position={[0, y, 0.41]}><planeGeometry args={[0.6, 0.06]} /><meshBasicMaterial color={online ? '#4ade80' : '#334155'} toneMapped={false} /></mesh>)}
    </group>)}
    {children}
    <sprite position={[0, 14.4, 0]} scale={[(stImg.width / stImg.height) * 0.75, 0.75, 1]}><spriteMaterial map={status} transparent depthWrite={false} /></sprite>
    <sprite ref={signRef} position={[0, 15.6, 0]} scale={[(sImg.width / sImg.height) * 1.1, 1.1, 1]}><spriteMaterial map={sign} transparent depthWrite={false} /></sprite>
    <spotLight position={[0, 6, 6]} angle={0.5} penumbra={0.6} intensity={online ? (night ? 60 : 20) : 0} color={GOLD} target-position={[0, 0, 1.6]} />
  </group>;
}
