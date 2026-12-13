import { createRoot } from 'react-dom/client';
import { Suspense, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { COSMETICS, CosmeticSlot, DECORATIONS, BIG_DECOS, DEPARTMENTS } from '../game/catalog';
import { CityTrees, useTreeSpots } from '../three/Trees';
import { ChatBubble } from '../three/ChatBubble';
import { CHAT_MAX, CHAT_QUICK, CHAT_BUBBLE_MS, ROUND_W, ROUND_PRIZE } from '../game/economy';
import { CHAT_EMOJI } from '../ui/ChatPanel';
import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Season } from '../game/sky';
import type { Avatar } from '../game/economy';
import { AvatarMesh } from '../three/AvatarMesh';
import { Decoration } from '../three/Decorations';
import { House } from '../three/House';
import { decoPos, layoutZone, standSpot, zoneHalf, zoneSize } from '../game/zoneGrid';
import './preview.css';

const SLOT: Record<CosmeticSlot, string> = { hat: 'หมวก', face: 'หน้า', back: 'หลัง', suit: 'ชุด', hand: 'ของถือ' };
const BASE: Avatar = { body: 'm', hair: 1, skin: '#e8b996', hairColor: 0, eyes: 0, mouth: 0, facial: 0 };
const SKINS = ['#f5d0b5', '#e8b996', '#d39b72', '#b97a52', '#8d5a3b'];
/** Team level 1–50 drives the house/zone growth stage 1–10 (every 5 levels). */
const stageOf = (lv: number) => Math.min(10, Math.max(1, Math.ceil(lv / 5)));
const fmt = (n: number) => n.toLocaleString('th-TH');
const isNew = (x: { added?: string }) => x.added === '0.20';

function Lights() {
  return <><ambientLight intensity={0.75} /><hemisphereLight args={['#dbeafe', '#334155', 0.6]} /><directionalLight position={[4, 8, 5]} intensity={1.5} color="#fff1dd" /><pointLight position={[-4, 3, -3]} intensity={10} color="#8b5cf6" /></>;
}

/* ───────────── Wardrobe ───────────── */
const PRESETS: [string, Partial<Avatar>][] = [
  ['พนักงานคลัง', { suit: 'vest', hat: 'helmet', hand: 'scanner', face: undefined, back: undefined }],
  ['ห้องเย็น', { suit: 'coldjacket', hat: 'beanie', hand: 'tablet', face: undefined, back: undefined }],
  ['ช่างซ่อมบำรุง', { suit: 'overall', hat: 'cap', hand: 'radio', face: 'headset', back: undefined }],
  ['ผู้บริหาร', { suit: 'bizsuit', hat: undefined, hand: 'briefcase', face: 'glasses', back: undefined }],
  ['นักบินโดรน', { suit: 'pilot', hat: undefined, hand: 'tablet', face: 'sunglasses', back: 'jetpack' }],
  ['แชมป์ Lv15', { suit: 'ddpjacket', hat: 'crown', hand: 'minitrophy', face: undefined, back: 'goldcape' }],
];

function Wardrobe() {
  const [av, setAv] = useState<Avatar>({ ...BASE, suit: 'polo', hat: 'cap', hand: 'coffee' });
  const [dept, setDept] = useState(0); const color = DEPARTMENTS[dept].color;
  const [filter, setFilter] = useState<'all' | 'new' | 'old'>('all');
  const [view, setView] = useState<'try' | 'all'>('try');
  const list = COSMETICS.filter(c => filter === 'all' || (filter === 'new') === isNew(c));
  const toggle = (id: string, slot: CosmeticSlot) => setAv(a => ({ ...a, [slot]: a[slot] === id ? undefined : id }));
  const worn = COSMETICS.filter(c => av[c.slot] === c.id);
  const total = COSMETICS.reduce((a, c) => a + c.price, 0);
  return <section>
    <div className="intro"><h2>ของแต่งตัวทั้งหมด 65 ชิ้น: ของเดิม 35 ชิ้น และของใหม่ 30 ชิ้น</h2>
      <p>โมเดลตัวละครชุดเดียวกับเกมจริง ของใหม่ 30 ชิ้นกระจายครบทุกหมวด: หมวก 7 · หน้า 5 · หลัง 5 · ชุด 6 · ของถือ 7 ไล่ตั้งแต่ Lv1 ถึง Lv15 ราคา 0–250 เหรียญ ราคารวมทั้งตู้ {fmt(total)} เหรียญ ป้ายสีส้ม "ใหม่" คือของ v0.20</p></div>
    <div className="seg"><button className={view === 'try' ? 'on' : ''} onClick={() => setView('try')}>ลองใส่ทีละชิ้น</button><button className={view === 'all' ? 'on' : ''} onClick={() => setView('all')}>ดูทุกชิ้นพร้อมกัน</button></div>
    {view === 'all' ? <AllCostumes color={color} /> : <div className="split">
      <div className="stage">
        <Canvas camera={{ position: [0, 1.6, 5.2], fov: 35 }} dpr={[1, 2]}>
          <color attach="background" args={['#0f1d3a']} /><Lights />
          <AvatarMesh avatar={av} color={color} position={[0, -0.05, 0]} scale={1.35} />
          <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.9, 40]} /><meshStandardMaterial color="#1b2a4a" /></mesh>
          <OrbitControls enablePan={false} minDistance={2.2} maxDistance={6} target={[0, 1.0, 0]} autoRotate autoRotateSpeed={1.6} />
        </Canvas>
        <div className="under">
          <div className="chips">{(['m', 'f', 'n'] as const).map((b, i) => <button key={b} className={av.body === b ? 'on' : ''} onClick={() => setAv(a => ({ ...a, body: b }))}>{['ชาย', 'หญิง', 'กลางๆ'][i]}</button>)}
            {SKINS.map(c => <button key={c} className={'sw' + (av.skin === c ? ' on' : '')} style={{ background: c }} aria-label="สีผิว" onClick={() => setAv(a => ({ ...a, skin: c }))} />)}</div>
          <div className="chips">{DEPARTMENTS.map((d, i) => <button key={d.id} className={dept === i ? 'on' : ''} onClick={() => setDept(i)}><i className="dot" style={{ background: d.color }} />{d.nameTh}</button>)}</div>
          <div className="chips">{PRESETS.map(([n, p]) => <button key={n} onClick={() => setAv(a => ({ ...a, ...p }))}>{n}</button>)}<button onClick={() => setAv({ ...BASE, body: av.body, skin: av.skin })}>ถอดทั้งหมด</button></div>
          <p className="small">กำลังใส่: {worn.length ? worn.map(c => c.nameTh).join(', ') : 'ไม่มี'} · ลากเพื่อหมุน เลื่อนเพื่อซูม</p>
        </div>
      </div>
      <div className="list">
        <div className="chips">{([['all', 'ทั้งหมด 65'], ['new', 'ของใหม่ 30'], ['old', 'ของเดิม 35']] as const).map(([k, t]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{t}</button>)}</div>
        <table><thead><tr><th>ชิ้น</th><th>หมวด</th><th className="n">Lv</th><th className="n">ราคา</th></tr></thead><tbody>
          {list.map(c => { const on = av[c.slot] === c.id;
            return <tr key={c.id} className={on ? 'on' : ''} onClick={() => toggle(c.id, c.slot)}>
              <td><span className="emo">{c.emoji}</span>{c.nameTh} {isNew(c) ? <b className="new">ใหม่</b> : null}</td><td>{SLOT[c.slot]}</td>
              <td className="n">{c.minLevel}</td>
              <td className="n">{c.price ? fmt(c.price) : 'ฟรี'}</td></tr>; })}
        </tbody></table>
        <p className="small">กดแถวเพื่อใส่หรือถอด ของที่ซื้อไปแล้วยังเป็นของคนนั้นเหมือนเดิม</p>
      </div>
    </div>}
  </section>;
}

function AllCostumes({ color }: { color: string }) {
  const cols = 11; const gap = 1.7;
  return <div className="stage wide">
    <Canvas camera={{ position: [0, 11, 15], fov: 45 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#0f1d3a']} /><Lights />
      {COSMETICS.map((c, i) => { const x = (i % cols - (cols - 1) / 2) * gap, z = -Math.floor(i / cols) * 2.3 + 6;
        const av: Avatar = { ...BASE, body: i % 3 === 1 ? 'f' : 'm', skin: SKINS[i % SKINS.length], hairColor: i % 6, [c.slot]: c.id };
        return <group key={c.id}><AvatarMesh avatar={av} color={color} position={[x, 0, z]} scale={0.85} bob={false} />
          <Html position={[x, -0.05, z + 0.55]} center distanceFactor={7}><div className={'tag3' + (isNew(c) ? ' nw' : '')}>Lv{c.minLevel} {c.nameTh}</div></Html></group>; })}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[20, 16]} /><meshStandardMaterial color="#1b2a4a" /></mesh>
      <OrbitControls enablePan target={[0, 0.3, 0]} maxPolarAngle={1.45} />
    </Canvas>
    <p className="small pad">ป้ายสีส้มคือของใหม่ v0.20 ป้ายสีขาวคือของเดิม เรียงจาก Lv1 (แถวหน้า) ไป Lv15 (แถวหลัง) ลากเพื่อหมุน เลื่อนเพื่อซูม</p>
  </div>;
}

/* ───────────── Decorations ───────────── */
type Inst = { id: string; decoId: string; paid: number };
function Decor() {
  const [view, setView] = useState<'sim' | 'all'>('sim');
  return <section>
    <div className="intro"><h2>ของแต่งโซนทีมทั้งหมด 78 ชิ้น เรียงตามเลเวลทีม 1–50</h2>
      <p>ของเดิม 35 ชิ้น ต้นไม้ใหม่ 13 แบบ (ดูแท็บต้นไม้) และของใหม่อีก 30 ชิ้นกระจายทุกระดับ: ทั่วไป 9 · หายาก 11 · แลนด์มาร์ก 6 · ตำนาน 4 มีทั้งของในเมือง (ตู้ไปรษณีย์ ถังขยะ ม้านั่งชิงช้า) งานโลจิสติกส์ (รถเข็น รถเครน แขนหุ่นยนต์ เรดาร์) และของใหญ่ 2×2 ช่อง (บ่อปลา ศาลาไทย รถราง เวทีคอนเสิร์ต เรือเหาะ สวนลอยฟ้า) ราคาใช้สูตรเดิม 40 + 20 × เลเวล ทุกคนในทีมซื้อได้และขายคืนเต็มราคา</p></div>
    <div className="seg"><button className={view === 'sim' ? 'on' : ''} onClick={() => setView('sim')}>ลองแต่งโซนทีม</button><button className={view === 'all' ? 'on' : ''} onClick={() => setView('all')}>ดูทุกชิ้นพร้อมกัน</button></div>
    {view === 'sim' ? <ZoneSim /> : <AllDecor />}
  </section>;
}

function ZoneSim() {
  const [lv, setLv] = useState(15); const [dept, setDept] = useState(2); const d = DEPARTMENTS[dept];
  const [bricks, setBricks] = useState(3000); const [items, setItems] = useState<Inst[]>([]); const [msg, setMsg] = useState('');
  const stage = stageOf(lv); const S = zoneSize(stage), half = zoneHalf(stage);
  const lay = useMemo(() => layoutZone(items.map(x => ({ id: x.id, decoId: x.decoId })), stage), [items, stage]);
  const placedIds = new Set(lay.placed.map(p => p.id));
  const buy = (id: string, cost: number) => {
    if (cost > bricks) return setMsg('อิฐไม่พอ');
    const test = layoutZone([...items, { id: 't', decoId: id, paid: 0 }].map(x => ({ id: x.id, decoId: x.decoId })), stage);
    if (!test.placed.some(p => p.id === 't')) return setMsg('พื้นที่โซนเต็ม ลองขายบางชิ้นหรือเพิ่มเลเวลทีม');
    setItems(a => [...a, { id: Math.random().toString(36).slice(2), decoId: id, paid: cost }]); setBricks(b => b - cost); setMsg('');
  };
  const sell = (id: string) => { const x = items.find(i => i.id === id); if (!x) return; setItems(a => a.filter(i => i.id !== id)); setBricks(b => b + x.paid); };
  const crew: Avatar[] = [{ ...BASE, suit: 'vest', hat: 'helmet', hand: 'scanner' }, { ...BASE, body: 'f', hair: 2, skin: SKINS[0], suit: 'polo', hand: 'tablet' }, { ...BASE, skin: SKINS[3], suit: 'overall', hat: 'cap', face: 'headset' }, { ...BASE, body: 'f', hair: 7, hairColor: 2, suit: 'coldjacket', hat: 'beanie' }, { ...BASE, suit: 'bizsuit', hand: 'briefcase', face: 'glasses' }];
  return <div className="split">
    <div className="stage">
      <Canvas camera={{ position: [0, S * 0.95, S * 1.25], fov: 42 }} dpr={[1, 2]} key={stage}>
        <color attach="background" args={['#9cc8f0']} /><Lights />
        <mesh position={[0, -0.05, 0]}><boxGeometry args={[S, 0.3, S]} /><meshStandardMaterial color="#1b2a4a" emissive={d.color} emissiveIntensity={0.05} /></mesh>
        <gridHelper args={[S, S, d.color, '#334a73']} position={[0, 0.105, 0]} />
        <mesh position={[0, 0.112, 0.7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 2.4]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
        <mesh position={[0, 0.112, 2.7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[5, 2]} /><meshStandardMaterial color={d.color} transparent opacity={0.18} /></mesh>
        <House dept={d.id} level={stage} color={d.color} name={d.nameTh} night={false} />
        {lay.placed.map(x => { const [px, pz] = decoPos(x.decoId, x.gx, x.gz); return <group key={x.id} onClick={e => { e.stopPropagation(); sell(x.id); }}><Decoration id={x.decoId} color={d.color} position={[px, 0.1, pz]} /></group>; })}
        {crew.map((a, i) => { const [x, z] = standSpot(i); return <AvatarMesh key={i} avatar={a} color={d.color} position={[x, 0.1, z]} scale={0.8} />; })}
        <OrbitControls target={[0, 0.5, 0]} maxPolarAngle={1.35} minDistance={4} maxDistance={S * 2.6} />
      </Canvas>
      <div className="under">
        <label className="lv">เลเวลทีม <b>Lv{lv}</b> · บ้านขั้น {stage}/10 · โซน {S}×{S} ช่อง
          <input type="range" min={1} max={50} value={lv} onChange={e => setLv(+e.target.value)} /></label>
        <div className="chips">{DEPARTMENTS.map((x, i) => <button key={x.id} className={dept === i ? 'on' : ''} onClick={() => setDept(i)}><i className="dot" style={{ background: x.color }} />{x.nameTh}</button>)}</div>
        <p className="small">อิฐทีมคงเหลือ <b>{fmt(bricks)}</b> (ตัวอย่าง) · <button className="link" onClick={() => setBricks(b => b + 1000)}>+1,000 อิฐ</button> · <button className="link" onClick={() => { setBricks(b => b + items.reduce((a, x) => a + x.paid, 0)); setItems([]); }}>ขายคืนทั้งหมด</button> · กดของในโซนเพื่อขายคืนเต็มราคา {items.length > placedIds.size ? `· เก็บไว้ในคลัง ${items.length - placedIds.size} ชิ้น (โซนเล็กลง)` : ''}</p>
        {msg && <p className="warn">{msg}</p>}
      </div>
    </div>
    <div className="list">
      <table><thead><tr><th>ของแต่ง</th><th className="n">Lv</th><th className="n">อิฐ</th><th></th></tr></thead><tbody>
        {DECORATIONS.map(x => { const open = x.minLevel <= lv;
          return <tr key={x.id} className={open ? '' : 'lock'}>
            <td><span className="emo">{x.emoji}</span>{x.nameTh} {isNew(x) ? <b className="new">ใหม่</b> : null}{BIG_DECOS.has(x.id) ? <span className="small"> 2×2</span> : null}</td>
            <td className="n">{x.minLevel}</td>
            <td className="n">{fmt(x.cost)}</td>
            <td>{open ? <button className="buy" onClick={() => buy(x.id, x.cost)}>ซื้อ</button> : <span className="small">ล็อก</span>}</td></tr>; })}
      </tbody></table>
      <p className="small">ราคา = 40 + 20 × เลเวลที่ปลดล็อก และของ 2×2 ช่องแพงขึ้น 40% (สูตรเดียวกับ v0.19)</p>
    </div>
  </div>;
}

function AllDecor() {
  const cols = 9, gx = 3.3, gz = 3.6;
  return <div className="stage wide">
    <Canvas camera={{ position: [0, 22, 28], fov: 45 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#9cc8f0']} /><Lights />
      <mesh position={[0, -0.05, 18.6 - (Math.ceil(DECORATIONS.length / cols) - 1) * gz / 2]}><boxGeometry args={[cols * gx + 1, 0.1, Math.ceil(DECORATIONS.length / cols) * gz + 1]} /><meshStandardMaterial color="#1b2a4a" /></mesh>
      {DECORATIONS.map((x, i) => { const px = (i % cols - (cols - 1) / 2) * gx, pz = -Math.floor(i / cols) * gz + 12.6 + 6;
        return <group key={x.id}><Decoration id={x.id} color="#22d3ee" position={[px, 0, pz]} />
          <Html position={[px, -0.1, pz + 1.15]} center distanceFactor={11}><div className={'tag3' + (isNew(x) ? ' nw' : '')}>Lv{x.minLevel} {x.nameTh}</div></Html></group>; })}
      <OrbitControls enablePan target={[0, 0.5, 4]} maxPolarAngle={1.4} />
    </Canvas>
    <p className="small pad">เรียงจาก Lv1 (แถวหน้าซ้าย) ไป Lv50 (แถวหลังขวา) ป้ายสีส้มคือของใหม่ v0.20 ของหลายชิ้นขยับได้ เช่น ปลาในบ่อและตู้ปลา ชิงช้า รถราง เครน แขนหุ่นยนต์ เรดาร์ เรือเหาะ และพลุ</p>
  </div>;
}

/* ───────────── Trees ───────────── */
function TreesView() {
  const [season, setSeason] = useState<Season>('cold'); const [day, setDay] = useState(true);
  const sky = { isDay: day, season, hour: day ? 10 : 21 };
  const spots = useTreeSpots();
  const SEA: [Season, string][] = [['cold', 'หนาว (หิมะ) พ.ย.–ก.พ.'], ['hot', 'ร้อน มี.ค.–มิ.ย.'], ['rainy', 'ฝน ก.ค.–ต.ค.']];
  return <section>
    <div className="intro"><h2>ต้นไม้ใหม่: ของแต่งโซนทีม 13 แบบ และต้นไม้รอบเมือง 5 แบบ</h2>
      <p>สนหลายชั้น (มีหิมะเกาะช่วงหนาว) · ไม้ร่มเงาพุ่มกลม · ต้นไม้ดอก 2 สีแบบราชพฤกษ์สีเหลืองและชมพูพันธุ์ทิพย์ (ดอกเรืองแสงตอนกลางคืน) · มะพร้าว/ปาล์ม · พุ่มไม้เตี้ย ทุกต้นโยกตามลมเบาๆ สีใบเปลี่ยนตามฤดู ตำแหน่งต้นไม้เท่าเดิม จึงไม่บังโซนทีมหรือ HQ</p></div>
    <h3>🌳 ต้นไม้ของแต่งโซนทีม 13 แบบ (ซื้อด้วยอิฐทีม วางได้หลายต้น)</h3>
    <p className="small">ฟอร์มต่างกันชัดเจน: สนหลายชั้น · พุ่มกลม · พุ่มตัดแต่ง · มะพร้าว · กอไผ่ · ราชพฤกษ์ · ชมพูพันธุ์ทิพย์ · กระบองเพชร · บอนไซ · ทรงเกลียว · หลิวลู่ลม · โพธิ์ใหญ่ (2×2) · คริสตัลเรืองแสง ทุกต้นโยกตามลม ต้นไม้ 1 ช่องเดิม ("ต้นไม้" Lv1) ยังมีเหมือนเดิม</p>
    <div className="stage wide">
      <Canvas camera={{ position: [0, 6.5, 14.5], fov: 45 }} dpr={[1, 1.5]}>
        <color attach="background" args={['#9cc8f0']} /><Lights />
        <mesh position={[0, -0.05, 0]}><boxGeometry args={[18, 0.1, 6]} /><meshStandardMaterial color="#3f7d3a" /></mesh>
        {DECORATIONS.filter(x => x.tree).map((x, i) => { const px = (i % 7 - 3) * 2.4 + (i >= 7 ? 1.2 : 0), pz = i >= 7 ? -1.4 : 1.4;
          return <group key={x.id}><Decoration id={x.id} color="#22d3ee" position={[px, 0, pz]} />
            <Html position={[px, -0.1, pz + 0.75]} center distanceFactor={9}><div className="tag3 nw">Lv{x.minLevel} {x.nameTh} · {fmt(x.cost)}🧱</div></Html></group>; })}
        <OrbitControls target={[0, 0.8, 0]} maxPolarAngle={1.45} />
      </Canvas>
    </div>
    <h3>🏙️ ต้นไม้รอบเมือง 5 แบบ</h3>
    <div className="chips">{SEA.map(([k, t]) => <button key={k} className={season === k ? 'on' : ''} onClick={() => setSeason(k)}>{t}</button>)}
      <button className={day ? 'on' : ''} onClick={() => setDay(true)}>☀️ กลางวัน</button><button className={!day ? 'on' : ''} onClick={() => setDay(false)}>🌙 กลางคืน</button></div>
    <div className="stage wide">
      <Canvas camera={{ position: [0, 26, 16], fov: 50 }} dpr={[1, 1.5]}>
        <color attach="background" args={[day ? '#9cc8f0' : '#0b1230']} />
        <ambientLight intensity={day ? 0.7 : 0.25} /><directionalLight position={[10, 20, 10]} intensity={day ? 1.6 : 0.3} color={day ? '#fff' : '#a5b4fc'} />
        <mesh position={[0, 0, -10]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[110, 80]} /><meshStandardMaterial color={season === 'cold' ? '#dbe7f0' : season === 'hot' ? '#a3b85a' : '#4f9a4a'} /></mesh>
        <CityTrees sky={sky} spots={spots} />
        <OrbitControls target={[0, 0, -18]} maxPolarAngle={1.45} />
      </Canvas>
      <p className="small pad">ลากเพื่อหมุนรอบเมือง เลื่อนเพื่อซูม ภาพนี้ใช้ตำแหน่งต้นไม้ชุดเดียวกับเกมจริง (บ้านทีมและพลาซ่าซ่อนไว้เพื่อให้เห็นต้นไม้ชัด)</p>
    </div>
  </section>;
}

/* ───────────── Chat ───────────── */
type Msg = { id: string; who: number; text: string; at: string };
const CREW: { name: string; dept: number; av: Avatar }[] = [
  { name: 'คุณ (ตัวอย่าง)', dept: 0, av: { ...BASE, suit: 'polo', hat: 'cap', hand: 'coffee' } },
  { name: 'นก', dept: 1, av: { ...BASE, body: 'f', hair: 2, skin: SKINS[0], suit: 'raincoat', hand: 'umbrella' } },
  { name: 'เอก', dept: 2, av: { ...BASE, skin: SKINS[3], suit: 'hoodie', hat: 'bucket', back: 'backpack' } },
  { name: 'ฝน', dept: 3, av: { ...BASE, body: 'f', hair: 7, hairColor: 2, suit: 'thaisilk', face: 'starglasses' } },
  { name: 'บอส', dept: 0, av: { ...BASE, suit: 'chefsuit', hat: 'chef', hand: 'megaphone' } },
];
const SCRIPT = ['สวัสดีครับ/ค่ะ 👋', 'ทำ LM แล้ว ✅', 'วันนี้พาเลทเหลือ 1,320 ใบ 👍', 'เจอกันที่ประชุม 🎤', 'สู้ๆ! 💪', 'เก่งมาก 👏', 'ใครยังไม่ทำ LM บ้าง? 👀', 'ทีมเราไปต่อ! 🚀'];
function Clock({ onTick }: { onTick: () => void }) { useFrame(onTick); return null; }
function ChatDemo() {
  const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState(''); const [emo, setEmo] = useState(false); const [, force] = useState(0);
  const n = useRef(0); const lastFrame = useRef(0);
  useEffect(() => { const h = setInterval(() => { const who = 1 + (n.current % 4); setMsgs(m => [...m, { id: 'd' + n.current, who, text: SCRIPT[n.current++ % SCRIPT.length], at: new Date().toISOString() }].slice(-50)); }, 3200); return () => clearInterval(h); }, []);
  const send = (t: string) => { const x = t.replace(/\s+/g, ' ').trim(); if (!x) return; setMsgs(m => [...m, { id: 'u' + Date.now(), who: 0, text: [...x].slice(0, CHAT_MAX).join(''), at: new Date().toISOString() }].slice(-50)); setText(''); };
  const latest = (who: number) => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].who === who) return Date.now() - Date.parse(msgs[i].at) < CHAT_BUBBLE_MS ? msgs[i] : undefined; };
  const list = useRef<HTMLDivElement>(null); useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [msgs.length]);
  return <section>
    <div className="intro"><h2>แชทในเมือง: ข้อความขึ้นเป็นบอลลูนเหนือหัว</h2>
      <p>ตามที่พี่ดิวเลือก: ทุกคนในเกมเห็น · พิมพ์อิสระได้ไม่เกิน {CHAT_MAX} ตัวอักษร · บอลลูนอยู่เหนือหัว 8 วินาทีแล้วจางหาย · กล่องประวัติแชทล่าสุด 50 ข้อความ · ปุ่มข้อความสำเร็จรูป 8 แบบ · Manager ลบข้อความที่ไม่เหมาะสมได้ · ส่งได้ทุก 3 วินาทีต่อคน (กันสแปม) · ผู้สังเกตการณ์แชทได้ · ปุ่ม 💬 แชท อยู่ที่แถบล่างพร้อมตัวเลขข้อความใหม่</p></div>
    <div className="split">
      <div className="stage">
        <Canvas camera={{ position: [0, 3.6, 9.5], fov: 42 }} dpr={[1, 2]}>
          <color attach="background" args={['#1e1b4b']} /><Lights />
          <Clock onTick={() => { const t = performance.now(); if (t - lastFrame.current > 250) { lastFrame.current = t; force(x => x + 1); } }} />
          <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[5, 48]} /><meshStandardMaterial color="#312e81" emissive="#7c3aed" emissiveIntensity={0.15} /></mesh>
          {CREW.map((c, i) => { const a = ([2, 0, 1, 3, 4][i] - 2) * 0.42; const x = Math.sin(a) * 3.6, z = -Math.cos(a) * 3.6 + 2.6; const m = latest(i); const col = DEPARTMENTS[c.dept].color;
            return <group key={i} position={[x, 0, z + (i === 0 ? 0.8 : 0)]}>
              <AvatarMesh avatar={c.av} color={col} position={[0, 0, 0]} scale={0.8} rotationY={-a * 0.6} />
              <Html position={[0, 1.6, 0]} center distanceFactor={7}><div className="tag3 nm" style={{ background: col }}>{c.name}</div></Html>
              {m && <ChatBubble key={m.id} text={m.text} at={m.at} y={2.15} accent={col} />}
            </group>; })}
          <OrbitControls target={[0, 1.2, 0]} maxPolarAngle={1.45} />
        </Canvas>
      </div>
      <div className="list chatbox">
        <div className="hist" ref={list}>{msgs.map(m => <div key={m.id} className={'row' + (m.who === 0 ? ' me' : '')}><b style={{ color: DEPARTMENTS[CREW[m.who].dept].color }}>{CREW[m.who].name}</b><span>{m.text}</span><i>{new Date(Date.parse(m.at) + 7 * 3600000).toISOString().slice(11, 16)}</i></div>)}</div>
        <div className="chips">{CHAT_QUICK.map(q => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
        {emo && <div className="emo-grid">{CHAT_EMOJI.map(e => <button key={e} type="button" onClick={() => setText(t => [...(t + e)].length > CHAT_MAX ? t : t + e)}>{e}</button>)}</div>}
        <form className="send" onSubmit={e => { e.preventDefault(); send(text); setEmo(false); }}><button type="button" className={emo ? 'on' : ''} onClick={() => setEmo(v => !v)}>😊</button><input value={text} maxLength={CHAT_MAX} placeholder="ลองพิมพ์ แล้วดูบอลลูนบนหัว 'คุณ'" onChange={e => setText(e.target.value)} /><span className="small">{[...text].length}/{CHAT_MAX}</span><button>ส่ง</button></form>
        <p className="small">หน้านี้เป็นตัวอย่าง เพื่อนๆ ในภาพพิมพ์อัตโนมัติ ข้อความที่พี่ดิวพิมพ์จะไม่ถูกส่งไปที่ไหน</p>
      </div>
    </div>
  </section>;
}
/* ───────────── Meeting & weekly top 3 ───────────── */
function Top3Rules() {
  // worked example: 5 people with the same LM% and meeting → bonus decides places
  const ex = [['พลอย', 100, 30, 3.2, 3, 1.5, '09:12'], ['จอย', 100, 30, 3.2, 3, 0, '08:40'], ['ต้น', 100, 30, 2, 2.4, 3, '10:05'], ['นก', 100, 15, 4, 3, 3, '08:10'], ['เอก', 85.7, 30, 4, 3, 3, '08:30']] as const;
  const rows = ex.map(([n, lm, att, sp, pl, dn, t]) => { const main = Math.round(lm / 100 * ROUND_W.lm * 10) / 10 + att, bonus = +(sp + pl + dn).toFixed(1); return { n, lm, att, main, sp, pl, dn, bonus, total: +(main + bonus).toFixed(1), t }; })
    .sort((a, b) => b.total - a.total || b.main - a.main || a.t.localeCompare(b.t));
  return <section className="mech">
    <div className="intro"><h2>ลานประชุมเปิดเฉพาะช่วงประชุม WIG และอันดับ 1–3 ประจำสัปดาห์</h2>
      <p>ตามคำตอบของพี่ดิว: Manager หรือผู้ดำเนินการประชุมที่แต่งตั้งไว้เป็นคนกดเปิดและปิดประชุม พนักงานเข้าลานได้เฉพาะตอนเปิด (Manager เข้าได้ตลอด) อันดับคิดรวมทุกแผนก น้ำหนัก LM 70 กับประชุม 30</p></div>
    <div className="cards">
      <div className="card"><h3>🟢 เปิดและปิดประชุม</h3><p>ในหน้าประชุมของ Manager หรือผู้ดำเนินการประชุมมีปุ่ม "🟢 เปิดประชุม" และ "🔴 ปิดประชุม · สรุปอันดับ 1–3" ก่อนเปิด ปุ่มประชุมของพนักงานจะเป็น 🔒 และกดแล้วขึ้นข้อความ "ลานประชุมยังไม่เปิด" เข้าภายใน 5 นาทีแรก = เข้าเร็ว (15 เหรียญ) ภายใน 10 นาที = ตรงเวลา (10) หลังจากนั้น = สาย (3) คนเข้ากะที่หัวหน้าแจ้งไว้นับเป็นเข้าประชุม พอปิดประชุม ทุกคนกลับเมือง ระบบสรุปอันดับ แจกรางวัล แล้วเริ่มนับรอบใหม่จากศูนย์</p></div>
      <div className="card"><h3>🏆 คะแนนประจำสัปดาห์ (ทุกแผนกรวมกัน)</h3><p><b>คะแนนหลัก 100</b> = ทำ LM ได้กี่ % × {ROUND_W.lm} + เข้าประชุม {ROUND_W.att} (สาย {ROUND_W.attLate})<br /><b>คะแนนเสริม 10</b> (ใช้ตัดคะแนนที่เท่ากัน) = ความไว {ROUND_W.speed} (สัดส่วน LM ที่ทำเสร็จก่อนเที่ยง) + เล่นเกมครบ 15 นาที/วัน {ROUND_W.play} + บริจาคให้ทีม {ROUND_W.donate} (เต็มที่ {ROUND_W.donateFull} เหรียญต่อสัปดาห์)<br />ถ้ายังเท่ากันอีก ใครทำ LM ชิ้นสุดท้ายของรอบเสร็จก่อนได้อันดับสูงกว่า จึงมีที่ 1, 2, 3 ได้ตำแหน่งละ 1 คนเสมอ รางวัล 🥇 {ROUND_PRIZE[0]} · 🥈 {ROUND_PRIZE[1]} · 🥉 {ROUND_PRIZE[2]} เหรียญ</p></div>
      <div className="card"><h3>📊 ตัวอย่างการตัดอันดับ</h3>
        <table><thead><tr><th>#</th><th>ชื่อ</th><th className="n">LM%</th><th className="n">ประชุม</th><th className="n">หลัก</th><th className="n">ไว</th><th className="n">เล่น</th><th className="n">บริจาค</th><th className="n">รวม</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.n}><td>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>{r.n}</td><td className="n">{r.lm}</td><td className="n">{r.att}</td><td className="n">{r.main}</td><td className="n">{r.sp}</td><td className="n">{r.pl}</td><td className="n">{r.dn}</td><td className="n"><b>{r.total}</b></td></tr>)}</tbody></table>
        <p className="small">พลอย ต้น และจอย ได้คะแนนหลักเท่ากันที่ 100 คะแนนเสริมจึงเป็นตัวตัดอันดับ จอยทำ LM เร็วพอๆ กับพลอยแต่ไม่ได้บริจาคให้ทีม จึงได้ที่ 3 ส่วนนกทำ LM ครบแต่เข้าประชุมสาย จึงตกไปอยู่หลังคนที่เข้าตรงเวลา</p></div>
      <div className="card"><h3>⭐ พนักงานดีเด่นประจำเดือน</h3><p>นับจากผลแต่ละสัปดาห์ในเดือน: ที่ 1 = 3 แต้ม · ที่ 2 = 2 แต้ม · ที่ 3 = 1 แต้ม ถ้าแต้มเท่ากัน ดูว่าใครได้ที่ 1 บ่อยกว่า ดูได้ที่บอร์ด แท็บ "🏆 ท็อป 3 ประจำสัปดาห์" และระบบใส่ชื่อนี้เป็นผู้ชนะที่แนะนำตอน Manager ประกาศรางวัลประจำเดือน แท่นรางวัล 3 ที่บนเวทีในเมืองก็เปลี่ยนมาแสดงอันดับนี้</p></div>
    </div>
  </section>;
}

function App() {
  const [tab, setTab] = useState(0);
  const TABS = ['ของแต่งตัว', 'ของแต่งโซนทีม', 'ต้นไม้ในเมือง', 'แชทบนหัว', 'ประชุม & ท็อป 3'];
  return <>
    <header><div className="w"><h1>DDP City v0.20 ตัวอย่าง: ของใหม่ · ต้นไม้ · แชท · ท็อป 3 ประจำสัปดาห์</h1><p>ทุกภาพวาดด้วยโค้ดชุดเดียวกับเกมจริง ยังไม่ขึ้นระบบจริง รอพี่ดิวตกลงก่อน</p>
      <nav>{TABS.map((t, i) => <button key={t} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>{t}</button>)}</nav></div></header>
    <main className="w"><Suspense fallback={<p>กำลังโหลด…</p>}>{tab === 0 ? <Wardrobe /> : tab === 1 ? <Decor /> : tab === 2 ? <TreesView /> : tab === 3 ? <ChatDemo /> : <Top3Rules />}</Suspense></main>
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
