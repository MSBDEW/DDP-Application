import { useState } from 'react';
import { getPrefs, setPrefs, sfx, SoundPrefs } from '../audio/sound';

import { deptById } from '../game/catalog';
import { User, whole } from '../game/economy';
import { setLevelPreview, useLevelPreview, getOffset, getSkyOverride, setFridayRehearsal, setSkyOverride, SkyOverride, useGame, useStore } from './hooks';

export function MenuPanel({ user, onClose, onLogout, onAvatar, onLms, onGuide }: { user: User; onClose: () => void; onLogout: () => void; onAvatar: () => void; onLms?: () => void; onGuide: () => void }) {
  const lvp = useLevelPreview();
  const s = useGame(); const store = useStore(); const [reh, setReh] = useState(getOffset() !== 0); const [sure, setSure] = useState(false); const [snd, setSnd] = useState<SoundPrefs>(getPrefs); const updSnd = (p: SoundPrefs) => { setSnd(p); setPrefs(p); }; const [sky, setSky] = useState<SkyOverride>(getSkyOverride);
  const upd = (o: SkyOverride) => { setSky(o); setSkyOverride(o); };
  const ledger = s.ledger.filter(e => e.userId === user.id).slice(-8).reverse();
  return (
    <aside className="sheet">
      <div className="sheet-head"><h3>{user.firstName} {user.lastName}</h3><button className="x" onClick={onClose}>✕</button></div>
      <p className="muted">{user.gameName} · {user.role === 'observer' ? '👁 ผู้สังเกตการณ์' : `${deptById(user.deptId).nameTh} · ${user.role === 'manager' ? 'Manager' : 'ผู้เล่น'}`}</p>
      <button className="ghost" onClick={onGuide}>📖 คู่มือกติกา & ภารกิจประจำวัน</button>
      <button className="ghost" onClick={onAvatar}>🧑‍🎤 แต่งตัวละคร / ร้านชุดพิเศษ</button>
      {onLms && <button className="ghost" onClick={onLms}>🎯 เปลี่ยนภารกิจ (LM)</button>}
      {ledger.length > 0 && <><h4>รางวัลล่าสุด</h4><ul className="members">{ledger.map((e, i) => <li key={i}><span>{e.reason}</span><span>{e.coins < 0 ? e.coins : '+' + e.coins}🪙{e.bricks ? ` +${whole(e.bricks)}🧱` : ''}</span></li>)}</ul></>}
      {typeof Notification !== 'undefined' && Notification.permission !== 'granted' && <button className="ghost" onClick={() => Notification.requestPermission()}>🔔 เปิดการแจ้งเตือน LM</button>}
      <p className="sync-line">{store.mode === 'shared' ? (store.status === 'readonly' ? '👀 ข้อมูลกลาง (ดูอย่างเดียว)' : '🟢 ข้อมูลกลาง: มือถือและ PC เห็นชุดเดียวกัน อัปเดตพร้อมกัน') : '⚪ ข้อมูลในเครื่องนี้ (โหมดทดสอบ)'}</p>
      <h4>🔊 เสียงในเกม (เฉพาะเครื่องนี้)</h4>
      <div className="row2">
        <label>เพลงพื้นหลัง<select value={snd.music} onChange={e => updSnd({ ...snd, music: e.target.value as SoundPrefs['music'] })}><option value="auto">อัตโนมัติ (ธ.ค. = คริสต์มาส)</option><option value="scifi">🛸 Sci-fi เบาๆ</option><option value="xmas">🎄 เพลงคริสต์มาส</option><option value="off">🔇 ปิดเพลง</option></select></label>
        <label>ความดัง {Math.round(snd.volume * 100)}%<input type="range" min={0} max={1} step={0.05} value={snd.volume} onChange={e => updSnd({ ...snd, volume: +e.target.value })} /></label>
      </div>
      <label className="switch"><input type="checkbox" checked={snd.sfx} onChange={e => updSnd({ ...snd, sfx: e.target.checked })} /> เสียงประกอบ (กดปุ่ม ทำ LM รับรางวัล)</label>
      <button className="ghost" onClick={() => sfx('award')}>🏅 ทดลองฟังเสียงรับรางวัล</button>
      <h4>ดูตัวอย่างฤดูกาลและเวลา</h4>
      <div className="row2">
        <label>ฤดู<select value={sky.season} onChange={e => upd({ ...sky, season: e.target.value as any })}><option value="auto">ตามเดือนจริง</option><option value="cold">❄️ หน้าหนาว</option><option value="hot">🔥 หน้าร้อน</option><option value="rainy">🌧️ หน้าฝน</option></select></label>
        <label>เวลา<select value={sky.time} onChange={e => upd({ ...sky, time: e.target.value as any })}><option value="auto">ตามเวลาจริง</option><option value="day">☀️ กลางวัน</option><option value="night">🌙 กลางคืน</option></select></label>
      </div>
      <h4>ดูตัวอย่างบ้านทีมตามเลเวล (เฉพาะเครื่องนี้)</h4>
      <label>ระดับทีม<select value={lvp} onChange={e => setLevelPreview(+e.target.value)}><option value={0}>ตามจริง</option>{[1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map(n => <option key={n} value={n}>Lv{n}</option>)}</select></label>
      {(store.mode !== 'shared' || user.role === 'manager') && <>
        <h4>โหมดทดลอง (ต้นแบบ)</h4>
        <label className="switch"><input type="checkbox" checked={reh} onChange={e => { setFridayRehearsal(e.target.checked); setReh(e.target.checked); }} /> จำลองเวลาเป็นวันศุกร์ 15:59 (ซ้อมประชุม){store.mode === 'shared' ? ' เฉพาะเครื่องนี้ และสิ่งที่กดจะถูกบันทึกเข้าข้อมูลกลาง' : ''}</label>
      </>}
      {user.role === 'manager' && <button className="ghost" onClick={() => { if (sure) { store.reset(); setSure(false); } else setSure(true); }}>{sure ? (store.mode === 'shared' ? 'ยืนยัน: รีเซ็ตทุกเครื่องเป็นข้อมูลตัวอย่าง' : 'กดอีกครั้งเพื่อยืนยันรีเซ็ต') : '↺ รีเซ็ตข้อมูลตัวอย่าง'}</button>}
      <button className="ghost" onClick={onLogout}>ออกจากระบบ</button>
    </aside>
  );
}
