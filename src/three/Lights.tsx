import { AdditiveBlending, DoubleSide } from 'three';

/** Street lamp: always visible; lights up (bulb + warm pool on the ground) at night. */
export function StreetLamp({ position, night, h = 2.4 }: { position: [number, number, number]; night: boolean; h?: number }) {
  return <group position={position}>
    <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.16, 0.2, 0.16, 10]} /><meshStandardMaterial color="#1f2937" /></mesh>
    <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[0.05, 0.07, h, 8]} /><meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} /></mesh>
    <mesh position={[0, h + 0.05, 0]}><coneGeometry args={[0.26, 0.22, 10, 1, true]} /><meshStandardMaterial color="#1f2937" side={DoubleSide} /></mesh>
    <mesh position={[0, h - 0.06, 0]}><sphereGeometry args={[0.13, 12, 8]} /><meshStandardMaterial color="#fff7ed" emissive="#fbbf24" emissiveIntensity={night ? 4 : 0.2} toneMapped={!night} /></mesh>
    {night && <mesh position={[0, h - 0.06, 0]}><sphereGeometry args={[0.38, 12, 8]} /><meshBasicMaterial color="#fbbf24" transparent opacity={0.18} blending={AdditiveBlending} depthWrite={false} /></mesh>}
    {night && <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.5, 24]} /><meshBasicMaterial color="#fbbf24" transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} /></mesh>}
  </group>;
}

/** Four corner lamps for a zone + a warm ground glow at night (no real light, v0.29.2). */
export function ZoneLamps({ half, night }: { half: number; night: boolean }) {
  return <group>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => <StreetLamp key={`${sx}${sz}`} night={night} position={[sx * half, 0.1, sz * half]} />)}
    {/* v0.29.2 perf: warm glow painted on the ground instead of a real light (every real light costs every pixel on screen) */}
    {night && <mesh position={[0, 0.115, half * 0.4]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[half * 0.9, 32]} /><meshBasicMaterial color="#fcd34d" transparent opacity={0.1} blending={AdditiveBlending} depthWrite={false} /></mesh>}
  </group>;
}

/** Stadium spotlight tower aimed at the stage; beams and lights only at night. */
function SpotTower({ x, z, aim, night, color }: { x: number; z: number; aim: [number, number, number]; night: boolean; color: string }) {
  const h = 6.5; const dx = aim[0] - x, dy = aim[1] - h, dz = aim[2] - z; const len = Math.hypot(dx, dy, dz);
  // beam cone oriented from the lamp head toward the aim point
  const yaw = Math.atan2(dx, dz); const tilt = Math.atan2(-Math.hypot(dx, dz), -dy);
  return <group>
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.18, h, 0.18]} /><meshStandardMaterial color="#475569" metalness={0.6} /></mesh>
      <mesh position={[0, h, 0]}><boxGeometry args={[0.9, 0.5, 0.3]} /><meshStandardMaterial color="#1f2937" /></mesh>
      {[-0.25, 0.25].map(o => <mesh key={o} position={[o, h, 0.16]}><circleGeometry args={[0.17, 16]} /><meshStandardMaterial color="#fff" emissive={color} emissiveIntensity={night ? 5 : 0.3} toneMapped={!night} /></mesh>)}
    </group>
    {night && <>
      <group position={[x, h, z]} rotation={[0, yaw, 0]}><group rotation={[tilt, 0, 0]}>
        <mesh position={[0, -len / 2, 0]}><coneGeometry args={[1.6, len, 24, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.09} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} /></mesh>
      </group></group>
      <spotLight position={[x, h, z]} angle={0.35} penumbra={0.6} intensity={160} distance={30} color={color} target-position={aim} />
    </>}
  </group>;
}

export function PlazaLights({ plaza, night }: { plaza: [number, number, number]; night: boolean }) {
  const z = plaza[2];
  return <group>
    <SpotTower x={-7.9} z={z + 0.6} aim={[-1.5, 0.8, z - 5]} night={night} color="#e0e7ff" />
    <SpotTower x={7.9} z={z + 0.6} aim={[1.5, 0.8, z - 5]} night={night} color="#fde68a" />
    {[[-7.6, z - 5.5], [7.6, z - 5.5], [-4.5, z + 6.4], [4.5, z + 6.4]].map(([x, zz]) => <StreetLamp key={`${x}${zz}`} position={[x, 0, zz]} night={night} />)}
  </group>;
}
