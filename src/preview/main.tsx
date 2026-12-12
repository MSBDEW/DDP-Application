import { createRoot } from 'react-dom/client';
import { Suspense, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { COSMETICS, COSMETICS_V18, CosmeticSlot, DECORATIONS, DECORATIONS_V18, BIG_DECOS, DEPARTMENTS } from '../game/catalog';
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
  const list = COSMETICS.filter(c => filter === 'all' || (filter === 'new') === !!c.added);
  const toggle = (id: string, slot: CosmeticSlot) => setAv(a => ({ ...a, [slot]: a[slot] === id ? undefined : id }));
  const worn = COSMETICS.filter(c => av[c.slot] === c.id);
  const total = COSMETICS.reduce((a, c) => a + c.price, 0);
  return <section>
    <div className="intro"><h2>ชุดตัวละครทั้งหมด 35 ชิ้น: ของเดิม 20 ชิ้น และของใหม่ 15 ชิ้น</h2>
      <p>โมเดลตัวละครชุดเดียวกับที่ใช้ในเกมจริง ตัวละครได้แขน มือ คอ และรองเท้าเพิ่ม ชุดใหม่ (เสื้อ) เปลี่ยนสีเสื้อ แขน และกางเกงทั้งตัว ส่วนของถือ (หมวดใหม่) อยู่ในมือขวา ราคารวมทั้งตู้ {fmt(total)} เหรียญ เท่ากับเหรียญที่คนทำครบเก็บได้ตอนถึง Lv15 รวมของขวัญเปิดเกม 400 เหรียญ</p></div>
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
        <div className="chips">{([['all', 'ทั้งหมด 35'], ['new', 'ของใหม่ 15'], ['old', 'ของเดิม 20']] as const).map(([k, t]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{t}</button>)}</div>
        <table><thead><tr><th>ชิ้น</th><th>หมวด</th><th className="n">Lv</th><th className="n">ราคา</th></tr></thead><tbody>
          {list.map(c => { const was = COSMETICS_V18[c.id]; const on = av[c.slot] === c.id;
            return <tr key={c.id} className={on ? 'on' : ''} onClick={() => toggle(c.id, c.slot)}>
              <td><span className="emo">{c.emoji}</span>{c.nameTh} {c.added ? <b className="new">ใหม่</b> : null}</td><td>{SLOT[c.slot]}</td>
              <td className="n">{c.minLevel}{was && was[1] !== c.minLevel ? <s> {was[1]}</s> : null}</td>
              <td className="n">{c.price ? fmt(c.price) : 'ฟรี'}{was && was[0] !== c.price ? <s> {was[0]}</s> : null}</td></tr>; })}
        </tbody></table>
        <p className="small">กดแถวเพื่อใส่หรือถอด ตัวเลขขีดฆ่าคือค่าเดิมก่อน v0.19 ชิ้นเดิมที่ซื้อไปแล้วยังเป็นของคนนั้นเหมือนเดิม</p>
      </div>
    </div>}
  </section>;
}

function AllCostumes({ color }: { color: string }) {
  const cols = 7; const gap = 1.7;
  return <div className="stage wide">
    <Canvas camera={{ position: [0, 6.5, 10.5], fov: 45 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#0f1d3a']} /><Lights />
      {COSMETICS.map((c, i) => { const x = (i % cols - (cols - 1) / 2) * gap, z = -Math.floor(i / cols) * 2.3 + 4;
        const av: Avatar = { ...BASE, body: i % 3 === 1 ? 'f' : 'm', skin: SKINS[i % SKINS.length], hairColor: i % 6, [c.slot]: c.id };
        return <group key={c.id}><AvatarMesh avatar={av} color={color} position={[x, 0, z]} scale={0.85} bob={false} />
          <Html position={[x, -0.05, z + 0.55]} center distanceFactor={7}><div className={'tag3' + (c.added ? ' nw' : '')}>Lv{c.minLevel} {c.nameTh}</div></Html></group>; })}
      <mesh position={[0, -0.02, -1.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[13, 13]} /><meshStandardMaterial color="#1b2a4a" /></mesh>
      <OrbitControls enablePan target={[0, 0.3, -0.6]} maxPolarAngle={1.45} />
    </Canvas>
    <p className="small pad">ป้ายสีส้มคือของใหม่ ป้ายสีขาวคือของเดิม เรียงจาก Lv1 ไป Lv15 ลากเพื่อหมุน เลื่อนเพื่อซูม</p>
  </div>;
}

/* ───────────── Decorations ───────────── */
type Inst = { id: string; decoId: string; paid: number };
function Decor() {
  const [view, setView] = useState<'sim' | 'all'>('sim');
  return <section>
    <div className="intro"><h2>ของแต่งเมืองทั้งหมด 35 ชิ้น เรียงตามเลเวลทีม 1–50</h2>
      <p>ของเดิม 21 ชิ้นย้ายเลเวลปลดล็อกเป็นสเกล 50 ขั้น และมีของใหม่ 14 ชิ้นที่เป็นงานโลจิสติกส์จริง บ้านทีมและพื้นที่โซนขยายทุก 5 เลเวล ทุกคนในทีมซื้อของแต่งด้วยอิฐทีมได้ และขายคืนได้เต็มราคาเหมือนเดิม</p></div>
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
        {DECORATIONS.map(x => { const was = DECORATIONS_V18[x.id]; const open = x.minLevel <= lv;
          return <tr key={x.id} className={open ? '' : 'lock'}>
            <td><span className="emo">{x.emoji}</span>{x.nameTh} {x.added ? <b className="new">ใหม่</b> : null}{BIG_DECOS.has(x.id) ? <span className="small"> 2×2</span> : null}</td>
            <td className="n">{x.minLevel}{was ? <s> {was[1]}</s> : null}</td>
            <td className="n">{fmt(x.cost)}{was ? <s> {was[0]}</s> : null}</td>
            <td>{open ? <button className="buy" onClick={() => buy(x.id, x.cost)}>ซื้อ</button> : <span className="small">ล็อก</span>}</td></tr>; })}
      </tbody></table>
      <p className="small">ตัวเลขขีดฆ่าคือค่าเดิม (เลเวลทีม 1–10 และราคาเดิม) ราคาใหม่ = 40 + 20 × เลเวลที่ปลดล็อก และของ 2×2 ช่องแพงขึ้น 40% ทีมที่ทำครบได้อิฐประมาณ 650 ก้อนต่อสัปดาห์</p>
    </div>
  </div>;
}

function AllDecor() {
  const cols = 7, gx = 3.3, gz = 3.6;
  return <div className="stage wide">
    <Canvas camera={{ position: [0, 11, 15], fov: 45 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#9cc8f0']} /><Lights />
      <mesh position={[0, -0.05, -1.2]}><boxGeometry args={[cols * gx + 1, 0.1, 5 * gz + 1]} /><meshStandardMaterial color="#1b2a4a" /></mesh>
      {DECORATIONS.map((x, i) => { const px = (i % cols - (cols - 1) / 2) * gx, pz = -Math.floor(i / cols) * gz + 6;
        return <group key={x.id}><Decoration id={x.id} color="#22d3ee" position={[px, 0, pz]} />
          <Html position={[px, -0.1, pz + 1.15]} center distanceFactor={11}><div className={'tag3' + (x.added ? ' nw' : '')}>Lv{x.minLevel} {x.nameTh}</div></Html></group>; })}
      <OrbitControls enablePan target={[0, 0.5, -1.2]} maxPolarAngle={1.4} />
    </Canvas>
    <p className="small pad">เรียงจาก Lv1 (แถวหน้าซ้าย) ไป Lv50 (แถวหลังขวา) ป้ายสีส้มคือของใหม่ ของที่ขยับได้ เช่น สายพาน หุ่นยนต์ AGV เฮลิคอปเตอร์ และป้าย LED จะเคลื่อนไหวในเกมด้วย</p>
  </div>;
}

/* ───────────── Mechanics after Dew's 4 answers ───────────── */
function Mechanics() {
  const T: [string, number][] = [['Assets Control', 6], ['Inventory & System', 6], ['System Admin', 12], ['Solution', 5]]; const avg = 29 / 4;
  let c = 0; const cum: Record<number, number> = {}; for (let l = 1; l < 50; l++) { c += 80 + 5 * (l - 1); cum[l + 1] = c; }
  return <section className="mech">
    <div className="intro"><h2>กลไกที่ปรับตามคำตอบ 4 ข้อของพี่ดิว</h2></div>
    <div className="cards">
      <div className="card"><h3>1. ความขยันเป็นตัวแปรหลัก ไม่ใช่จำนวนคน</h3>
        <p>อิฐและเหรียญบริจาคของทีมคิดจาก "ความขยันเฉลี่ยของสมาชิก" ทุกครั้งที่สมาชิกได้อิฐหรือบริจาคเหรียญ ระบบปรับด้วยตัวคูณ = ขนาดทีมเฉลี่ย ({avg}) ÷ จำนวนพนักงานในทีม ผลคือทีมที่ทุกคนขยัน 80% ได้เท่ากันทุกทีม ไม่ว่าจะมี 5 หรือ 12 คน และทีมที่ขยันกว่าได้มากกว่าตามสัดส่วน</p>
        <table><thead><tr><th>ทีม</th><th className="n">คน</th><th className="n">ตัวคูณ</th><th className="n">1 คนบริจาค 100 เหรียญ ทีมได้</th><th className="n">ทุกคนบริจาค 100 ทีมได้</th></tr></thead>
          <tbody>{T.map(([n, k]) => <tr key={n}><td>{n}</td><td className="n">{k}</td><td className="n">×{(avg / k).toFixed(2)}</td><td className="n">{Math.round(100 * avg / k)}</td><td className="n">{fmt(Math.round(100 * avg))}</td></tr>)}</tbody></table></div>
      <div className="card"><h3>2. เลเวลทีมมาจากการบริจาคเหรียญ หัวหน้าเป็นคนกดอัป</h3>
        <p>สมาชิกกด "บริจาคเหรียญให้ทีม" ได้ทุกเมื่อ เหรียญเข้ากองทุนทีม (ปรับด้วยตัวคูณข้อ 1) หัวหน้าแผนกเป็นคนเดียวที่กดใช้กองทุนอัปเลเวล ส่วนอิฐจากกิจกรรมประจำวันยังเป็นของทั้งทีม ทุกคนซื้อของแต่งโซนตัวเองได้เหมือนเดิม</p>
        <p>ค่าอัปแต่ละขั้น = 80 + 5 × (Lv ปัจจุบัน − 1) เหรียญกองทุน รวม Lv1→50 = {fmt(cum[50])} (Lv10 = {fmt(cum[10])}, Lv25 = {fmt(cum[25])})</p></div>
      <div className="card"><h3>3. ทีมถึง Lv50 ใน 5 เดือนเต็ม (ประมาณกลาง พ.ค. 2570)</h3>
        <p>ถ้าทุกคนในทีมทำครบ (ได้ประมาณ 210 เหรียญต่อสัปดาห์) และบริจาคประมาณ 30% หรือ 65 เหรียญต่อสัปดาห์ ทีมจะได้กองทุนประมาณ 470 ต่อสัปดาห์ และถึง Lv50 ในราว 21 สัปดาห์ ที่เหลือ 70% ยังพอซื้อชุดครบตู้ภายในประมาณ 5 เดือนเช่นกัน ถ้าบริจาคมากขึ้นก็ถึงเร็วขึ้น</p></div>
      <div className="card"><h3>4. เปลี่ยนสัตว์เลี้ยงได้ โดยจ่ายเหรียญ</h3>
        <p>ตัวแรกเลือกฟรีตอนถึง Lv15 เปลี่ยนตัวครั้งต่อไปครั้งละ 150 เหรียญ (ประมาณรายได้ 5 วันของคนทำครบ) เรย์เสนอตัวเลขนี้เอง ปรับได้</p></div>
    </div>
  </section>;
}

function App() {
  const [tab, setTab] = useState(0);
  const TABS = ['ชุดตัวละคร', 'ของแต่งเมือง', 'กลไกหลังตอบ 4 ข้อ'];
  return <>
    <header><div className="w"><h1>DDP City v0.19 ตัวอย่าง 3 มิติจากโมเดลในเกมจริง</h1><p>ทุกภาพในหน้านี้วาดด้วยโค้ดตัวละครและของแต่งชุดเดียวกับเกม ยังไม่ได้ขึ้นระบบจริง รอพี่ดิวตกลงก่อน</p>
      <nav>{TABS.map((t, i) => <button key={t} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>{t}</button>)}</nav></div></header>
    <main className="w"><Suspense fallback={<p>กำลังโหลด…</p>}>{tab === 0 ? <Wardrobe /> : tab === 1 ? <Decor /> : <Mechanics />}</Suspense></main>
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
