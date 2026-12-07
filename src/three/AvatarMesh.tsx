import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import type { Avatar } from '../game/economy';
import { HAIR_COLORS } from '../game/catalog';

const black = <meshBasicMaterial color="#111" />;
const PI = Math.PI;

function Eyes({ style }: { style: number }) {
  const eye = (x: number, kind: number) => {
    switch (kind) {
      case 1: return <mesh key={x} position={[x, 1.0, 0.3]} rotation={[0, 0, 0]}><torusGeometry args={[0.045, 0.013, 6, 12, PI]} />{black}</mesh>;
      case 2: return <group key={x} position={[x, 1.0, 0.27]}><mesh><sphereGeometry args={[0.075, 12, 10]} /><meshBasicMaterial color="#fff" /></mesh><mesh position={[0, 0, 0.055]}><sphereGeometry args={[0.04, 10, 8]} />{black}</mesh></group>;
      case 3: return <mesh key={x} position={[x, 0.99, 0.305]}><boxGeometry args={[0.09, 0.018, 0.01]} />{black}</mesh>;
      default: return <mesh key={x} position={[x, 1.0, 0.29]}><sphereGeometry args={[0.042, 8, 8]} />{black}</mesh>;
    }
  };
  if (style === 4) return <>{eye(-0.1, 0)}{eye(0.1, 1)}</>;
  return <>{eye(-0.1, style)}{eye(0.1, style)}</>;
}

function Mouth({ style }: { style: number }) {
  switch (style) {
    case 1: return <mesh position={[0, 0.89, 0.305]} rotation={[0, 0, PI]}><circleGeometry args={[0.07, 16, 0, PI]} /><meshBasicMaterial color="#7f1d1d" /></mesh>;
    case 2: return <mesh position={[0, 0.87, 0.3]}><torusGeometry args={[0.035, 0.014, 8, 16]} /><meshBasicMaterial color="#7f1d1d" /></mesh>;
    case 3: return <group><mesh position={[0, 0.9, 0.3]} rotation={[0, 0, PI]}><torusGeometry args={[0.055, 0.012, 6, 12, PI]} /><meshBasicMaterial color="#7f1d1d" /></mesh><mesh position={[0.02, 0.84, 0.29]} scale={[1, 1.2, 0.5]}><sphereGeometry args={[0.035, 10, 8]} /><meshBasicMaterial color="#f472b6" /></mesh></group>;
    case 4: return <mesh position={[0, 0.88, 0.305]}><boxGeometry args={[0.09, 0.015, 0.01]} /><meshBasicMaterial color="#7f1d1d" /></mesh>;
    default: return <mesh position={[0, 0.9, 0.3]} rotation={[0, 0, PI]}><torusGeometry args={[0.055, 0.012, 6, 12, PI]} /><meshBasicMaterial color="#7f1d1d" /></mesh>;
  }
}

function Facial({ style, color }: { style: number; color: string }) {
  const m = <meshStandardMaterial color={color} roughness={0.9} />;
  switch (style) {
    case 1: return <group position={[0, 0.935, 0.31]}>{[-0.045, 0.045].map(x => <mesh key={x} position={[x, 0, 0]} scale={[1.6, 0.6, 0.6]}><sphereGeometry args={[0.035, 8, 6]} />{m}</mesh>)}</group>;
    case 2: return <group position={[0, 0.935, 0.31]}>{[-1, 1].map(k => <mesh key={k} position={[k * 0.07, -0.005, 0]} rotation={[0, 0, k * 0.4]} scale={[2.6, 0.75, 0.7]}><sphereGeometry args={[0.035, 8, 6]} />{m}</mesh>)}</group>;
    case 3: return <mesh position={[0, 0.82, 0.1]} rotation={[PI * 0.55, 0, 0]}><sphereGeometry args={[0.3, 16, 8, 0, PI * 2, 0, PI / 2.6]} />{m}</mesh>;
    case 4: return <mesh position={[0, 0.74, 0.25]} rotation={[PI, 0, 0]}><coneGeometry args={[0.05, 0.12, 8]} />{m}</mesh>;
    default: return null;
  }
}

function Hair({ style, color }: { style: number; color: string }) {
  const m = <meshStandardMaterial color={color} roughness={0.8} />;
  const cap = (theta: number) => <mesh position={[0, 1.05, -0.02]}><sphereGeometry args={[0.345, 18, 12, 0, PI * 2, 0, theta]} />{m}</mesh>;
  switch (style) {
    case 0: return cap(PI / 2.4);
    case 1: return cap(PI / 2);
    case 2: return <>{cap(PI / 2)}<mesh position={[0, 0.8, -0.18]}><boxGeometry args={[0.55, 0.5, 0.2]} />{m}</mesh></>;
    case 3: return <>{cap(PI / 2)}<mesh position={[0, 1.38, -0.05]}><sphereGeometry args={[0.14, 12, 10]} />{m}</mesh></>;
    case 4: return <>{cap(PI / 2)}{[-0.25, 0, 0.25].map(x => <mesh key={x} position={[x, 1.25, -0.05]}><sphereGeometry args={[0.14, 10, 8]} />{m}</mesh>)}</>;
    case 5: return null;
    case 6: return <mesh position={[0, 1.33, -0.02]}><boxGeometry args={[0.08, 0.2, 0.55]} />{m}</mesh>;
    case 7: return <>{cap(PI / 2)}{[-1, 1].map(k => <mesh key={k} position={[k * 0.36, 0.9, -0.05]}><sphereGeometry args={[0.11, 10, 8]} />{m}</mesh>)}</>;
    default: return cap(PI / 2);
  }
}

function Hat({ id, color }: { id?: string; color: string }) {
  const halo = useRef<any>(null);
  useFrame(({ clock }) => { if (halo.current) halo.current.position.y = 1.55 + Math.sin(clock.elapsedTime * 2) * 0.03; });
  switch (id) {
    case 'cap': return <group position={[0, 1.18, 0]}><mesh><sphereGeometry args={[0.35, 16, 8, 0, PI * 2, 0, PI / 2]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0, 0, 0.3]} rotation={[PI / 2.3, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.03, 16]} /><meshStandardMaterial color={color} /></mesh></group>;
    case 'beanie': return <group position={[0, 1.14, 0]}><mesh><sphereGeometry args={[0.36, 16, 10, 0, PI * 2, 0, PI / 2]} /><meshStandardMaterial color="#dc2626" /></mesh><mesh position={[0, 0.38, 0]}><sphereGeometry args={[0.08, 8, 8]} /><meshStandardMaterial color="#fff" /></mesh></group>;
    case 'helmet': return <group position={[0, 1.16, 0]}><mesh><sphereGeometry args={[0.37, 16, 10, 0, PI * 2, 0, PI / 2]} /><meshStandardMaterial color="#facc15" roughness={0.3} /></mesh><mesh><cylinderGeometry args={[0.45, 0.45, 0.03, 20]} /><meshStandardMaterial color="#facc15" /></mesh></group>;
    case 'cone': return <group position={[0, 1.25, 0]}><mesh position={[0, 0.3, 0]}><coneGeometry args={[0.3, 0.7, 16]} /><meshStandardMaterial color="#f97316" /></mesh><mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.17, 0.2, 0.1, 16]} /><meshStandardMaterial color="#fff" /></mesh><mesh><boxGeometry args={[0.7, 0.06, 0.7]} /><meshStandardMaterial color="#f97316" /></mesh></group>;
    case 'pallet': return <group position={[0, 1.36, 0]}>{[-0.24, 0, 0.24].map(z => <mesh key={z} position={[0, 0.06, z]}><boxGeometry args={[0.8, 0.04, 0.16]} /><meshStandardMaterial color="#a16207" /></mesh>)}{[-0.3, 0.3].map(x => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.1, 0.08, 0.7]} /><meshStandardMaterial color="#854d0e" /></mesh>)}</group>;
    case 'chicken': return <group position={[0, 1.15, 0]}><mesh><sphereGeometry args={[0.38, 16, 12, 0, PI * 2, 0, PI / 1.8]} /><meshStandardMaterial color="#fafafa" /></mesh>{[-0.1, 0, 0.1].map((z, i) => <mesh key={z} position={[0, 0.4 + (i === 1 ? 0.05 : 0), z]}><sphereGeometry args={[0.08, 8, 8]} /><meshStandardMaterial color="#ef4444" /></mesh>)}<mesh position={[0, 0.02, 0.4]} rotation={[PI / 2, 0, 0]}><coneGeometry args={[0.07, 0.16, 8]} /><meshStandardMaterial color="#f59e0b" /></mesh></group>;
    case 'durian': return <group position={[0, 1.3, 0]}><mesh><sphereGeometry args={[0.3, 12, 10]} /><meshStandardMaterial color="#65a30d" /></mesh>{Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, b = 0.3 + (i % 4) * 0.35; return <mesh key={i} position={[Math.sin(a) * Math.sin(b) * 0.3, Math.cos(b) * 0.3, Math.cos(a) * Math.sin(b) * 0.3]} rotation={[b * Math.cos(a), 0, -b * Math.sin(a)]}><coneGeometry args={[0.05, 0.14, 6]} /><meshStandardMaterial color="#4d7c0f" /></mesh>; })}</group>;
    case 'crown': return <group position={[0, 1.33, 0]}><mesh><cylinderGeometry args={[0.24, 0.24, 0.16, 16, 1, true]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} side={2} /></mesh>{Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[Math.sin(i) * 0.24, 0.13, Math.cos(i) * 0.24]}><coneGeometry args={[0.05, 0.12, 4]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} /></mesh>)}<mesh position={[0, 0, 0.24]}><sphereGeometry args={[0.04]} /><meshStandardMaterial color="#e11d48" emissive="#e11d48" /></mesh></group>;
    case 'tophat': return <group position={[0, 1.28, 0]}><mesh><cylinderGeometry args={[0.42, 0.42, 0.03, 24]} /><meshStandardMaterial color="#111827" /></mesh><mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.24, 0.26, 0.45, 20]} /><meshStandardMaterial color="#111827" /></mesh><mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.262, 0.262, 0.08, 20]} /><meshStandardMaterial color={color} /></mesh></group>;
    case 'santa': return <group position={[0, 1.2, 0]}><mesh position={[0, 0.02, 0]}><torusGeometry args={[0.33, 0.07, 8, 20]} /><meshStandardMaterial color="#f8fafc" /></mesh><mesh position={[0.05, 0.3, -0.03]} rotation={[0, 0, -0.35]}><coneGeometry args={[0.32, 0.65, 16]} /><meshStandardMaterial color="#dc2626" /></mesh><mesh position={[0.2, 0.58, -0.03]}><sphereGeometry args={[0.08, 10, 8]} /><meshStandardMaterial color="#f8fafc" /></mesh></group>;
    case 'party': return <group position={[0, 1.3, 0]} rotation={[0, 0, 0.15]}><mesh position={[0, 0.25, 0]}><coneGeometry args={[0.2, 0.55, 16]} /><meshStandardMaterial color="#a855f7" emissive="#7c3aed" emissiveIntensity={0.2} /></mesh>{[0.1, 0.25, 0.4].map(y => <mesh key={y} position={[0, y, 0]}><torusGeometry args={[0.2 * (1 - (y + 0.02) / 0.55) + 0.01, 0.015, 6, 16]} /><meshStandardMaterial color="#fde047" /></mesh>)}<mesh position={[0, 0.55, 0]}><sphereGeometry args={[0.06, 8, 6]} /><meshStandardMaterial color="#f472b6" /></mesh></group>;
    case 'halo': return <mesh ref={halo} position={[0, 1.55, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.22, 0.03, 8, 24]} /><meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={1.5} /></mesh>;
    default: return null;
  }
}

function FaceItem({ id }: { id?: string }) {
  switch (id) {
    case 'glasses': return <group position={[0, 1.0, 0.31]}>{[-0.1, 0.1].map(x => <mesh key={x} position={[x, 0, 0]}><torusGeometry args={[0.065, 0.012, 6, 16]} /><meshStandardMaterial color="#334155" /></mesh>)}<mesh><boxGeometry args={[0.07, 0.012, 0.01]} /><meshStandardMaterial color="#334155" /></mesh></group>;
    case 'sunglasses': return <group position={[0, 1.0, 0.31]}>{[-0.1, 0.1].map(x => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.15, 0.08, 0.02]} /><meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.1} /></mesh>)}<mesh><boxGeometry args={[0.36, 0.02, 0.02]} /><meshStandardMaterial color="#0f172a" /></mesh></group>;
    case 'mask': return <group position={[0, 1.0, 0.3]}><mesh><boxGeometry args={[0.5, 0.12, 0.04]} /><meshStandardMaterial color="#1d4ed8" /></mesh>{[-0.1, 0.1].map(x => <mesh key={x} position={[x, 0, 0.025]}><sphereGeometry args={[0.035, 8, 6]} /><meshBasicMaterial color="#fff" /></mesh>)}</group>;
    case 'clown': return <mesh position={[0, 0.95, 0.33]}><sphereGeometry args={[0.06, 12, 10]} /><meshStandardMaterial color="#ef4444" emissive="#b91c1c" emissiveIntensity={0.3} /></mesh>;
    default: return null;
  }
}

function Back({ id, color }: { id?: string; color: string }) {
  const flap = useRef<any>(null);
  useFrame(({ clock }) => { if (flap.current) flap.current.rotation.x = 0.15 + Math.sin(clock.elapsedTime * 3) * 0.08; });
  if (id === 'cape') return <group ref={flap} position={[0, 0.7, -0.24]}><mesh position={[0, -0.25, 0]}><boxGeometry args={[0.55, 0.65, 0.02]} /><meshStandardMaterial color="#dc2626" /></mesh></group>;
  if (id === 'wings') return <group ref={flap} position={[0, 0.6, -0.25]}>{[-1, 1].map(k => <mesh key={k} position={[k * 0.25, 0.05, 0]} rotation={[0, 0, k * 0.5]} scale={[1, 1.6, 0.25]}><sphereGeometry args={[0.18, 12, 10]} /><meshStandardMaterial color="#fff" emissive="#e0f2fe" emissiveIntensity={0.4} /></mesh>)}</group>;
  if (id === 'jetpack') return <group position={[0, 0.65, -0.3]}>{[-0.12, 0.12].map(x => <group key={x} position={[x, 0, 0]}>
    <mesh><cylinderGeometry args={[0.1, 0.1, 0.42, 12]} /><meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} /></mesh>
    <mesh position={[0, 0.25, 0]}><coneGeometry args={[0.1, 0.12, 12]} /><meshStandardMaterial color={color} /></mesh>
    <mesh ref={x < 0 ? flap : undefined} position={[0, -0.3, 0]} rotation={[PI, 0, 0]}><coneGeometry args={[0.07, 0.22, 10]} /><meshStandardMaterial color="#f97316" emissive="#f59e0b" emissiveIntensity={2} transparent opacity={0.85} /></mesh></group>)}</group>;
  return null;
}

export function AvatarMesh({ avatar, color, position, scale = 1, bob = true, rotationY = 0, spin = false }: { avatar: Avatar; color: string; position: [number, number, number]; scale?: number; bob?: boolean; rotationY?: number; spin?: boolean }) {
  const g = useRef<Group>(null); const phase = useRef(Math.random() * 6);
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    if (bob) g.current.position.y = position[1] + Math.abs(Math.sin(clock.elapsedTime * 2 + phase.current)) * 0.05 * scale;
    if (spin) g.current.rotation.y += dt * 0.8;
  });
  const hc = HAIR_COLORS[(avatar.hairColor ?? avatar.hair) % HAIR_COLORS.length];
  const bodyW = avatar.body === 'm' ? 0.3 : avatar.body === 'f' ? 0.24 : 0.27;
  const banana = avatar.suit === 'banana'; const outfit = banana ? '#facc15' : color;
  const hideHair = ['helmet', 'chicken', 'beanie'].includes(avatar.hat ?? '');
  return (
    <group ref={g} position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh position={[-0.09, 0.15, 0]}><cylinderGeometry args={[0.06, 0.06, 0.3, 8]} /><meshStandardMaterial color={banana ? '#facc15' : '#1e293b'} /></mesh>
      <mesh position={[0.09, 0.15, 0]}><cylinderGeometry args={[0.06, 0.06, 0.3, 8]} /><meshStandardMaterial color={banana ? '#facc15' : '#1e293b'} /></mesh>
      <mesh position={[0, 0.48, 0]}><cylinderGeometry args={[bodyW * 0.85, bodyW, 0.42, 12]} /><meshStandardMaterial color={outfit} roughness={0.5} /></mesh>
      {avatar.body === 'f' && <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.3, 0.3, 12]} /><meshStandardMaterial color={outfit} /></mesh>}
      <mesh position={[0, 0.98, 0]}><sphereGeometry args={[0.32, 20, 16]} /><meshStandardMaterial color={avatar.skin} roughness={0.7} /></mesh>
      <Eyes style={avatar.eyes ?? 0} />
      <Mouth style={avatar.mouth ?? 0} />
      <Facial style={avatar.facial ?? 0} color={hc} />
      {!hideHair && !banana && <Hair style={avatar.hair} color={hc} />}
      {banana && <group position={[0, 0.85, -0.16]}><mesh rotation={[0.15, 0, 0]}><capsuleGeometry args={[0.36, 0.9, 8, 16]} /><meshStandardMaterial color="#facc15" /></mesh><mesh position={[0, 0.85, 0.1]} rotation={[0.5, 0, 0]}><cylinderGeometry args={[0.04, 0.08, 0.25, 8]} /><meshStandardMaterial color="#713f12" /></mesh></group>}
      <Hat id={avatar.hat} color={color} />
      <FaceItem id={avatar.face} />
      <Back id={avatar.back} color={color} />
    </group>
  );
}
