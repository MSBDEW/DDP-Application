import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Instance, Instances } from '@react-three/drei';
import { BoxGeometry, BufferAttribute, BufferGeometry, EdgesGeometry, Group, LineSegments, Points } from 'three';
import type { SkyState } from '../game/sky';
import { makeTexture } from './labels';

const rng = (seed: number) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
const DOT = makeTexture(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });

export function palette(sky: SkyState) {
  if (!sky.isDay) return { bg: '#070b22', fog: '#070b22', hemiTop: '#8b5cf6', hemiBottom: '#0b1230', hemi: 0.7, sun: 0.35, sunColor: '#a5b4fc', amb: 0.25, ground: '#0b1230', cloud: '#334155' };
  if (sky.season === 'rainy') return { bg: '#64748b', fog: '#64748b', hemiTop: '#cbd5e1', hemiBottom: '#334155', hemi: 0.9, sun: 0.6, sunColor: '#e2e8f0', amb: 0.45, ground: '#2b3a55', cloud: '#94a3b8' };
  if (sky.season === 'hot') return { bg: '#7cc4f5', fog: '#a7d8f7', hemiTop: '#fff7ed', hemiBottom: '#3b4a6b', hemi: 1.0, sun: 1.6, sunColor: '#ffd7a0', amb: 0.45, ground: '#33466e', cloud: '#ffffff' };
  return { bg: '#9cc7ec', fog: '#c7dcf0', hemiTop: '#f8fafc', hemiBottom: '#3b4a6b', hemi: 1.0, sun: 1.1, sunColor: '#fff', amb: 0.5, ground: '#3a4d74', cloud: '#ffffff' };
}

/** Far skyline and mountains placed behind the city only, so they never block the zones. */
function Backdrop({ sky }: { sky: SkyState }) {
  const data = useMemo(() => {
    const r = rng(11); const bld: { x: number; z: number; w: number; d: number; h: number }[] = [];
    for (let i = 0; i < 55; i++) { const x = -70 + r() * 140; const z = -46 - r() * 22; bld.push({ x, z, w: 2.5 + r() * 4, d: 2.5 + r() * 4, h: 5 + r() * 20 }); }
    const mts: { x: number; z: number; r: number; h: number }[] = [];
    for (let i = 0; i < 12; i++) mts.push({ x: -110 + i * 20 + r() * 8, z: -95 - r() * 20, r: 16 + r() * 14, h: 22 + r() * 26 });
    return { bld, mts };
  }, []);
  const box = useMemo(() => new BoxGeometry(1, 1, 1), []); const edges = useMemo(() => new EdgesGeometry(box), [box]);
  const lineColor = sky.isDay ? '#e0f2fe' : '#22d3ee';
  return (
    <group>
      {data.mts.map((m, i) => (
        <group key={i} position={[m.x, 0, m.z]}>
          <mesh position={[0, m.h / 2, 0]}><coneGeometry args={[m.r, m.h, 6]} /><meshStandardMaterial color={sky.isDay ? '#4b6a8f' : '#141c3d'} flatShading /></mesh>
          {sky.season === 'cold' && <mesh position={[0, m.h * 0.82, 0]}><coneGeometry args={[m.r * 0.36, m.h * 0.36, 6]} /><meshStandardMaterial color="#f8fafc" flatShading /></mesh>}
        </group>))}
      {data.bld.map((b, i) => (
        <group key={i} position={[b.x, b.h / 2, b.z]} scale={[b.w, b.h, b.d]}>
          <mesh geometry={box}><meshStandardMaterial color={sky.isDay ? '#5b7aa6' : '#0e1a44'} transparent opacity={sky.isDay ? 0.75 : 0.6} /></mesh>
          <lineSegments geometry={edges}><lineBasicMaterial color={i % 3 ? lineColor : '#a78bfa'} transparent opacity={0.6} /></lineSegments>
        </group>))}
      {[[-34, -40], [30, -42]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 8, 0]}><boxGeometry args={[0.6, 16, 0.6]} /><meshStandardMaterial color="#facc15" wireframe /></mesh>
          <mesh position={[3.5, 16, 0]}><boxGeometry args={[9, 0.5, 0.5]} /><meshStandardMaterial color="#facc15" wireframe /></mesh>
        </group>))}
    </group>
  );
}

/** Trees only along the back and the far sides, away from the four zones. */
function Trees({ sky }: { sky: SkyState }) {
  const pts = useMemo(() => {
    const r = rng(5); const out: [number, number][] = [];
    for (let i = 0; i < 70; i++) out.push([-40 + r() * 80, -22 - r() * 18]);
    for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1; out.push([side * (24 + r() * 14), -18 + r() * 36]); }
    // keep the Manager HQ deck (x -30, z 3, radius ~5) clear
    return out.filter(([x, z]) => Math.hypot(x + 30, z - 3) > 6.2);
  }, []);
  const leaf = sky.season === 'cold' ? '#e2f0e8' : sky.season === 'hot' ? '#65a30d' : '#15803d';
  return (
    <group>
      <Instances limit={150}><coneGeometry args={[0.8, 2, 7]} /><meshStandardMaterial color={leaf} />
        {pts.map((p, i) => <Instance key={i} position={[p[0], 1.5, p[1]]} scale={0.8 + (i % 4) * 0.2} />)}</Instances>
      <Instances limit={150}><cylinderGeometry args={[0.13, 0.16, 0.9, 6]} /><meshStandardMaterial color="#713f12" />
        {pts.map((p, i) => <Instance key={i} position={[p[0], 0.3, p[1]]} />)}</Instances>
    </group>
  );
}

function Clouds({ sky, color }: { sky: SkyState; color: string }) {
  const g = useRef<Group>(null);
  const clouds = useMemo(() => {
    const r = rng(3); const n = sky.season === 'rainy' ? 16 : 10;
    return Array.from({ length: n }, () => ({ x: -70 + r() * 140, y: 24 + r() * 10, z: -50 + r() * 60, s: 2 + r() * 2.5, puffs: Array.from({ length: 5 }, () => [r() * 3 - 1.5, r() * 0.8, r() * 1.6 - 0.8, 0.9 + r() * 0.8]) }));
  }, [sky.season]);
  useFrame((_, dt) => { if (!g.current) return; for (const c of g.current.children) { c.position.x += dt * (sky.season === 'rainy' ? 1.6 : 0.9); if (c.position.x > 80) c.position.x = -80; } });
  return (
    <group ref={g}>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          {c.puffs.map((p, j) => <mesh key={j} position={[p[0], p[1], p[2]]}><sphereGeometry args={[p[3], 10, 8]} /><meshStandardMaterial color={color} transparent opacity={sky.isDay ? 0.95 : 0.55} flatShading /></mesh>)}
        </group>))}
    </group>
  );
}

function Stars() {
  const geo = useMemo(() => { const r = rng(17); const n = 500; const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const th = r() * Math.PI * 2, ph = r() * 1.2; a.set([Math.cos(th) * Math.sin(ph) * 180, 30 + Math.cos(ph) * 120, Math.sin(th) * Math.sin(ph) * 180 - 40], i * 3); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(a, 3)); return g; }, []);
  return <points geometry={geo}><pointsMaterial color="#e0e7ff" size={0.9} map={DOT} transparent depthWrite={false} /></points>;
}

/** Snow (cold) or rain (rainy) falling around the camera's area. */
function Precip({ kind }: { kind: 'snow' | 'rain' }) {
  const N = kind === 'snow' ? 1200 : 1500; const ref = useRef<Points | LineSegments>(null);
  const { geo, speed } = useMemo(() => {
    const r = rng(23); const g = new BufferGeometry();
    const per = kind === 'rain' ? 2 : 1; const a = new Float32Array(N * 3 * per); const sp = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = -45 + r() * 90, y = r() * 40, z = -35 + r() * 75; sp[i] = kind === 'snow' ? 1 + r() * 1.5 : 22 + r() * 10;
      a.set([x, y, z], i * 3 * per); if (kind === 'rain') a.set([x - 0.1, y - 0.9, z], i * 6 + 3); }
    g.setAttribute('position', new BufferAttribute(a, 3)); return { geo: g, speed: sp };
  }, [kind]);
  useFrame(({ clock }, dt) => {
    const p = geo.attributes.position as BufferAttribute; const per = kind === 'rain' ? 2 : 1; const t = clock.elapsedTime;
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < per; k++) { const idx = i * per + k; let y = p.getY(idx) - speed[i] * Math.min(dt, 0.1); let x = p.getX(idx);
        if (kind === 'snow') x += Math.sin(t + i) * 0.01;
        if (y < 0) y += 40; p.setXY(idx, x, y); }
    }
    p.needsUpdate = true;
  });
  if (kind === 'rain') return <lineSegments ref={ref as any} geometry={geo}><lineBasicMaterial color="#cbd5e1" transparent opacity={0.45} /></lineSegments>;
  return <points ref={ref as any} geometry={geo}><pointsMaterial color="#fff" size={0.35} map={DOT} transparent depthWrite={false} /></points>;
}

function Lightning() {
  const l = useRef<any>(null);
  useFrame(({ clock }) => { if (!l.current) return; const t = clock.elapsedTime % 9; l.current.intensity = t < 0.08 || (t > 0.18 && t < 0.24) ? 6 : 0; });
  return <directionalLight ref={l} position={[-20, 40, -30]} color="#e0e7ff" intensity={0} />;
}

export function World({ sky }: { sky: SkyState }) {
  const p = palette(sky);
  const sunPos: [number, number, number] = sky.isDay ? [40 - ((sky.hour - 6) / 12) * 80, 55, -70] : [-30, 48, -80];
  return (
    <>
      <color attach="background" args={[p.bg]} />
      <fog attach="fog" args={[p.fog, 70, 200]} />
      <hemisphereLight args={[p.hemiTop, p.hemiBottom, p.hemi]} />
      <directionalLight position={[sunPos[0] * 0.3, 30, 20]} intensity={p.sun} color={p.sunColor} />
      <ambientLight intensity={p.amb} />
      {sky.isDay && sky.season !== 'rainy' && <mesh position={sunPos}><sphereGeometry args={[5, 24, 16]} /><meshBasicMaterial color={sky.season === 'hot' ? '#fdba74' : '#fef3c7'} fog={false} /></mesh>}
      {!sky.isDay && <mesh position={sunPos}><sphereGeometry args={[3.5, 24, 16]} /><meshBasicMaterial color="#e2e8f0" fog={false} /></mesh>}
      {!sky.isDay && sky.season !== 'rainy' && <Stars />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.21, -60]}><planeGeometry args={[400, 260]} /><meshStandardMaterial color={sky.season === 'cold' && sky.isDay ? '#5b6f94' : p.ground} /></mesh>
      <Backdrop sky={sky} />
      <Trees sky={sky} />
      <Clouds sky={sky} color={p.cloud} />
      {sky.season === 'cold' && <Precip kind="snow" />}
      {sky.season === 'rainy' && <><Precip kind="rain" />{!sky.isDay && <Lightning />}</>}
    </>
  );
}
