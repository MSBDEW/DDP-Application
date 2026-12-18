import { useState } from 'react';
import { NEWS_CATS, NewsCat, User } from '../game/economy';
import { nowIso, uid, useStore } from './hooks';

/** v0.26.5: 🎯 กิจกรรมพิเศษ is created only by อีวี่ (game/events.ts), so it is not offered here. */
const CATS = (Object.keys(NEWS_CATS) as NewsCat[]).filter(c => c !== 'special');

/** Post a categorised notice for N days (Manager or dept head); the poster's name is shown on the board. */
export function NoticeForm({ user, toast }: { user: User; toast: (t: string, g?: boolean) => void }) {
  const store = useStore();
  const [f, setF] = useState<{ cat: NewsCat; title: string; text: string; days: number }>({ cat: 'dept', title: '', text: '', days: 7 });
  const post = () => {
    const e = store.dispatch({ type: 'postNotice', by: user.id, notice: { id: uid(), title: f.title, text: f.text, at: nowIso(), cat: f.cat, days: f.days } });
    if (e) return toast(e);
    setF({ ...f, title: '', text: '' }); toast(`${NEWS_CATS[f.cat].icon} ประกาศแล้ว แสดง ${f.days} วัน จากนั้นย้ายไป "ประกาศเก่า"`, true);
  };
  return <div className="form notice-form">
    <div className="cat-pick">{CATS.map(c => <button key={c} type="button" className={f.cat === c ? 'on' : ''} style={{ borderColor: NEWS_CATS[c].color, color: f.cat === c ? '#020617' : NEWS_CATS[c].color, background: f.cat === c ? NEWS_CATS[c].color : 'transparent' }} onClick={() => setF({ ...f, cat: c })}>{NEWS_CATS[c].icon} {NEWS_CATS[c].th}</button>)}</div>
    <input placeholder="หัวข้อประกาศ" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
    <textarea placeholder="รายละเอียด" value={f.text} onChange={e => setF({ ...f, text: e.target.value })} />
    <label>แสดงนาน<select value={f.days} onChange={e => setF({ ...f, days: +e.target.value })}>{[1, 2, 3, 5, 7, 10, 14, 21, 30].map(d => <option key={d} value={d}>{d} วัน</option>)}</select></label>
    <button className="primary" onClick={post}>{NEWS_CATS[f.cat].icon} ประกาศในนาม {user.gameName}</button>
  </div>;
}
