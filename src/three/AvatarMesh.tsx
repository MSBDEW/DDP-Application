import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import type { Avatar } from '../game/economy';
import { HAIR_COLORS } from '../game/catalog';
import { HatV20, FaceV20, BackV20, HandV20, SuitDetailV20, SUIT_LOOK_V20, HIDE_HAIR_V20 } from './ItemsV20';
import { SUIT_LOOK_V27, HIDE_HAIR_V27 } from './ItemsV27';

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
  if (style === 5) return <>{[-0.1, 0.1].map(x => <group key={x} position={[x, 1.0, 0.285]}><mesh scale={[1.5, 0.75, 0.5]}><sphereGeometry args={[0.05, 12, 8]} /><meshBasicMaterial color="#fff" /></mesh><mesh position={[0, 0, 0.022]}><sphereGeometry args={[0.03, 10, 8]} /><meshBasicMaterial color="#3b2a1e" /></mesh><mesh position={[0, 0.03, 0.01]} scale={[1.6, 0.25, 0.4]}><sphereGeometry args={[0.05, 10, 6]} />{black}</mesh></group>)}</>;
  return <>{eye(-0.1, style)}{eye(0.1, style)}</>;
}

function Mouth({ style }: { style: number }) {
  switch (style) {
    case 1: return <mesh position={[0, 0.89, 0.305]} rotation={[0, 0, PI]}><circleGeometry args={[0.07, 16, 0, PI]} /><meshBasicMaterial color="#7f1d1d" /></mesh>;
    case 2: return <mesh position={[0, 0.87, 0.3]}><torusGeometry args={[0.035, 0.014, 8, 16]} /><meshBasicMaterial color="#7f1d1d" /></mesh>;
    case 3: return <group><mesh position={[0, 0.9, 0.3]} rotation={[0, 0, PI]}><torusGeometry args={[0.055, 0.012, 6, 12, PI]} /><meshBasicMaterial color="#7f1d1d" /></mesh><mesh position={[0.02, 0.84, 0.29]} scale={[1, 1.2, 0.5]}><sphereGeometry args={[0.035, 10, 8]} /><meshBasicMaterial color="#f472b6" /></mesh></group>;
    case 4: return <mesh position={[0, 0.88, 0.305]}><boxGeometry args={[0.09, 0.015, 0.01]} /><meshBasicMaterial color="#7f1d1d" /></mesh>;
    case 5: return <group position={[0, 0.89, 0.3]} rotation={[0, 0, PI]}><mesh><circleGeometry args={[0.07, 16, 0, PI]} /><meshBasicMaterial color="#7f1d1d" /></mesh><mesh position={[0, 0.045, 0.002]}><planeGeometry args={[0.11, 0.025]} /><meshBasicMaterial color="#fff" /></mesh></group>;
    default: return <mesh position={[0, 0.9, 0.3]} rotation={[0, 0, PI]}><torusGeometry args={[0.055, 0.012, 6, 12, PI]} /><meshBasicMaterial color="#7f1d1d" /></mesh>;
  }
}

function Brows({ style, color }: { style: number; color: string }) {
  if (style === 4) return null;
  const m = <meshStandardMaterial color={color} roughness={0.9} />;
  const t = [0.016, 0.028, 0.018, 0.022][style] ?? 0.016;
  return <>{[-1, 1].map(k => <mesh key={k} position={[k * 0.1, 1.085 + (style === 2 ? 0.01 : 0), 0.29]} rotation={[-0.25, 0, style === 3 ? -k * 0.35 : style === 2 ? k * 0.15 : 0]}>
    {style === 2 ? <torusGeometry args={[0.045, t / 2, 4, 10, PI * 0.8]} /> : <boxGeometry args={[0.09, t, 0.015]} />}{m}</mesh>)}</>;
}
function Nose({ style, skin }: { style: number; skin: string }) {
  switch (style) {
    case 1: return <mesh position={[0, 0.95, 0.315]}><sphereGeometry args={[0.022, 8, 6]} /><meshStandardMaterial color={skin} roughness={0.6} /></mesh>;
    case 2: return <mesh position={[0, 0.95, 0.31]}><sphereGeometry args={[0.045, 12, 10]} /><meshStandardMaterial color={skin} roughness={0.5} /></mesh>;
    case 3: return <mesh position={[0, 0.96, 0.32]} rotation={[PI / 2.4, 0, 0]}><coneGeometry args={[0.035, 0.11, 8]} /><meshStandardMaterial color={skin} roughness={0.6} /></mesh>;
    default: return null;
  }
}
const SHAPE: [number, number, number][] = [[1, 1, 1], [1.1, 0.94, 1], [0.93, 1.08, 0.97], [1.06, 1.03, 1.04]];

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
    default: return <HatV20 id={id} color={color} />;
  }
}

function FaceItem({ id }: { id?: string }) {
  switch (id) {
    case 'glasses': return <group position={[0, 1.0, 0.31]}>{[-0.1, 0.1].map(x => <mesh key={x} position={[x, 0, 0]}><torusGeometry args={[0.065, 0.012, 6, 16]} /><meshStandardMaterial color="#334155" /></mesh>)}<mesh><boxGeometry args={[0.07, 0.012, 0.01]} /><meshStandardMaterial color="#334155" /></mesh></group>;
    case 'sunglasses': return <group position={[0, 1.0, 0.31]}>{[-0.1, 0.1].map(x => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.15, 0.08, 0.02]} /><meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.1} /></mesh>)}<mesh><boxGeometry args={[0.36, 0.02, 0.02]} /><meshStandardMaterial color="#0f172a" /></mesh></group>;
    case 'mask': return <group position={[0, 1.0, 0.3]}><mesh><boxGeometry args={[0.5, 0.12, 0.04]} /><meshStandardMaterial color="#1d4ed8" /></mesh>{[-0.1, 0.1].map(x => <mesh key={x} position={[x, 0, 0.025]}><sphereGeometry args={[0.035, 8, 6]} /><meshBasicMaterial color="#fff" /></mesh>)}</group>;
    case 'headset': return <group position={[0, 0.98, 0]}><mesh rotation={[0, 0, 0]}><torusGeometry args={[0.34, 0.025, 6, 20, PI]} /><meshStandardMaterial color="#1f2937" /></mesh>
      {[-1, 1].map(k => <mesh key={k} position={[k * 0.33, -0.02, 0]} rotation={[0, 0, PI / 2]}><cylinderGeometry args={[0.09, 0.09, 0.07, 14]} /><meshStandardMaterial color="#111827" /></mesh>)}
      <mesh position={[0.22, -0.13, 0.2]} rotation={[0.4, -0.7, 0]}><cylinderGeometry args={[0.012, 0.012, 0.28, 6]} /><meshStandardMaterial color="#111827" /></mesh>
      <mesh position={[0.1, -0.15, 0.31]}><sphereGeometry args={[0.03, 8, 6]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6} /></mesh></group>;
    case 'clown': return <mesh position={[0, 0.95, 0.33]}><sphereGeometry args={[0.06, 12, 10]} /><meshStandardMaterial color="#ef4444" emissive="#b91c1c" emissiveIntensity={0.3} /></mesh>;
    default: return <FaceV20 id={id} />;
  }
}

function Back({ id, color }: { id?: string; color: string }) {
  const flap = useRef<any>(null);
  useFrame(({ clock }) => { if (flap.current) flap.current.rotation.x = 0.15 + Math.sin(clock.elapsedTime * 3) * 0.08; });
  if (id === 'goldcape') return <group ref={flap} position={[0, 0.72, -0.24]}><mesh position={[0, -0.28, 0]}><boxGeometry args={[0.62, 0.72, 0.02]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.25} emissive="#b45309" emissiveIntensity={0.35} /></mesh>
    <mesh position={[0, -0.25, -0.015]}><circleGeometry args={[0.1, 5]} /><meshStandardMaterial color="#fff7d6" emissive="#fde68a" emissiveIntensity={1} side={2} /></mesh>
    <mesh position={[0, 0.06, 0.02]} rotation={[0, 0, PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.6, 10]} /><meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.3} /></mesh></group>;
  if (id === 'cape') return <group ref={flap} position={[0, 0.7, -0.24]}><mesh position={[0, -0.25, 0]}><boxGeometry args={[0.55, 0.65, 0.02]} /><meshStandardMaterial color="#dc2626" /></mesh></group>;
  if (id === 'wings') return <group ref={flap} position={[0, 0.6, -0.25]}>{[-1, 1].map(k => <mesh key={k} position={[k * 0.25, 0.05, 0]} rotation={[0, 0, k * 0.5]} scale={[1, 1.6, 0.25]}><sphereGeometry args={[0.18, 12, 10]} /><meshStandardMaterial color="#fff" emissive="#e0f2fe" emissiveIntensity={0.4} /></mesh>)}</group>;
  if (id === 'jetpack') return <group position={[0, 0.65, -0.3]}>{[-0.12, 0.12].map(x => <group key={x} position={[x, 0, 0]}>
    <mesh><cylinderGeometry args={[0.1, 0.1, 0.42, 12]} /><meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} /></mesh>
    <mesh position={[0, 0.25, 0]}><coneGeometry args={[0.1, 0.12, 12]} /><meshStandardMaterial color={color} /></mesh>
    <mesh ref={x < 0 ? flap : undefined} position={[0, -0.3, 0]} rotation={[PI, 0, 0]}><coneGeometry args={[0.07, 0.22, 10]} /><meshStandardMaterial color="#f97316" emissive="#f59e0b" emissiveIntensity={2} transparent opacity={0.85} /></mesh></group>)}</group>;
  return <BackV20 id={id} color={color} />;
}

/** Item held in the right hand (v0.19). */
function HandItem({ id, color }: { id?: string; color: string }) {
  const g = useRef<any>(null);
  useFrame(({ clock }) => { if (g.current && id === 'minitrophy') g.current.rotation.y = clock.elapsedTime * 1.5; });
  switch (id) {
    case 'coffee': return <group><mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.055, 0.042, 0.15, 14]} /><meshStandardMaterial color="#f8fafc" /></mesh><mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.057, 0.05, 0.05, 14]} /><meshStandardMaterial color="#92400e" /></mesh><mesh position={[0, 0.145, 0]}><cylinderGeometry args={[0.06, 0.058, 0.025, 14]} /><meshStandardMaterial color={color} /></mesh></group>;
    case 'scanner': return <group rotation={[0.3, 0, 0]}><mesh position={[0, 0.02, 0]}><boxGeometry args={[0.05, 0.13, 0.06]} /><meshStandardMaterial color="#1f2937" /></mesh><mesh position={[0, 0.1, 0.06]}><boxGeometry args={[0.07, 0.07, 0.16]} /><meshStandardMaterial color="#facc15" /></mesh><mesh position={[0, 0.1, 0.145]}><planeGeometry args={[0.05, 0.04]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2} /></mesh></group>;
    case 'radio': return <group><mesh position={[0, 0.06, 0]}><boxGeometry args={[0.08, 0.17, 0.04]} /><meshStandardMaterial color="#111827" /></mesh><mesh position={[0.025, 0.2, 0]}><cylinderGeometry args={[0.008, 0.012, 0.13, 6]} /><meshStandardMaterial color="#111827" /></mesh><mesh position={[0, 0.1, 0.021]}><planeGeometry args={[0.05, 0.03]} /><meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1} /></mesh></group>;
    case 'tablet': return <group position={[0, 0.08, 0.06]} rotation={[-0.9, 0, 0]}><mesh><boxGeometry args={[0.2, 0.27, 0.015]} /><meshStandardMaterial color="#1f2937" /></mesh><mesh position={[0, 0, 0.009]}><planeGeometry args={[0.17, 0.23]} /><meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.8} /></mesh></group>;
    case 'briefcase': return <group position={[0, -0.1, 0]}><mesh><boxGeometry args={[0.07, 0.22, 0.3]} /><meshStandardMaterial color="#5b3a1e" roughness={0.5} /></mesh><mesh position={[0, 0.13, 0]}><torusGeometry args={[0.04, 0.012, 6, 12, PI]} /><meshStandardMaterial color="#111827" /></mesh><mesh position={[0.036, 0.04, 0]}><boxGeometry args={[0.005, 0.03, 0.06]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} /></mesh></group>;
    case 'minitrophy': return <group ref={g} position={[0, 0.05, 0]}><mesh position={[0, 0.02, 0]}><boxGeometry args={[0.08, 0.04, 0.08]} /><meshStandardMaterial color="#1f2937" /></mesh><mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.015, 0.03, 0.08, 10]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} /></mesh><mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.07, 0.025, 0.11, 14, 1, true]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.15} emissive="#b45309" emissiveIntensity={0.3} side={2} /></mesh></group>;
    default: return <HandV20 id={id} color={color} />;
  }
}

/** Torso, sleeves and trousers per outfit (v0.19). Defaults to a plain team-colour shirt. */
const SUIT_LOOK: Record<string, { top: string; sleeve: string; legs: string; shoe?: string }> = {
  polo: { top: '', sleeve: '', legs: '#1e293b' },
  vest: { top: '', sleeve: '', legs: '#334155', shoe: '#78350f' },
  coldjacket: { top: '#1e3a8a', sleeve: '#1e3a8a', legs: '#1e293b' },
  overall: { top: '#2563eb', sleeve: '#e2e8f0', legs: '#2563eb', shoe: '#78350f' },
  bizsuit: { top: '#1f2937', sleeve: '#1f2937', legs: '#1f2937', shoe: '#0b0b0b' },
  pilot: { top: '#4d5d3a', sleeve: '#4d5d3a', legs: '#4d5d3a', shoe: '#3f2a14' },
  ddpjacket: { top: '#111111', sleeve: '#111111', legs: '#1e3a8a' },
  banana: { top: '#facc15', sleeve: '#facc15', legs: '#facc15', shoe: '#a16207' },
};
function SuitDetail({ id, color, w }: { id?: string; color: string; w: number }) {
  const r = w * 0.93 + 0.012; // just outside the torso
  switch (id) {
    case 'polo': return <group><mesh position={[0, 0.69, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.03, 6, 16]} /><meshStandardMaterial color="#f8fafc" /></mesh><mesh position={[-0.1, 0.56, r * 0.92]}><boxGeometry args={[0.08, 0.06, 0.01]} /><meshStandardMaterial color="#f8fafc" /></mesh></group>;
    case 'vest': return <group><mesh position={[0, 0.48, 0]}><cylinderGeometry args={[r * 0.88, r + 0.005, 0.4, 14, 1, true]} /><meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.25} side={2} /></mesh>{[0.4, 0.55].map(y => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[r * (0.9 + (0.6 - y) * 0.2) + 0.012, r * (0.9 + (0.6 - y) * 0.2) + 0.012, 0.035, 16, 1, true]} /><meshStandardMaterial color="#e5e7eb" metalness={0.9} roughness={0.15} emissive="#e5e7eb" emissiveIntensity={0.3} side={2} /></mesh>)}</group>;
    case 'coldjacket': return <group>{[0.33, 0.45, 0.57].map(y => <mesh key={y} position={[0, y, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[r * (0.95 - (y - 0.3) * 0.25), 0.03, 6, 20]} /><meshStandardMaterial color="#1e40af" /></mesh>)}<mesh position={[0, 0.71, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.15, 0.05, 8, 16]} /><meshStandardMaterial color="#e5e7eb" roughness={1} /></mesh></group>;
    case 'overall': return <group><mesh position={[0, 0.5, r * 0.9]}><boxGeometry args={[0.22, 0.2, 0.02]} /><meshStandardMaterial color="#1d4ed8" /></mesh>{[-0.08, 0.08].map(x => <mesh key={x} position={[x, 0.62, r * 0.85]}><boxGeometry args={[0.04, 0.16, 0.02]} /><meshStandardMaterial color="#1d4ed8" /></mesh>)}<mesh position={[0.15, 0.4, r * 0.8]}><boxGeometry args={[0.04, 0.12, 0.02]} /><meshStandardMaterial color="#94a3b8" metalness={0.8} /></mesh></group>;
    case 'bizsuit': return <group><mesh position={[0, 0.58, r * 0.86]} rotation={[0, 0, PI]}><coneGeometry args={[0.09, 0.2, 3]} /><meshStandardMaterial color="#f8fafc" /></mesh><mesh position={[0, 0.55, r * 0.9]}><boxGeometry args={[0.035, 0.18, 0.012]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0, 0.4, r * 0.9]}><sphereGeometry args={[0.015, 6, 6]} /><meshStandardMaterial color="#9ca3af" /></mesh></group>;
    case 'pilot': return <group><mesh position={[0, 0.48, r * 0.92]}><boxGeometry args={[0.02, 0.38, 0.01]} /><meshStandardMaterial color="#cbd5e1" metalness={0.8} /></mesh><mesh position={[-0.11, 0.58, r * 0.85]}><circleGeometry args={[0.04, 12]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0.11, 0.58, r * 0.85]}><boxGeometry args={[0.07, 0.04, 0.01]} /><meshStandardMaterial color="#fbbf24" /></mesh><mesh position={[0, 0.3, 0]}><cylinderGeometry args={[r + 0.01, r + 0.01, 0.05, 16, 1, true]} /><meshStandardMaterial color="#1f2937" side={2} /></mesh></group>;
    case 'ddpjacket': return <group><mesh position={[0, 0.5, -r * 0.9]} rotation={[0, PI, 0]}><planeGeometry args={[0.22, 0.14]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.3} emissive="#b45309" emissiveIntensity={0.3} /></mesh>{[-1, 1].map(k => <mesh key={k} position={[k * 0.07, 0.58, r * 0.88]} rotation={[0, 0, k * 0.5]}><boxGeometry args={[0.05, 0.22, 0.012]} /><meshStandardMaterial color="#262626" /></mesh>)}<mesh position={[0, 0.48, r * 0.92]}><boxGeometry args={[0.012, 0.36, 0.01]} /><meshStandardMaterial color="#d1d5db" metalness={0.9} /></mesh></group>;
    default: return <SuitDetailV20 id={id} color={color} w={w} />;
  }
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
  const look = SUIT_LOOK[avatar.suit ?? ''] ?? SUIT_LOOK_V20[avatar.suit ?? ''] ?? SUIT_LOOK_V27[avatar.suit ?? ''];
  const banana = avatar.suit === 'banana';
  const top = look?.top || color, sleeve = look?.sleeve || top, legs = look?.legs ?? '#1e293b', shoe = look?.shoe ?? '#0f172a';
  const hideHair = ['helmet', 'chicken', 'beanie', ...HIDE_HAIR_V20, ...HIDE_HAIR_V27].includes(avatar.hat ?? '');
  const sx = bodyW * 0.85 + 0.06; // shoulder x
  return (
    <group ref={g} position={position} scale={scale} rotation={[0, rotationY, 0]}>
      {[-0.09, 0.09].map(x => <group key={x}>
        <mesh position={[x, 0.17, 0]}><cylinderGeometry args={[0.06, 0.055, 0.28, 8]} /><meshStandardMaterial color={legs} /></mesh>
        <mesh position={[x, 0.03, 0.03]}><boxGeometry args={[0.11, 0.06, 0.18]} /><meshStandardMaterial color={shoe} roughness={0.4} /></mesh>
      </group>)}
      <mesh position={[0, 0.48, 0]}><cylinderGeometry args={[bodyW * 0.85, bodyW, 0.42, 14]} /><meshStandardMaterial color={top} roughness={0.5} /></mesh>
      {avatar.body === 'f' && <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.3, 0.3, 12]} /><meshStandardMaterial color={top} /></mesh>}
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.08, 0.09, 0.08, 10]} /><meshStandardMaterial color={avatar.skin} roughness={0.7} /></mesh>
      {[-1, 1].map(k => <group key={k} position={[k * sx, 0.64, 0]} rotation={[k === 1 && avatar.hand ? -0.7 : 0, 0, k * 0.12]}>
        <mesh position={[0, 0, 0]}><sphereGeometry args={[0.065, 10, 8]} /><meshStandardMaterial color={sleeve} /></mesh>
        <mesh position={[0, -0.16, 0]}><cylinderGeometry args={[0.055, 0.048, 0.3, 8]} /><meshStandardMaterial color={sleeve} roughness={0.5} /></mesh>
        <mesh position={[0, -0.33, 0]}><sphereGeometry args={[0.052, 10, 8]} /><meshStandardMaterial color={avatar.skin} roughness={0.7} /></mesh>
        {k === 1 && avatar.hand && <group position={[0, -0.36, 0.02]} rotation={[0.7, 0, -0.12]}><HandItem id={avatar.hand} color={color} /></group>}
      </group>)}
      <SuitDetail id={avatar.suit} color={color} w={bodyW} />
      <mesh position={[0, 0.98, 0]} scale={SHAPE[avatar.shape ?? 0] ?? SHAPE[0]}><sphereGeometry args={[0.32, 20, 16]} /><meshStandardMaterial color={avatar.skin} roughness={0.7} /></mesh>
      <Brows style={avatar.brows ?? 0} color={hc} />
      <Nose style={avatar.nose ?? 0} skin={avatar.skin} />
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
