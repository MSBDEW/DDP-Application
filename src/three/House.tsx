import { useMemo } from 'react';
import type { DeptId } from '../game/catalog';
import { houseRect } from '../game/zoneGrid';
import { textTexture } from './labels';

const WALL: Record<DeptId, string> = { solution: '#e0f2fe', admin: '#ede9fe', asset: '#fef3c7', inventory: '#dcfce7' };
const ICON: Record<DeptId, string> = { solution: '💡', admin: '🖥️', asset: '🟫', inventory: '📦' };
export const floorsOf = (level: number) => 1 + Math.floor((Math.min(10, level) - 1) / 3); // 1,1,1,2,2,2,3,3,3,4
const FH = 1.25;

function Win({ x, y, z, ry = 0, night, w = 0.5, h = 0.55 }: { x: number; y: number; z: number; ry?: number; night: boolean; w?: number; h?: number }) {
  return <group position={[x, y, z]} rotation={[0, ry, 0]}>
    <mesh><boxGeometry args={[w + 0.12, h + 0.12, 0.05]} /><meshStandardMaterial color="#f8fafc" /></mesh>
    <mesh position={[0, 0, 0.03]}><planeGeometry args={[w, h]} /><meshStandardMaterial color={night ? '#fde68a' : '#7dd3fc'} emissive={night ? '#fbbf24' : '#0ea5e9'} emissiveIntensity={night ? 1.4 : 0.15} metalness={0.3} roughness={0.2} /></mesh>
    <mesh position={[0, 0, 0.04]}><boxGeometry args={[0.03, h, 0.01]} /><meshStandardMaterial color="#f8fafc" /></mesh>
    <mesh position={[0, 0, 0.04]}><boxGeometry args={[w, 0.03, 0.01]} /><meshStandardMaterial color="#f8fafc" /></mesh>
    <mesh position={[0, -h / 2 - 0.08, 0.06]}><boxGeometry args={[w + 0.2, 0.05, 0.12]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
  </group>;
}

/** A gable roof (triangular prism) running along x. */
function Roof({ w, d, h, y, color, gold }: { w: number; d: number; h: number; y: number; color: string; gold?: boolean }) {
  return <group position={[0, y, 0]}>
    <mesh position={[0, h * 0.5 / 1.5, 0]} rotation={[0, 0, Math.PI / 2]} scale={[h / 1.5, w, d / 1.732]}>
      <cylinderGeometry args={[1, 1, 1, 3, 1, false, Math.PI / 2]} /><meshStandardMaterial color={color} roughness={0.6} flatShading />
    </mesh>
    {gold && <mesh position={[0, h, 0]}><boxGeometry args={[w + 0.05, 0.08, 0.08]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} emissive="#b45309" emissiveIntensity={0.4} /></mesh>}
  </group>;
}

/** Team house: real walls, door, framed windows. Grows wider and taller with the team level.
 * Lv2 chimney · Lv3 balcony · Lv4 extra floor · Lv5 awning + garden · Lv6 rooftop sign · Lv7 second wing · Lv8 solar roof · Lv10 gold trim. */
export function House({ dept, level, color, name, night }: { dept: DeptId; level: number; color: string; name: string; night: boolean }) {
  const r = houseRect(level); const floors = floorsOf(level); const wing = level >= 7;
  const mainW = wing ? r.w * 0.64 : r.w; const mainX = wing ? r.x1 + mainW / 2 : 0; const H = floors * FH;
  const wingW = r.w - mainW - 0.05, wingX = r.x2 - wingW / 2, wingH = Math.max(1, floors - 1) * FH;
  const sign = useMemo(() => textTexture(`${ICON[dept]} ${name}`, '#fff', color + 'ee', 48), [dept, name, color]);
  const img = sign.image as HTMLCanvasElement; const signH = 0.42; const signW = Math.min(mainW, (img.width / img.height) * signH);
  const front = r.d / 2 + 0.005; const gold = level >= 10;
  const winsPerFloor = Math.max(2, Math.floor(mainW / 0.85));
  return (
    <group position={[0, 0, r.z0]}>
      {/* foundation */}
      <mesh position={[0, 0.06, 0]}><boxGeometry args={[r.w + 0.2, 0.12, r.d + 0.2]} /><meshStandardMaterial color="#64748b" /></mesh>
      {/* main body */}
      <group position={[mainX, 0, 0]}>
        <mesh position={[0, H / 2 + 0.1, 0]}><boxGeometry args={[mainW, H, r.d]} /><meshStandardMaterial color={WALL[dept]} roughness={0.85} /></mesh>
        {Array.from({ length: floors - 1 }, (_, f) => <mesh key={f} position={[0, 0.1 + (f + 1) * FH, 0]}><boxGeometry args={[mainW + 0.06, 0.07, r.d + 0.06]} /><meshStandardMaterial color={gold ? '#fbbf24' : color} /></mesh>)}
        {/* door + steps + lamp */}
        <mesh position={[0, 0.55, front]}><boxGeometry args={[0.55, 0.9, 0.04]} /><meshStandardMaterial color="#7c2d12" roughness={0.5} /></mesh>
        <mesh position={[0, 0.55, front + 0.02]}><boxGeometry args={[0.65, 1, 0.02]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        <mesh position={[0.17, 0.55, front + 0.05]}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color="#fbbf24" metalness={0.9} /></mesh>
        <mesh position={[0, 0.07, front + 0.2]}><boxGeometry args={[0.9, 0.14, 0.35]} /><meshStandardMaterial color="#94a3b8" /></mesh>
        <mesh position={[0.45, 1.05, front + 0.06]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={night ? 3 : 0.3} /></mesh>
        {/* windows: ground floor beside the door, upper floors in a row; sides too */}
        {Array.from({ length: floors }, (_, f) => Array.from({ length: winsPerFloor }, (_, i) => {
          const x = -mainW / 2 + (mainW / winsPerFloor) * (i + 0.5); if (f === 0 && Math.abs(x) < 0.55) return null;
          return <Win key={`${f}-${i}`} x={x} y={0.1 + f * FH + FH * 0.55} z={front} night={night} w={0.42} h={0.5} />;
        }))}
        {Array.from({ length: floors }, (_, f) => [-1, 1].map(sd => <Win key={`s${f}${sd}`} x={sd * (mainW / 2 + 0.005)} y={0.1 + f * FH + FH * 0.55} z={0} ry={sd * Math.PI / 2} night={night} w={0.5} h={0.5} />))}
        <Roof w={mainW + 0.3} d={r.d + 0.35} h={0.9 + floors * 0.12} y={H + 0.1} color={color} gold={gold} />
        {level >= 2 && <mesh position={[mainW * 0.3, H + 0.75, -r.d * 0.2]}><boxGeometry args={[0.28, 0.9, 0.28]} /><meshStandardMaterial color="#9a3412" /></mesh>}
        {level >= 3 && floors >= 2 ? <group position={[0, 0.1 + FH, front + 0.28]}>
          <mesh><boxGeometry args={[Math.min(1.6, mainW * 0.6), 0.08, 0.55]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0, 0.25, 0.26]}><boxGeometry args={[Math.min(1.6, mainW * 0.6), 0.04, 0.03]} /><meshStandardMaterial color={gold ? '#fbbf24' : '#334155'} metalness={0.6} /></mesh>
          {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[(-0.5 + i / 6) * Math.min(1.6, mainW * 0.6), 0.13, 0.26]}><boxGeometry args={[0.025, 0.25, 0.025]} /><meshStandardMaterial color="#334155" /></mesh>)}
        </group> : level >= 3 && <mesh position={[0, 1.15, front + 0.25]} rotation={[0.35, 0, 0]}><boxGeometry args={[0.95, 0.05, 0.5]} /><meshStandardMaterial color={color} /></mesh>}
        {level >= 5 && <mesh position={[0, 0.1 + FH - 0.05, front + 0.35]} rotation={[0.3, 0, 0]}><boxGeometry args={[mainW * 0.95, 0.04, 0.7]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.15} /></mesh>}
        {/* sign over the door (Lv1–5), rooftop sign from Lv6 */}
        {level < 6
          ? <mesh position={[0, 1.18, front + 0.03]}><planeGeometry args={[signW * 0.8, signH * 0.8]} /><meshBasicMaterial map={sign} transparent toneMapped={false} /></mesh>
          : <group position={[0, H + 1.25 + floors * 0.12, 0]}>
              {[-0.6, 0.6].map(x => <mesh key={x} position={[x, -0.45, 0]}><boxGeometry args={[0.05, 0.6, 0.05]} /><meshStandardMaterial color="#334155" /></mesh>)}
              <mesh><planeGeometry args={[signW * 1.6, signH * 1.6]} /><meshBasicMaterial map={sign} transparent toneMapped={false} side={2} /></mesh>
            </group>}
        {level >= 8 && [-1, 1].map(sd => <mesh key={sd} position={[sd * mainW * 0.22, H + 0.5, r.d * 0.2]} rotation={[-0.75, 0, 0]}><boxGeometry args={[mainW * 0.35, 0.04, r.d * 0.45]} /><meshStandardMaterial color="#1e3a8a" metalness={0.6} roughness={0.2} /></mesh>)}
      </group>
      {/* second wing from Lv7 */}
      {wing && <group position={[wingX, 0, 0.1]}>
        <mesh position={[0, wingH / 2 + 0.1, 0]}><boxGeometry args={[wingW, wingH, r.d - 0.2]} /><meshStandardMaterial color={WALL[dept]} roughness={0.85} /></mesh>
        {Array.from({ length: Math.round(wingH / FH) }, (_, f) => <Win key={f} x={0} y={0.1 + f * FH + FH * 0.55} z={(r.d - 0.2) / 2 + 0.005} night={night} w={Math.min(0.6, wingW * 0.6)} />)}
        <mesh position={[0, wingH + 0.16, 0]}><boxGeometry args={[wingW + 0.15, 0.12, r.d - 0.05]} /><meshStandardMaterial color={gold ? '#fbbf24' : color} /></mesh>
      </group>}
    </group>
  );
}
