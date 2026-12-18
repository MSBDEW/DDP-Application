import { useState } from 'react';
import { NEWS_CATS, NewsCat, User } from '../game/economy';
import { nowIso, uid, useStore } from './hooks';
import { bkkDateKey } from '../game/time';

/** Post a categorised notice for N days (Manager or dept head); the poster's name is shown on the board. */
export function NoticeForm({ user, toast }: { user: User; toast: (t: string, g?: boolean) => void }) {
  const store = useStore();
  const today = bkkDateKey(new Date());
  const [f, setF] = useState<{ cat: NewsCat; title: string; text: string; days: number; start: string; end: string }>({ cat: 'dept', title: '', text: '', days: 7, start: today, end: '' });
  const ev = f.cat === 'special';
  const post = () => {
    const e = store.dispatch({ type: 'postNotice', by: user.id, notice: { id: uid(), title: f.title, text: f.text, at: nowIso(), cat: f.cat, ...(ev ? { start: f.start, end: f.end } : { days: f.days }) } });
    if (e) return toast(e);
    setF({ ...f, title: '', text: '' }); toast(ev ? `🎯 ประกาศกิจกรรมแล้ว แสดงบนบอร์ดจนถึงวันจบ` : `${NEWS_CATS[f.cat].icon} ประกาศแล้ว แสดง ${f.days} วัน จากนั้นย้ายไป "ประกาศเก่า"`, true);
  };
  return <div className="form notice-form">
    <div className="cat-pick">{(Object.keys(NEWS_CATS) as NewsCat[]).map(c => <button key={c} type="button" className={f.cat === c ? 'on' : ''} style={{ borderColor: NEWS_CATS[c].color, color: f.cat === c ? '#020617' : NEWS_CATS[c].color, background: f.cat === c ? NEWS_CATS[c].color : 'transparent' }} onClick={() => setF({ ...f, cat: c })}>{NEWS_CATS[c].icon} {NEWS_CATS[c].th}</button>)}</div>
    <input placeholder="หัวข้อประกาศ" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
    <textarea placeholder={ev ? 'กติกา / รูปแบบกิจกรรม / รางวัล' : 'รายละเอียด'} value={f.text} onChange={e => setF({ ...f, text: e.target.value })} />
    {ev ? <div className="row3"><label>วันเริ่ม<input type="date" value={f.start} onChange={e => setF({ ...f, start: e.target.value })} /></label><label>วันจบ<input type="date" min={f.start} value={f.end} onChange={e => setF({ ...f, end: e.target.value })} /></label></div> :
    <label>แสดงนาน<select value={f.days} onChange={e => setF({ ...f, days: +e.target.value })}>{[1, 2, 3, 5, 7, 10, 14, 21, 30].map(d => <option key={d} value={d}>{d} วัน</option>)}</select></label>}
    <button className="primary" onClick={post}>{NEWS_CATS[f.cat].icon} ประกาศในนาม {user.gameName}</button>
  </div>;
}
