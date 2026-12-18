import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group, Sprite } from 'three';
import { deptById } from '../game/catalog';
import { FONT, makeTexture } from './labels';
import { StreetLamp } from './Lights';

/** PROPOSAL (Dew 2026-12-18): staff who resigned get a name plaque in a Thank-you garden at the far right of the map. */
export interface Farewell { id: string; name: string; gameName: string; deptId: Parameters<typeof deptById>[0]; from: string; to: string; flowers?: number }

const GOLD = '#fbbf24', CREAM = '#fff7ed';

function plaqueTexture(f: Farewell) {
  const d = deptById(f.deptId);
  return makeTexture(512, 320, c => {
    c.fillStyle = '#3f2a1d'; c.beginPath(); c.roundRect(0, 0, 512, 320, 26); c.fill();
    c.fillStyle = CREAM; c.beginPath(); c.roundRect(12, 12, 488, 296, 18); c.fill();
    c.fillStyle = d.color; c.beginPath(); c.roundRect(12, 12, 488, 54, [18, 18, 0, 0]); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 30px ${FONT}`; c.fillStyle = '#0b1230'; c.fillText(`🙏 THANK YOU · ${d.nameTh}`, 256, 40);
    c.font = `800 58px ${FONT}`; c.fillStyle = '#1e293b'; c.fillText(f.gameName, 256, 122);
    c.font = `600 30px ${FONT}`; c.fillStyle = '#475569'; c.fillText(f.name, 256, 180);
    c.font = `600 28px ${FONT}`; c.fillStyle = '#92400e'; c.fillText(`${f.from} – ${f.to}`, 256, 232);
    c.font = `700 28px ${FONT}`; c.fillStyle = '#be185d'; c.fillText(`💐 ${f.flowers ?? 0} ดอกไม้จากเพื่อน`, 256, 278);
  });
}

function Plaque({ f, position, rotationY = 0 }: { f: Farewell; position: [number, number, number]; rotationY?: number }) {
  const tex = useMemo(() => plaqueTexture(f), [f]);
  const d = deptById(f.deptId);
  return <group position={position} rotation={[0, rotationY, 0]}>
    {[-0.72, 0.72].map(x => <mesh key={x} position={[x, 0.6, 0]}><boxGeometry args={[0.1, 1.2, 0.1]} /><meshStandardMaterial color="#5b3a24" /></mesh>)}
    <mesh position={[0, 1.15, 0]}><boxGeometry args={[1.7, 1.08, 0.08]} /><meshStandardMaterial color="#5b3a24" /></mesh>
    <mesh position={[0, 1.15, 0.045]}><planeGeometry args={[1.62, 1.0]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    <mesh position={[0, 1.75, 0]}><boxGeometry args={[1.8, 0.08, 0.16]} /><meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={0.4} /></mesh>
    {/* flower bed in front of the plaque */}
    <mesh position={[0, 0.08, 0.45]}><boxGeometry args={[1.5, 0.16, 0.4]} /><meshStandardMaterial color="#78350f" /></mesh>
    {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[-0.6 + i * 0.24, 0.24, 0.45 + (i % 2 ? 0.08 : -0.06)]}><sphereGeometry args={[0.09, 8, 6]} /><meshStandardMaterial color={['#f472b6', '#fde047', '#fb7185', '#c084fc', '#f9a8d4', '#fdba74'][i]} /></mesh>)}
  </group>;
}

function BlossomTree({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return <group position={position} scale={s}>
    <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.12, 0.18, 1.8, 8]} /><meshStandardMaterial color="#6b4226" /></mesh>
    {[[0, 2.1, 0, 0.9], [0.55, 1.85, 0.2, 0.6], [-0.5, 1.9, -0.15, 0.65], [0.1, 2.6, -0.2, 0.55]].map(([x, y, z, r], i) =>
      <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={i % 2 ? '#f9a8d4' : '#fbcfe8'} flatShading /></mesh>)}
  </group>;
}

function Petals() {
  const g = useRef<Group>(null);
  const seeds = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ x: ((i * 37) % 100) / 10 - 5, z: ((i * 53) % 90) / 10 - 4.5, o: i * 0.7 })), []);
  useFrame(({ clock }) => { const t = clock.elapsedTime; g.current?.children.forEach((m, i) => { const s = seeds[i]; m.position.set(s.x + Math.sin(t * 0.6 + s.o) * 0.4, 4 - ((t * 0.5 + s.o) % 4), s.z); m.rotation.set(t + s.o, t * 0.7, 0); }); });
  return <group ref={g}>{seeds.map((_, i) => <mesh key={i}><planeGeometry args={[0.12, 0.08]} /><meshBasicMaterial color="#fbcfe8" side={2} /></mesh>)}</group>;
}

export function ThankYouGarden({ position, list, night }: { position: [number, number, number]; list: Farewell[]; night: boolean }) {
  const signRef = useRef<Sprite>(null);
  const sign = useMemo(() => makeTexture(1024, 300, c => {
    const g = c.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, '#f59e0b'); g.addColorStop(0.5, '#fde68a'); g.addColorStop(1, '#f59e0b');
    c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, 1024, 300, 60); c.fill();
    c.fillStyle = '#7c2d12'; c.beginPath(); c.roundRect(14, 14, 996, 272, 50); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 120px ${FONT}`; c.fillStyle = '#fde68a'; c.fillText('THANK YOU', 512, 120);
    c.font = `700 52px ${FONT}`; c.fillStyle = '#fff7ed'; c.fillText('ขอบคุณที่ร่วมเดินทางกับ HAVI DDP', 512, 225);
  }), []);
  useFrame(({ clock }) => { if (signRef.current) signRef.current.position.y = 5.3 + Math.sin(clock.elapsedTime * 1.4) * 0.08; });
  // two curved rows of plaques facing the city (front row 3, back row 4); the garden grows when more are needed
  const spots: [number, number, number, number][] = [];
  const rows = [{ r: 3.6, n: 3, step: 0.56 }, { r: 5.6, n: 4, step: 0.37 }];
  for (const row of rows) for (let i = 0; i < row.n; i++) { const a = (i - (row.n - 1) / 2) * row.step; spots.push([Math.sin(a) * row.r, 0.15, 1.8 - Math.cos(a) * row.r, -a]); }
  const im = sign.image as HTMLCanvasElement;
  return <group position={position} rotation={[0, -0.35, 0]}>
    {/* round grass deck with a gold edge and a stone path from the city side */}
    <mesh position={[0, 0, 0]}><cylinderGeometry args={[6.6, 6.9, 0.3, 40]} /><meshStandardMaterial color="#3f7d4e" /></mesh>
    <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[6.35, 6.6, 64]} /><meshBasicMaterial color={GOLD} transparent opacity={night ? 0.9 : 0.6} toneMapped={false} /></mesh>
    {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[0, 0.17, 6 - i * 0.9]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.36, 12]} /><meshStandardMaterial color="#e7e5e4" /></mesh>)}
    {/* arch */}
    {[-2.6, 2.6].map(x => <mesh key={x} position={[x, 2.3, -5.5]}><cylinderGeometry args={[0.22, 0.26, 4.6, 12]} /><meshStandardMaterial color="#fef3c7" /></mesh>)}
    <mesh position={[0, 4.55, -5.5]}><boxGeometry args={[6, 0.3, 0.5]} /><meshStandardMaterial color="#fef3c7" /></mesh>
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-2.4 + i * 0.6, 4.75, -5.35]}><sphereGeometry args={[0.16, 10, 8]} /><meshStandardMaterial color={i % 2 ? '#f9a8d4' : '#fde68a'} emissive={i % 2 ? '#f472b6' : '#facc15'} emissiveIntensity={night ? 1.6 : 0.3} toneMapped={false} /></mesh>)}
    <sprite ref={signRef} position={[0, 5.3, -5.3]} scale={[5.4, 5.4 * im.height / im.width, 1]}><spriteMaterial map={sign} toneMapped={false} /></sprite>
    {/* heart lantern in the middle of the arch */}
    <mesh position={[0, 3.5, -5.5]}><octahedronGeometry args={[0.45, 0]} /><meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={night ? 2 : 0.5} toneMapped={false} /></mesh>
    {night && <pointLight position={[0, 3, -1]} intensity={25} distance={12} color="#fcd34d" />}
    {list.slice(0, spots.length).map((f, i) => <Plaque key={f.id} f={f} position={[spots[i][0], spots[i][1], spots[i][2]]} rotationY={spots[i][3]} />)}
    {/* empty frames for the next names so the garden never looks unfinished */}
    {spots.slice(list.length).map(([x, y, z, r], i) => <group key={'e' + i} position={[x, y, z]} rotation={[0, r, 0]}><mesh position={[0, 0.08, 0.45]}><boxGeometry args={[1.5, 0.16, 0.4]} /><meshStandardMaterial color="#78350f" /></mesh></group>)}
    <BlossomTree position={[-5.2, 0.15, -3]} s={1.2} /><BlossomTree position={[5.2, 0.15, -3]} s={1.2} /><BlossomTree position={[-5.6, 0.15, 1.6]} /><BlossomTree position={[5.6, 0.15, 1.6]} />
    {/* bench */}
    <group position={[0, 0.15, 3.6]}><mesh position={[0, 0.4, 0]}><boxGeometry args={[1.8, 0.1, 0.5]} /><meshStandardMaterial color="#a16207" /></mesh>{[-0.75, 0.75].map(x => <mesh key={x} position={[x, 0.2, 0]}><boxGeometry args={[0.1, 0.4, 0.45]} /><meshStandardMaterial color="#44403c" /></mesh>)}</group>
    {[[-4.2, 4.6], [4.2, 4.6], [-6.2, -1], [6.2, -1]].map(([x, z]) => <StreetLamp key={`${x},${z}`} night={night} position={[x, 0.15, z]} h={2.4} />)}
    <Petals />
  </group>;
}
