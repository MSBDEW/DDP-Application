import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Avatar } from '../game/economy';
import { AvatarMesh } from '../three/AvatarMesh';

/** Always-rotating preview; drag to spin it yourself. */
export function AvatarPreview({ avatar, color, mini = false }: { avatar: Avatar; color: string; mini?: boolean }) {
  return (
    <Canvas camera={{ position: mini ? [0, 1.1, 2.4] : [0, 1.2, 3.4], fov: mini ? 30 : 35 }} dpr={mini ? 1 : [1, 1.5]}>
      <ambientLight intensity={0.7} />
      <directionalLight position={[2, 4, 3]} intensity={1.4} color="#ffe2c4" />
      <pointLight position={[-3, 2, -2]} intensity={8} color="#8b5cf6" />
      <AvatarMesh avatar={avatar} color={color} position={[0, mini ? 0.15 : 0, 0]} scale={mini ? 1.05 : 1.3} bob={!mini} />
      <OrbitControls enableZoom={false} enablePan={false} enableRotate={!mini} autoRotate autoRotateSpeed={mini ? 3 : 2} target={[0, mini ? 1.0 : 0.9, 0]} minPolarAngle={1.1} maxPolarAngle={1.6} />
    </Canvas>
  );
}
