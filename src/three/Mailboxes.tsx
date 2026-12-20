import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group } from 'three';
import { makeTexture, FONT, textTexture } from './labels';

/** v0.31 prototype (Dew 2026-12-20): two mailboxes in front of the Manager HQ door.
 *  Left 💌 = anonymous letter to the Manager, right 🐞 = bug report / game suggestion (with name).
 *  Emissive trims only, no real lights (v0.29.2 rule). A red bubble shows a count (Manager: unread / waiting; player: status updates). */
export type Box = 'letter' | 'report';
const STYLE: Record<Box, { body: string; trim: string; label: string; sub: string; bg: string }> = {
  letter: { body: '#7c3aed', trim: '#f0abfc', label: '💬 กล่องรับความคิดเห็น', sub: 'ไม่ระบุชื่อ · ถึง Manager', bg: 'rgba(76,29,149,0.92)' },
  report: { body: '#ea580c', trim: '#fde68a', label: '💡 ข้อเสนอแนะปรับปรุงกิจกรรม', sub: 'ระบุชื่อ · มีรางวัล 🪙', bg: 'rgba(194,65,12,0.92)' },
};

function Badge({ n }: { n: number }) {
  const tex = useMemo(() => makeTexture(128, 128, c => {
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(64, 64, 58, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 8; c.stroke();
    c.fillStyle = '#fff'; c.font = `900 64px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n > 9 ? '9+' : String(n), 64, 70);
  }), [n]);
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = 2.75 + Math.sin(clock.elapsedTime * 3) * 0.08; });
  return <group ref={g} position={[0.45, 2.75, 0]}><sprite scale={[0.5, 0.5, 1]}><spriteMaterial map={tex} depthWrite={false} /></sprite></group>;
}

function Mailbox({ box, position, count, night, onClick }: { box: Box; position: [number, number, number]; count: number; night: boolean; onClick: () => void }) {
  const st = STYLE[box];
  const sign = useMemo(() => textTexture(st.label, '#fff', st.bg, 44), [st]);
  const sub = useMemo(() => textTexture(st.sub, '#1c1917', '#fef3c7', 36), [st]);
  const flag = useRef<Group>(null); const slot = useRef<any>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (flag.current) flag.current.rotation.z = count > 0 ? -0.15 + Math.sin(t * 4) * 0.2 : -Math.PI / 2 + 0.2; // flag up and waving while there is something new
    if (slot.current) slot.current.emissiveIntensity = (night ? 1.6 : 0.8) + Math.sin(t * 2.5) * 0.4;
  });
  const sImg = sign.image as HTMLCanvasElement; const subImg = sub.image as HTMLCanvasElement;
  return <group position={position} onClick={e => { e.stopPropagation(); if (e.delta < 8) onClick(); }}
    onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    {/* stone base + post */}
    <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.42, 0.48, 0.16, 16]} /><meshStandardMaterial color="#334155" roughness={0.8} /></mesh>
    <mesh position={[0, 0.65, 0]}><boxGeometry args={[0.16, 1.0, 0.16]} /><meshStandardMaterial color="#1e293b" metalness={0.5} /></mesh>
    {/* body: box with a rounded (half-cylinder) roof, front faces +z */}
    <group position={[0, 1.38, 0]}>
      <mesh><boxGeometry args={[0.72, 0.5, 0.95]} /><meshStandardMaterial color={st.body} metalness={0.1} roughness={0.45} /></mesh>
      <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.36, 0.36, 0.95, 20, 1, false, Math.PI / 2, Math.PI]} /><meshStandardMaterial color={st.body} metalness={0.1} roughness={0.45} side={2} /></mesh>
      {/* glowing letter slot + trim on the front */}
      <mesh position={[0, 0.12, 0.481]}><planeGeometry args={[0.42, 0.06]} /><meshStandardMaterial ref={slot} color="#0b1020" emissive={st.trim} emissiveIntensity={1} toneMapped={false} /></mesh>
      <mesh position={[0, -0.25, 0.485]}><planeGeometry args={[0.72, 0.04]} /><meshBasicMaterial color={st.trim} toneMapped={false} /></mesh>
      {/* emblem on the front */}
      {box === 'letter'
        ? <mesh position={[0, -0.08, 0.49]}><circleGeometry args={[0.11, 20]} /><meshStandardMaterial color="#fdf4ff" emissive={st.trim} emissiveIntensity={0.9} toneMapped={false} /></mesh>
        : <group position={[0, -0.08, 0.49]}>
          <mesh><circleGeometry args={[0.11, 20]} /><meshStandardMaterial color="#1c1917" emissive="#fde68a" emissiveIntensity={0.25} /></mesh>
          {[-1, 1].map(s => <mesh key={s} position={[s * 0.13, 0, 0]}><planeGeometry args={[0.07, 0.02]} /><meshBasicMaterial color="#fde68a" toneMapped={false} /></mesh>)}
        </group>}
      {/* side flag */}
      <group ref={flag} position={[0.37, 0.1, -0.2]}>
        <mesh position={[0, 0.25, 0]}><boxGeometry args={[0.03, 0.5, 0.03]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
        <mesh position={[0.01, 0.45, -0.1]}><boxGeometry args={[0.02, 0.16, 0.2]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={count > 0 ? 0.8 : 0.1} /></mesh>
      </group>
    </group>
    {/* soft ground glow (additive, no light) */}
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.9, 24]} /><meshBasicMaterial color={st.trim} transparent opacity={night ? 0.28 : 0.12} depthWrite={false} toneMapped={false} /></mesh>
    <sprite position={[0, 2.35, 0]} scale={[(sImg.width / sImg.height) * 0.36, 0.36, 1]}><spriteMaterial map={sign} transparent depthWrite={false} /></sprite>
    <sprite position={[0, 2.0, 0]} scale={[(subImg.width / subImg.height) * 0.24, 0.24, 1]}><spriteMaterial map={sub} transparent depthWrite={false} /></sprite>
    {count > 0 && <Badge n={count} />}
  </group>;
}

/** Dew 2026-12-20: one box each side of the HQ, not in front of the door. HQ-local coords. */
export const MAILBOX_SPOT: Record<Box, [number, number, number]> = { letter: [-6.2, 0, 1.9], report: [6.2, 0, 1.9] };
/** Placed inside the ManagerHQ group (local coords). */
export function Mailboxes({ night, counts, onOpen }: { night: boolean; counts: Record<Box, number>; onOpen: (b: Box) => void }) {
  return <>
    {/* left of the HQ: anonymous comments · right of the HQ: named suggestions (Dew 2026-12-20) */}
    <group position={MAILBOX_SPOT.letter} rotation={[0, 0.3, 0]}><Mailbox box="letter" position={[0, 0, 0]} count={counts.letter} night={night} onClick={() => onOpen('letter')} /></group>
    <group position={MAILBOX_SPOT.report} rotation={[0, 0.3, 0]}><Mailbox box="report" position={[0, 0, 0]} count={counts.report} night={night} onClick={() => onOpen('report')} /></group>
  </>;
}
