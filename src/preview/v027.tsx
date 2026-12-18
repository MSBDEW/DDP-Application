/** v0.27 proposal preview: ?sec=costumes | decor | pets | stages — one canvas per page, used for screenshots. */
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { COSMETICS, DECORATIONS, BIG_DECOS, DEPARTMENTS, PETS } from '../game/catalog';
import type { Avatar } from '../game/economy';
import { TEAM_PERKS } from '../game/economy';
import { AvatarMesh } from '../three/AvatarMesh';
import { Decoration } from '../three/Decorations';
import { PetMesh } from '../three/Pets';
import { House } from '../three/House';
import { TeamStageV27, DiamondCrown } from '../three/TeamStageV27';
import { decoPos, layoutZone, standSpot, zoneHalf, zoneSize } from '../game/zoneGrid';

const sec = new URLSearchParams(location.search).get('sec') ?? 'costumes';
const BASE: Avatar = { body: 'm', hair: 1, skin: '#e8b996', hairColor: 0, eyes: 0, mouth: 0, facial: 0 };
const color = DEPARTMENTS[0].color;
const L = ({ p, t, sub }: { p: [number, number, number]; t: string; sub?: string }) => <Html position={p} center style={{ pointerEvents: 'none' }}>
  <div style={{ font: '600 13px Sarabun, sans-serif', color: '#fff', background: 'rgba(11,18,48,.78)', padding: '2px 6px', borderRadius: 6, whiteSpace: 'nowrap', textAlign: 'center' }}>{t}{sub && <div style={{ fontWeight: 400, fontSize: 11, color: '#fde68a' }}>{sub}</div>}</div></Html>;
const Lights = () => <><ambientLight intensity={0.8} /><hemisphereLight args={['#dbeafe', '#334155', 0.6]} /><directionalLight position={[4, 8, 6]} intensity={1.6} color="#fff1dd" /></>;

function Costumes() {
  const items = COSMETICS.filter(c => c.added === '0.27'); const cols = 8;
  return <>{items.map((c, i) => { const x = (i % cols - (cols - 1) / 2) * 1.7, y = -Math.floor(i / cols) * 2.3;
    const av: Avatar = { ...BASE, body: i % 2 ? 'f' : 'm', hairColor: i % 5, [c.slot]: c.id };
    return <group key={c.id} position={[x, y, 0]}><AvatarMesh avatar={av} color={color} position={[0, 0, 0]} scale={1.2} bob={false} rotationY={c.slot === 'back' ? Math.PI * 0.8 : 0.25} /><L p={[0, -0.25, 0.4]} t={c.nameTh} sub={`Lv${c.minLevel} · 🪙${c.price}`} /></group>; })}</>;
}
function Decor() {
  const items = DECORATIONS.filter(d => d.added === '0.27'); const cols = 6;
  return <>{items.map((d, i) => { const x = (i % cols - (cols - 1) / 2) * 3.4, y = -Math.floor(i / cols) * 3.9; const big = BIG_DECOS.has(d.id);
    return <group key={d.id} position={[x, y, 0]}><mesh position={[0, -0.05, 0]}><boxGeometry args={[big ? 2.2 : 1.2, 0.1, big ? 2.2 : 1.2]} /><meshStandardMaterial color="#1b2a4a" /></mesh><Decoration id={d.id} color={color} position={[0, 0, 0]} /><L p={[0, -0.3, big ? 1.4 : 0.9]} t={d.nameTh} sub={`ทีม Lv${d.minLevel} · 🧱${d.cost}`} /></group>; })}</>;
}
function Pets() {
  const cols = 6;
  return <>{PETS.map((p, i) => { const x = (i % cols - (cols - 1) / 2) * 1.4, y = -Math.floor(i / cols) * 1.5;
    return <group key={p.id} position={[x, y, 0]}><mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.45, 24]} /><meshStandardMaterial color="#1b2a4a" /></mesh><PetMesh id={p.id} position={[0, 0, 0]} scale={2} /><L p={[0, -0.15, 0.55]} t={`${p.nameTh}${p.added ? ' (ใหม่)' : ''}`} sub={`Lv${p.minLevel} · 🪙${p.price}`} /></group>; })}</>;
}
function Stages() {
  const st = [11, 12, 13, 14, 15, 16];
  return <>{st.map((s, i) => { const S = zoneSize(s), half = zoneHalf(s); const x = (i % 3 - 1) * 19, z = Math.floor(i / 3) * 21; const roofTop = 0.1 + 4 * 1.25 + 1.2 + 1.4;
    return <group key={s} position={[x, 0, z]}>
      <mesh position={[0, -0.05, 0]}><boxGeometry args={[S, 0.3, S]} /><meshStandardMaterial color="#1b2a4a" emissive={color} emissiveIntensity={0.05} /></mesh>
      <gridHelper args={[S, S, color, '#334a73']} position={[0, 0.105, 0]} />
      <House dept="solution" level={10} color={color} name="Solution" night />
      <TeamStageV27 st={s} half={half} color={color} night roofTop={roofTop} />
      {s >= 16 && <DiamondCrown color={color} y={roofTop + 3.3} />}
      <L p={[0, -0.5, half + 2.6]} t={`ขั้น ${s} · ${TEAM_PERKS[s - 1].titleTh}`} sub={TEAM_PERKS[s - 1].perkTh} />
    </group>; })}</>;
}
function Zone80() {
  const st = 16, S = zoneSize(st), half = zoneHalf(st); const roofTop = 0.1 + 4 * 1.25 + 1.2 + 1.4;
  const ids = ['asrs', 'futsal', 'lighthouse', 'pool', 'mascot', 'goldfountain', 'legendstatue', 'thaisala', 't_chamchuri', 'evtruck', 'cargoplane', 'auroratower', 'parcellocker', 'vintagelamp', 'tuktuk', 'icecart', 'dronehub', 'basketball', 'gong', 'hologlobe', 'diamondtree', 'deliverybot'];
  const lay = layoutZone(ids.map((d, i) => ({ id: 'x' + i, decoId: d })), st);
  const team: Avatar[] = [
    { ...BASE, suit: 'chakkraphat', hat: 'diamondcrown', back: 'phoenix' }, { ...BASE, body: 'f', hairColor: 4, suit: 'captainsuit', hat: 'captain', face: 'aviator' },
    { ...BASE, hairColor: 2, suit: 'techsuit', hat: 'whitehelmet', hand: 'labelprinter' }, { ...BASE, body: 'f', hairColor: 3, suit: 'tuxedo', hand: 'goldtrophy', face: 'diamondglasses' },
    { ...BASE, hairColor: 1, suit: 'f1suit', back: 'cyberwings' }, { ...BASE, body: 'f', hairColor: 6, suit: 'thaishirt', hat: 'ngob', hand: 'parcel' },
    { ...BASE, hairColor: 5, suit: 'freezersuit', face: 'arglasses', back: 'hikingpack' }, { ...BASE, body: 'f', hairColor: 0, suit: 'thaishirt', hat: 'laurel', back: 'velvetcape' },
  ];
  const pets = ['dragon', 'elephant', 'peacock', 'redpanda', 'minifork', 'penguin', 'fox', 'owl'];
  return <group>
    <mesh position={[0, -0.05, 0]}><boxGeometry args={[S, 0.3, S]} /><meshStandardMaterial color="#1b2a4a" emissive={color} emissiveIntensity={0.05} /></mesh>
    <gridHelper args={[S, S, color, '#334a73']} position={[0, 0.105, 0]} />
    <House dept="solution" level={10} color={color} name="Solution" night={false} />
    <TeamStageV27 st={st} half={half} color={color} night={false} roofTop={roofTop} />
    <DiamondCrown color={color} y={roofTop + 3.3} />
    {lay.placed.map(x => { const [px, pz] = decoPos(x.decoId, x.gx, x.gz); return <group key={x.id} position={[px, 0.1, pz]}><Decoration id={x.decoId} color={color} position={[0, 0, 0]} /></group>; })}
    {team.map((av, i) => { const [x, z] = standSpot(i); return <group key={i}><AvatarMesh avatar={av} color={color} position={[x, 0.1, z]} bob={false} /><PetMesh id={pets[i]} position={[x + 0.42, 0.1, z + 0.18]} scale={1.1} /></group>; })}
  </group>;
}
const cam: Record<string, { position: [number, number, number]; fov: number; target: [number, number, number] }> = {
  costumes: { position: [0, 1.5, 30], fov: 21, target: [0, -2.3, 0] },
  decor: { position: [0, 4, 50], fov: 22, target: [0, -7, 0] },
  pets: { position: [0, 1.2, 15], fov: 19, target: [0, -1.2, 0] },
  stages: { position: [0, 38, 52], fov: 40, target: [0, 0, 10] },
  zone80: { position: [-17, 13, 15], fov: 40, target: [0, 1.5, -1] },
};
const c = cam[sec] ?? cam.costumes;
createRoot(document.getElementById('root')!).render(<div style={{ width: '100vw', height: '100vh' }}>
  <Canvas camera={{ position: c.position, fov: c.fov }} onCreated={({ camera }) => camera.lookAt(...c.target)} gl={{ preserveDrawingBuffer: true }}>
    <color attach="background" args={[sec === 'stages' ? '#0b1430' : '#0f1d3a']} /><Lights />
    {sec === 'costumes' ? <Costumes /> : sec === 'decor' ? <Decor /> : sec === 'pets' ? <Pets /> : sec === 'zone80' ? <Zone80 /> : <Stages />}
  </Canvas></div>);
