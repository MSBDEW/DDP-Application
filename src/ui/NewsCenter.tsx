import { useEffect, useState } from 'react';
import { sfx } from '../audio/sound';
import { deptById, DeptId } from '../game/catalog';
import { dailyOf, newsItems, REWARD, User } from '../game/economy';
import { hidingSpot } from '../game/quiz';
import { monthLabel } from '../game/summary';
import { bkkDateKey } from '../game/time';
import { nowIso, useGame, useNow, useStore } from './hooks';

const KIND = { award: { icon: '🏆', tag: 'AWARD', th: 'รางวัลประจำเดือน' }, special: { icon: '🎯', tag: 'MISSION', th: 'กิจกรรมพิเศษ' }, notice: { icon: '📢', tag: 'NOTICE', th: 'ประกาศทั่วไป' } } as const;

/** Sci-fi news terminal opened from the plaza board: every item must be expanded (read) each day. */
export function NewsCenter({ user, onClose, onSpecial, toast }: { user: User; onClose: () => void; onSpecial: () => void; toast: (t: string, g?: boolean) => void }) {
  useEffect(() => { sfx('news'); }, []);
  const s = useGame(); const store = useStore(); const now = useNow(5000);
  const items = newsItems(s, now); const rec = dailyOf(s, user.id, bkkDateKey(now)); const read = rec.news ?? [];
  const [open, setOpen] = useState<string | null>(null);
  const left = items.filter(i => !read.includes(i.id)).length;
  const expand = (id: string) => {
    setOpen(o => (o === id ? null : id)); if (read.includes(id)) return;
    const wasAll = rec.newsAll; const e = store.dispatch({ type: 'readNews', userId: user.id, itemId: id, at: nowIso() });
    if (e) return toast(e);
    if (!wasAll && items.every(i => i.id === id || read.includes(i.id))) toast(user.role === 'player' ? `📡 อ่านประกาศครบวันนี้! +${REWARD.readAllNews}🪙` : '📡 อ่านประกาศครบแล้ว', true);
  };
  const name = (id: string) => s.users.find(u => u.id === id)?.gameName ?? 'Manager';
  return (
    <div className="news">
      <div className="news-scan" />
      <header>
        <div><small className="news-code">HAVI://DDP-CITY/COMMAND-BOARD</small><h2>📡 ศูนย์ประกาศ</h2></div>
        <div className="news-status">{left ? <b className="blink">❗ ยังไม่ได้อ่าน {left}/{items.length}</b> : <b className="ok">✔ อ่านครบวันนี้</b>}<small>อ่านครบทุกวัน +{REWARD.readAllNews}🪙</small></div>
        <button className="x" onClick={onClose} aria-label="ปิด">✕</button>
      </header>
      <div className="news-topics">{items.map(i => <button key={i.id} className={read.includes(i.id) ? 'read' : ''} onClick={() => expand(i.id)}>{KIND[i.kind].icon} {i.title}</button>)}</div>
      <div className="news-list">
        {!items.length && <p className="muted">ยังไม่มีประกาศ</p>}
        {items.map(i => {
          const k = KIND[i.kind]; const isOpen = open === i.id;
          const ann = i.kind === 'award' ? (s.announcements ?? []).find(a => `ann-${a.id}` === i.id) : undefined;
          const sp = i.kind === 'special' ? (s.specials ?? []).find(x => `sp-${x.month}` === i.id) : undefined;
          const nt = i.kind === 'notice' ? (s.notices ?? []).find(n => `nt-${n.id}` === i.id) : undefined;
          return <section key={i.id} className={`news-card ${i.kind} ${isOpen ? 'open' : ''} ${read.includes(i.id) ? 'read' : 'unread'}`}>
            <button className="news-head" onClick={() => expand(i.id)}>
              <span className="news-tag">{k.tag}</span><b>{k.icon} {i.title}</b>
              <small>{k.th} · {new Date(Date.parse(i.at) + 7 * 3600000).toISOString().slice(0, 10).split('-').reverse().join('/')} · {name(i.by)}</small>
              <span className="news-dot">{read.includes(i.id) ? '✔' : '●'}</span>
            </button>
            {isOpen && <div className="news-body">
              {ann && <>
                <p className="muted">ผลประจำเดือน {monthLabel(ann.month)}</p>
                <ul className="news-winners">{ann.winners.map((w, n) => <li key={n}>{n === 0 ? '🥇' : '🏅'} <b>{w.kind === 'user' ? name(w.id) : `ทีม ${deptById(w.id as DeptId).nameTh}`}</b> <span>+{w.coins}🪙 {w.bricks ? `+${w.bricks}🧱` : ''}</span></li>)}</ul>
                {ann.text && <p>{ann.text}</p>}
              </>}
              {sp && <>
                <p>{sp.kind === 'hunt' ? <>หา <b>"น้องพาเลททอง"</b> ที่ซ่อนอยู่ในเมือง แล้วแตะที่ตัว · 💡 คำใบ้: <b>{hidingSpot(sp.month).hintTh}</b></> : 'ตอบคำถาม DDP 5 ข้อ (รวมกติกา GOOD/BAD) ได้รางวัลตามจำนวนข้อที่ถูก'}</p>
                <p>รางวัล 🪙{sp.coins} 🧱{sp.bricks} · เดือนละครั้ง · ร่วมแล้ว {Object.keys(sp.done).length} คน</p>
                {sp.done[user.id] == null ? <button className="primary" onClick={onSpecial}>เริ่มภารกิจ ▶</button> : <p className="ok">✔ คุณร่วมแล้ว</p>}
              </>}
              {nt && <p className="pre">{nt.text || '—'}</p>}
              {nt?.until && <small className="muted">📌 ปักประกาศไว้จนถึงประชุม WIG {new Date(Date.parse(nt.until) + 7 * 3600000).toISOString().slice(0, 10).split('-').reverse().join('/')} 16:00</small>}
            </div>}
          </section>;
        })}
      </div>
    </div>
  );
}
