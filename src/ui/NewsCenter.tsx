import { useEffect, useState } from 'react';
import { sfx } from '../audio/sound';
import { deptById, DeptId } from '../game/catalog';
import { dailyOf, NEWS_CATS, NewsCat, newsItems, oldNews, REWARD, User } from '../game/economy';
import { hidingSpot } from '../game/quiz';
import { monthLabel } from '../game/summary';
import { EVENTS } from '../game/events';
import { PATCH_NOTES } from '../game/patches';
import { bkkDateKey } from '../game/time';
import { nowIso, useGame, useNow, useStore } from './hooks';

const ymd = (d: string) => d.split('-').reverse().join('/');
const dmy = (iso: string) => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 10).split('-').reverse().join('/');

/** Sci-fi news terminal opened from the plaza board: every item must be expanded (read) each day. */
export function NewsCenter({ user, onClose, onSpecial, toast }: { user: User; onClose: () => void; onSpecial: () => void; toast: (t: string, g?: boolean) => void }) {
  useEffect(() => { sfx('news'); }, []);
  const s = useGame(); const store = useStore(); const now = useNow(5000);
  const items = newsItems(s, now); const rec = dailyOf(s, user.id, bkkDateKey(now)); const read = rec.news ?? [];
  const [open, setOpen] = useState<string | null>(null);
  const [tab, setTab] = useState<'now' | 'old'>('now'); const [cat, setCat] = useState<NewsCat | 'all'>('all');
  const old = oldNews(s, now); const shown = (tab === 'now' ? items : old).filter(i => cat === 'all' || i.cat === cat);
  const left = items.filter(i => !read.includes(i.id)).length;
  const expand = (id: string) => {
    setOpen(o => (o === id ? null : id)); if (tab === 'old' || read.includes(id)) return;
    const wasAll = rec.newsAll; const e = store.dispatch({ type: 'readNews', userId: user.id, itemId: id, at: nowIso() });
    if (e) return toast(e);
    if (!wasAll && items.every(i => i.id === id || read.includes(i.id))) toast(user.role === 'player' ? `📡 อ่านประกาศครบวันนี้! +${REWARD.readAllNews}🪙` : '📡 อ่านประกาศครบแล้ว', true);
  };
  const name = (id: string) => s.users.find(u => u.id === id)?.gameName ?? 'Manager';
  const poster = (id: string) => { const u = s.users.find(x => x.id === id); if (!u) return id === 'อีวี่' ? '🤖 อีวี่' : 'Manager'; if (u.role === 'manager') return `👑 ${u.gameName}`; const hd = Object.entries(s.deptHead ?? {}).find(([, v]) => v === id); return hd ? `👔 ${u.gameName} (หัวหน้า ${deptById(hd[0] as DeptId).nameTh})` : u.gameName; };
  return (
    <div className="news">
      <div className="news-scan" />
      <header>
        <div><small className="news-code">HAVI://DDP-CITY/COMMAND-BOARD</small><h2>📡 ศูนย์ประกาศ</h2></div>
        <div className="news-status">{left ? <b className="blink">❗ ยังไม่ได้อ่าน {left}/{items.length}</b> : <b className="ok">✔ อ่านครบวันนี้</b>}{user.role !== 'observer' && <small>อ่านครบทุกวัน +{REWARD.readAllNews}🪙</small>}</div>
        <button className="x" onClick={onClose} aria-label="ปิด">✕</button>
      </header>
      <div className="news-tabs"><button className={tab === 'now' ? 'on' : ''} onClick={() => setTab('now')}>📡 ประกาศปัจจุบัน ({items.length})</button><button className={tab === 'old' ? 'on' : ''} onClick={() => setTab('old')}>🗄️ ประกาศเก่า ({old.length})</button></div>
      <div className="news-topics">
        <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>ทั้งหมด</button>
        {(Object.keys(NEWS_CATS) as NewsCat[]).map(c => <button key={c} className={cat === c ? 'on' : ''} style={{ borderColor: NEWS_CATS[c].color, ...(cat === c ? { background: NEWS_CATS[c].color, color: '#020617' } : { color: NEWS_CATS[c].color }) }} onClick={() => setCat(c)}>{NEWS_CATS[c].icon} {NEWS_CATS[c].th}</button>)}
      </div>
      <div className="news-list">
        {!shown.length && <p className="muted">{tab === 'now' ? 'ยังไม่มีประกาศในหมวดนี้' : 'ยังไม่มีประกาศเก่า'}</p>}
        {shown.map(i => {
          const k = NEWS_CATS[i.cat]; const isOpen = open === i.id;
          const ann = i.kind === 'award' ? (s.announcements ?? []).find(a => `ann-${a.id}` === i.id) : undefined;
          const sp = i.kind === 'special' ? (s.specials ?? []).find(x => `sp-${x.month}` === i.id) : undefined;
          const ev = i.kind === 'event' ? EVENTS.find(x => `ev-${x.id}` === i.id) : undefined;
          const pt = i.kind === 'patch' ? PATCH_NOTES.find(x => `pt-${x.id}` === i.id) : undefined;
          const nt = i.kind === 'notice' ? (s.notices ?? []).find(n => `nt-${n.id}` === i.id) : undefined;
          return <section key={i.id} className={`news-card ${i.kind} ${isOpen ? 'open' : ''} ${tab === 'old' || read.includes(i.id) ? 'read' : 'unread'}`} style={{ borderColor: k.color }}>
            <button className="news-head" onClick={() => expand(i.id)}>
              <span className="news-tag" style={{ background: k.color }}>{k.tag}</span><b>{k.icon} {i.title}</b>
              <small>{k.th}{ev ? '' : ` · ${dmy(i.at)}`} · โดย {poster(i.by)}{ev ? ` · 📅 ${ymd(ev.start)} – ${ymd(ev.end)}` : i.until ? ` · ${tab === 'old' ? 'หมดอายุ' : 'ถึง'} ${dmy(i.until)}` : ''}</small>
              <span className="news-dot">{tab === 'old' ? '🗄️' : read.includes(i.id) ? '✔' : '●'}</span>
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
              {ev && <><p><b>📅 เริ่ม {ymd(ev.start)} · จบ {ymd(ev.end)}</b></p><p className="pre">{ev.rules}</p></>}
              {pt && <p className="pre">{pt.text}</p>}
              {nt && <p className="pre">{nt.text || '—'}</p>}
              {nt?.until && nt.id.startsWith('lm-') && <small className="muted">📌 ปักประกาศไว้จนถึงประชุม WIG {dmy(nt.until)} 16:00</small>}
            </div>}
          </section>;
        })}
      </div>
    </div>
  );
}
