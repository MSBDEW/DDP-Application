/** v0.20 city chat: everyone in the game sees it; text shows as a bubble over the sender's head for 8 s. */
import { useEffect, useRef, useState } from 'react';
import { deptById } from '../game/catalog';
import { CHAT_MAX, CHAT_QUICK, User } from '../game/economy';
import { local } from '../data/safeStorage';
import { nowIso, uid, useGame, useStore } from './hooks';

const SEEN_KEY = 'ddpcity.chatSeen';
/** Messages from others since this device last opened the chat. */
export function useChatUnread(me: string, open: boolean) {
  const s = useGame(); const [seen, setSeen] = useState(() => local.getItem(SEEN_KEY) ?? '');
  const cs = s.chats ?? []; const last = cs.length ? cs[cs.length - 1].at : '';
  useEffect(() => { if (open && last && last !== seen) { local.setItem(SEEN_KEY, last); setSeen(last); } }, [open, last]);
  return open ? 0 : (s.chats ?? []).filter(c => c.userId !== me && c.at > seen).length;
}

export const CHAT_EMOJI = ['😀', '😂', '🥰', '😎', '🤩', '😅', '🤔', '😴', '😮', '😢', '😡', '🙏', '👍', '👏', '💪', '🙌', '👋', '✌️', '🤝', '❤️', '🔥', '⭐', '🎉', '🏆', '✅', '❌', '⏰', '📦', '🚚', '🏭', '📊', '🎯', '💡', '☕', '🍜', '🎄', '🎅', '❄️', '☀️', '🌧️'];
const timeTh = (iso: string) => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(11, 16);

export function ChatPanel({ user, onClose, toast }: { user: User; onClose: () => void; toast: (t: string, good?: boolean) => void }) {
  const s = useGame(); const store = useStore();
  const [text, setText] = useState(''); const [emo, setEmo] = useState(false);
  const add = (e: string) => setText(t => [...(t + e)].length > CHAT_MAX ? t : t + e);
  const list = useRef<HTMLDivElement>(null);
  const chats = s.chats ?? [];
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [chats.length]);
  const send = (t: string) => {
    const e = store.dispatch({ type: 'chat', userId: user.id, text: t, at: nowIso(), id: uid() });
    if (e) toast(e); else setText('');
  };
  const isMgr = user.role === 'manager';
  return (
    <aside className="sheet chat">
      <div className="sheet-head"><h3>💬 แชทในเมือง</h3><button className="x" onClick={onClose}>✕</button></div>
      <p className="hint">ทุกคนในเกมเห็นข้อความ และจะขึ้นเป็นบอลลูนเหนือหัวตัวละคร 8 วินาที</p>
      <div className="chat-list" ref={list}>
        {chats.length === 0 && <p className="hint">ยังไม่มีข้อความ ทักทายเพื่อนๆ ก่อนเลย 👋</p>}
        {chats.map(c => { const u = s.users.find(x => x.id === c.userId); const mine = c.userId === user.id; const col = u?.role === 'manager' ? '#fde68a' : u?.role === 'observer' ? '#94a3b8' : deptById(u?.deptId ?? 'solution').color;
          return <div key={c.id} className={'chat-row ' + (mine ? 'mine' : '')}>
            <span className="who" style={{ color: col }}>{u?.gameName ?? '?'}</span>
            <span className="msg">{c.text}</span>
            <span className="at">{timeTh(c.at)}{isMgr && <button className="del" title="ลบข้อความ" onClick={() => { const e = store.dispatch({ type: 'deleteChat', by: user.id, chatId: c.id }); e ? toast(e) : toast('ลบข้อความแล้ว', true); }}>🗑</button>}</span>
          </div>; })}
      </div>
      <div className="chat-quick">{CHAT_QUICK.map(q => <button key={q} className="sm" onClick={() => send(q)}>{q}</button>)}</div>
      {emo && <div className="chat-emoji">{CHAT_EMOJI.map(e => <button key={e} type="button" onClick={() => add(e)}>{e}</button>)}</div>}
      <form className="chat-input" onSubmit={e => { e.preventDefault(); send(text); setEmo(false); }}>
        <button type="button" className={'emo-btn' + (emo ? ' on' : '')} title="เลือกอีโมจิ" onClick={() => setEmo(v => !v)}>😊</button>
        <input value={text} maxLength={CHAT_MAX} placeholder="พิมพ์ข้อความ…" onChange={e => setText([...e.target.value].slice(0, CHAT_MAX).join(''))} />
        <span className="count">{[...text].length}/{CHAT_MAX}</span>
        <button className="primary" disabled={!text.trim()}>ส่ง</button>
      </form>
    </aside>
  );
}
