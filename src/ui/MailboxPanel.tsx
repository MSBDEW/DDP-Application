import { useEffect, useState } from 'react';
import { User, userById } from '../game/economy';
import { FEEDBACK, KIND_TH, Letter, managerInbox, Report, ReportKind, reportUpdates, REWARD_TIERS, RewardTier, STATUS_TH } from '../game/feedback';
import type { Box } from '../three/Mailboxes';
import { local } from '../data/safeStorage';
import { sfx } from '../audio/sound';
import { nowIso, uid, useGame, useStore } from './hooks';

/** v0.32.0 (Dew 2026-12-20): the two mailboxes at the Manager HQ. */
const seenKey = (userId: string) => 'ddp:reportSeen:' + userId;
const SEEN_EVT = 'ddp:reportSeen';
const when = (iso: string) => new Date(iso).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Red bubbles over the mailboxes: Manager = unread letters / reports waiting; others = status changes on my reports. */
export function useMailCounts(userId: string): Record<Box, number> {
  const s = useGame(); const [seen, setSeen] = useState(() => local.getItem(seenKey(userId)) ?? '');
  useEffect(() => { const h = () => setSeen(local.getItem(seenKey(userId)) ?? ''); window.addEventListener(SEEN_EVT, h); return () => window.removeEventListener(SEEN_EVT, h); }, [userId]);
  const me = userById(s, userId);
  if (me?.role === 'manager') { const m = managerInbox(s.letters, s.reports); return { letter: m.letters, report: m.reports }; }
  return { letter: 0, report: reportUpdates(s.reports, userId, seen).length };
}
function markSeen(userId: string, reports: Report[] | undefined) {
  const last = (reports ?? []).filter(r => r.userId === userId).flatMap(r => [r.decidedAt ?? '', r.fixedAt ?? '']).sort().pop();
  if (last && last > (local.getItem(seenKey(userId)) ?? '')) { local.setItem(seenKey(userId), last); window.dispatchEvent(new Event(SEEN_EVT)); }
}

export function MailboxPanel({ user, box, onBox, onClose, toast }: { user: User; box: Box; onBox: (b: Box) => void; onClose: () => void; toast: (t: string, g?: boolean) => void }) {
  const counts = useMailCounts(user.id); const obs = user.role === 'observer'; // v0.33: letters carry no sender, so this box can only be closed here on the screen
  return (
    <aside className="sheet tall mailbox">
      <div className="sheet-head"><h3>📮 กล่องข้อความ Manager HQ</h3><button className="x" onClick={onClose}>✕</button></div>
      <div className="mb-switch">
        <button className={'letter ' + (box === 'letter' ? 'on' : '')} onClick={() => onBox('letter')}>💬 กล่องรับความคิดเห็น<small>{obs ? '🔒 เฉพาะพนักงาน' : 'ไม่ระบุชื่อ · ถึง Manager'}</small>{counts.letter > 0 && <b className="badge">{counts.letter}</b>}</button>
        <button className={'report ' + (box === 'report' ? 'on' : '')} onClick={() => onBox('report')}>💡 ข้อเสนอแนะปรับปรุงกิจกรรม<small>{obs ? 'ระบุชื่อ · Observer ส่งได้' : 'ระบุชื่อ · มีรางวัล'}</small>{counts.report > 0 && <b className="badge">{counts.report}</b>}</button>
      </div>
      {box === 'letter' && obs ? <div className="mb-sent"><div className="env">🔒</div><b>กล่องนี้สำหรับพนักงานในแผนก</b><p className="muted">ผู้สังเกตการณ์ส่งความคิดเห็นแบบไม่ระบุชื่อไม่ได้ แต่ส่งข้อเสนอแนะเกี่ยวกับเกมแบบระบุชื่อได้</p><button className="primary" onClick={() => onBox('report')}>💡 ไปกล่องข้อเสนอแนะ</button></div>
        : box === 'letter' ? (user.role === 'manager' ? <LetterInbox user={user} toast={toast} /> : <LetterForm toast={toast} />)
        : <ReportBox user={user} toast={toast} />}
    </aside>
  );
}

// ---------- 💌 anonymous letters ----------
function LetterForm({ toast }: { toast: (t: string, g?: boolean) => void }) {
  const store = useStore(); const [title, setTitle] = useState(''); const [detail, setDetail] = useState(''); const [sent, setSent] = useState(false);
  const send = () => {
    const e = store.dispatch({ type: 'sendLetter', id: uid(), title, detail, at: nowIso() }); if (e) return toast(e);
    sfx('notify'); setSent(true); setTitle(''); setDetail('');
  };
  if (sent) return <div className="mb-sent"><div className="env">✉️</div><b>ส่งความคิดเห็นถึง Manager แล้ว</b><p className="muted">ระบบไม่ได้บันทึกว่าใครเป็นคนส่ง ขอบคุณที่ช่วยบอกนะ</p><button onClick={() => setSent(false)}>เขียนอีกฉบับ</button></div>;
  return <div className="paper">
    <div className="paper-to">ถึง: <b>👑 Manager</b><span>จาก: <b>🕶️ ไม่ระบุชื่อ</b></span></div>
    <label>หัวเรื่อง<input value={title} maxLength={FEEDBACK.titleMax} placeholder="เช่น อยากให้ปรับวิธีแจ้งงานด่วน" onChange={e => setTitle(e.target.value)} /></label>
    <label>รายละเอียด<textarea rows={7} value={detail} maxLength={FEEDBACK.detailMax} placeholder="เล่าปัญหาหรือสิ่งที่อยากให้ Manager รู้ได้เลย" onChange={e => setDetail(e.target.value)} /></label>
    <small className="muted right">{[...detail].length}/{FEEDBACK.detailMax}</small>
    <div className="lock-note">🔒 ความคิดเห็นนี้ <b>ไม่เก็บชื่อผู้ส่ง</b> · มีแค่ Manager ที่เปิดอ่านได้ · ไม่มีการตอบกลับ</div>
    <button className="primary big" disabled={!title.trim() || !detail.trim()} onClick={send}>✉️ ส่งความคิดเห็น</button>
  </div>;
}

function LetterInbox({ user, toast }: { user: User; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const [tab, setTab] = useState<'inbox' | 'kept'>('inbox');
  const [open, setOpen] = useState<string | null>(null); const [confirmDel, setConfirmDel] = useState(false);
  const all = [...(s.letters ?? [])].sort((a, b) => b.at.localeCompare(a.at));
  const list = all.filter(l => (tab === 'kept') === !!l.kept);
  const cur = all.find(l => l.id === open);
  const act = (a: Parameters<typeof store.dispatch>[0], msg?: string) => { const e = store.dispatch(a); e ? toast(e) : msg && toast(msg, true); return !e; };
  const view = (l: Letter) => { setOpen(l.id); setConfirmDel(false); if (!l.read) act({ type: 'markLetter', by: user.id, letterId: l.id, read: true }); };
  if (cur) return <div className="paper read">
    <button className="sm back" onClick={() => setOpen(null)}>← กลับ</button>
    <div className="paper-to">จาก: <b>🕶️ ไม่ระบุชื่อ</b><span>{when(cur.at)}</span></div>
    <h4 className="paper-title">{cur.title}</h4>
    <p className="paper-body">{cur.detail}</p>
    <div className="row-btns">
      <button onClick={() => act({ type: 'markLetter', by: user.id, letterId: cur.id, kept: !cur.kept }, cur.kept ? 'ย้ายกลับไปกล่องจดหมายแล้ว' : '📁 เก็บเข้าแฟ้มแล้ว')}>{cur.kept ? '📬 ย้ายกลับกล่อง' : '📁 เก็บเข้าแฟ้ม'}</button>
      {!cur.kept && <button onClick={() => { act({ type: 'markLetter', by: user.id, letterId: cur.id, read: false }); setOpen(null); }}>✉️ ทำเป็นยังไม่อ่าน</button>}
      {confirmDel ? <button className="danger" onClick={() => { if (act({ type: 'deleteLetter', by: user.id, letterId: cur.id }, 'ลบจดหมายแล้ว')) setOpen(null); }}>ยืนยันลบถาวร</button>
        : <button className="danger-o" onClick={() => setConfirmDel(true)}>🗑️ ลบ</button>}
    </div>
  </div>;
  return <>
    <p className="muted">ความคิดเห็นจากพนักงานแบบไม่ระบุชื่อ · เห็นได้เฉพาะ Manager · ระบบไม่รู้ว่าใครส่ง</p>
    <div className="chips"><button className={tab === 'inbox' ? 'on' : ''} onClick={() => setTab('inbox')}>📬 กล่องจดหมาย ({all.filter(l => !l.kept).length})</button><button className={tab === 'kept' ? 'on' : ''} onClick={() => setTab('kept')}>📁 แฟ้มที่เก็บไว้ ({all.filter(l => l.kept).length})</button></div>
    {list.length === 0 ? <p className="muted center">ยังไม่มีจดหมาย</p> : <ul className="env-list">{list.map(l => <li key={l.id} className={l.read ? '' : 'unread'} onClick={() => view(l)}>
      <span className="env-ic">{l.read ? '📭' : '💌'}</span><span className="env-txt"><b>{l.title}</b><small>{l.detail.slice(0, 60)}{l.detail.length > 60 ? '…' : ''}</small></span><small className="env-at">{when(l.at)}</small></li>)}</ul>}
  </>;
}

// ---------- 🐞 bug reports / suggestions ----------
function StatusLine({ r }: { r: Report }) {
  const steps: Report['status'][] = r.status === 'rejected' ? ['new', 'rejected'] : ['new', 'accepted', 'fixed'];
  const reached = (st: Report['status']) => st === 'new' || st === r.status || (st === 'accepted' && r.status === 'fixed');
  return <div className="st-line">{steps.map(st => <span key={st} className={(reached(st) ? 'on ' : '') + st}>{STATUS_TH[st]}</span>)}</div>;
}
function ReportCard({ r, showName, children }: { r: Report; showName?: boolean; children?: React.ReactNode }) {
  const s = useGame();
  return <li className={'rep ' + r.status}>
    <div className="rep-head"><span className="kind">{KIND_TH[r.kind]}</span><b>{r.title}</b>{r.coins ? <span className="coin">+{r.coins}🪙</span> : null}</div>
    <small className="muted">{showName ? <>โดย <b>{userById(s, r.userId)?.gameName ?? '(ออกจากเกมแล้ว)'}</b> · </> : null}{when(r.at)}</small>
    <p className="rep-body">{r.detail}</p>
    <StatusLine r={r} />
    {r.status === 'rejected' && r.note && <div className="rep-note bad">เหตุผล: {r.note}</div>}
    {r.status !== 'rejected' && r.note && <div className="rep-note">Manager: {r.note}</div>}
    {r.fixNote && <div className="rep-note good">🛠️ {r.fixNote}</div>}
    {children}
  </li>;
}

function ReportBox({ user, toast }: { user: User; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const isMgr = user.role === 'manager';
  const [tab, setTab] = useState<'new' | 'mine' | 'all' | 'judge' | 'fix'>(isMgr ? 'judge' : 'new');
  const reports = [...(s.reports ?? [])].sort((a, b) => b.at.localeCompare(a.at));
  const mine = reports.filter(r => r.userId === user.id);
  useEffect(() => { if (tab === 'mine') markSeen(user.id, s.reports); }, [tab, s.reports, user.id]);
  const waiting = reports.filter(r => r.status === 'new'); const toFix = reports.filter(r => r.status === 'accepted');
  const upd = useMailCounts(user.id).report;
  return <>
    <div className="chips">
      {isMgr ? <>
        <button className={tab === 'judge' ? 'on' : ''} onClick={() => setTab('judge')}>🗂️ รอตัดสิน ({waiting.length})</button>
        <button className={tab === 'fix' ? 'on' : ''} onClick={() => setTab('fix')}>🛠️ รอแก้ไข ({toFix.length})</button>
      </> : <>
        <button className={tab === 'new' ? 'on' : ''} onClick={() => setTab('new')}>✍️ แจ้งเรื่องใหม่</button>
        <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>📋 ของฉัน ({mine.length}){upd > 0 && <b className="dot" />}</button>
      </>}
      <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>🌐 ทั้งหมด ({reports.length})</button>
    </div>
    {tab === 'new' && <ReportForm user={user} toast={toast} onSent={() => setTab('mine')} />}
    {tab === 'mine' && (mine.length === 0 ? <p className="muted center">ยังไม่เคยแจ้ง ลองแจ้ง Bug หรือไอเดียดูนะ</p> : <ul className="rep-list">{mine.map(r => <ReportCard key={r.id} r={r} />)}</ul>)}
    {tab === 'all' && <><p className="muted">ดูก่อนแจ้งได้ว่ามีคนแจ้งเรื่องเดียวกันแล้วหรือยัง</p>{reports.length === 0 ? <p className="muted center">ยังไม่มีรายการ</p> : <ul className="rep-list">{reports.map(r => <ReportCard key={r.id} r={r} showName />)}</ul>}</>}
    {tab === 'judge' && (waiting.length === 0 ? <p className="muted center">ไม่มีรายการรอตัดสิน 🎉</p> : <ul className="rep-list">{waiting.map(r => <ReportCard key={r.id} r={r} showName><Judge user={user} r={r} toast={toast} /></ReportCard>)}</ul>)}
    {tab === 'fix' && (toFix.length === 0 ? <p className="muted center">ไม่มีรายการรอแก้ไข</p> : <ul className="rep-list">{toFix.map(r => <ReportCard key={r.id} r={r} showName><FixIt user={user} r={r} toast={toast} /></ReportCard>)}</ul>)}
  </>;
}

function ReportForm({ user, toast, onSent }: { user: User; toast: (t: string, g?: boolean) => void; onSent: () => void }) {
  const obs = user.role === 'observer';
  const store = useStore(); const [kind, setKind] = useState<ReportKind>('bug'); const [title, setTitle] = useState(''); const [detail, setDetail] = useState('');
  const send = () => {
    const e = store.dispatch({ type: 'sendReport', id: uid(), userId: user.id, kind, title, detail, at: nowIso() }); if (e) return toast(e);
    sfx('notify'); toast('ส่งถึง Manager แล้ว ติดตามสถานะได้ที่แท็บ "ของฉัน" 📋', true); setTitle(''); setDetail(''); onSent();
  };
  return <div className="rep-form">
    <div className="kind-pick">{(['bug', 'idea'] as ReportKind[]).map(k => <button key={k} className={kind === k ? 'on ' + k : k} onClick={() => setKind(k)}>{KIND_TH[k]}</button>)}</div>
    <label>หัวเรื่อง<input value={title} maxLength={FEEDBACK.titleMax} placeholder={kind === 'bug' ? 'เช่น กดปุ่มทำแล้วแต่เหรียญไม่ขึ้น' : 'เช่น อยากให้มีโหมดมืดในบอร์ด'} onChange={e => setTitle(e.target.value)} /></label>
    <label>รายละเอียด<textarea rows={5} value={detail} maxLength={FEEDBACK.detailMax} placeholder={kind === 'bug' ? 'เกิดตอนไหน ทำอะไรก่อนเกิด ใช้มือถือหรือคอม' : 'อธิบายไอเดีย และช่วยให้เกมดีขึ้นอย่างไร'} onChange={e => setDetail(e.target.value)} /></label>
    {obs ? <div className="reward-box"><b>🙏 ทุกข้อเสนอแนะมีค่า</b><small className="muted">เมื่อ Manager รับเรื่อง คุณจะได้รับแจ้งผลและคำขอบคุณ (ผู้สังเกตการณ์ไม่ได้รับเหรียญ)</small></div> : <div className="reward-box"><b>🎁 รางวัลเมื่อ Manager รับเรื่อง</b>
      <ul>{(Object.keys(REWARD_TIERS) as RewardTier[]).map(t => <li key={t}><span>{REWARD_TIERS[t].th}</span><b>+{REWARD_TIERS[t].coins}🪙</b></li>)}</ul>
      <small className="muted">เหรียญเข้ากระเป๋าส่วนตัว ไม่มีผลกับอันดับ LM หรือคะแนนทีม</small></div>}
    <button className="primary big" disabled={!title.trim() || !detail.trim()} onClick={send}>📨 ส่งให้ Manager</button>
  </div>;
}

function Judge({ user, r, toast }: { user: User; r: Report; toast: (t: string, g?: boolean) => void }) {
  const obs = userById(useGame(), r.userId)?.role === 'observer'; // v0.33: thanks only, no coins
  const store = useStore(); const [tier, setTier] = useState<RewardTier | null>(r.kind === 'idea' ? 'idea' : null); const [note, setNote] = useState(''); const [mode, setMode] = useState<'accept' | 'reject'>('accept');
  const go = () => {
    const e = store.dispatch({ type: 'decideReport', by: user.id, reportId: r.id, accept: mode === 'accept', tier: obs ? undefined : tier ?? undefined, note, at: nowIso() }); if (e) return toast(e);
    sfx(mode === 'accept' ? 'award' : 'tap'); toast(mode === 'accept' && obs ? 'รับเรื่องแล้ว ส่งคำขอบคุณให้ผู้สังเกตการณ์' : mode === 'accept' ? `รับเรื่องแล้ว ให้รางวัล +${REWARD_TIERS[tier!].coins}🪙` : 'แจ้งผู้ส่งว่าไม่รับเรื่องแล้ว', true);
  };
  return <div className="judge">
    <div className="chips"><button className={mode === 'accept' ? 'on' : ''} onClick={() => setMode('accept')}>✅ รับเรื่อง</button><button className={mode === 'reject' ? 'on bad' : ''} onClick={() => setMode('reject')}>❌ ไม่รับ</button></div>
    {mode === 'accept' && obs && <small className="muted">👁 ผู้สังเกตการณ์: ส่งคำขอบคุณและแจ้งผล ไม่มีเหรียญ</small>}
    {mode === 'accept' && !obs && <div className="tiers">{(Object.keys(REWARD_TIERS) as RewardTier[]).map(t => <button key={t} className={tier === t ? 'on' : ''} onClick={() => setTier(t)}>{REWARD_TIERS[t].th}<b>+{REWARD_TIERS[t].coins}🪙</b></button>)}</div>}
    <input value={note} placeholder={mode === 'accept' ? 'ข้อความถึงผู้แจ้ง (ไม่บังคับ)' : 'เหตุผลที่ไม่รับ (ต้องใส่)'} onChange={e => setNote(e.target.value)} />
    <button className="primary" disabled={mode === 'accept' ? !obs && !tier : !note.trim()} onClick={go}>{mode === 'accept' ? `ยืนยันรับเรื่อง${tier && !obs ? ` · ให้ ${REWARD_TIERS[tier].coins}🪙` : ''}` : 'ยืนยันไม่รับ'}</button>
  </div>;
}

function FixIt({ user, r, toast }: { user: User; r: Report; toast: (t: string, g?: boolean) => void }) {
  const store = useStore(); const [note, setNote] = useState('');
  return <div className="judge">
    <input value={note} placeholder="แก้ไขอย่างไร / เวอร์ชันไหน (ไม่บังคับ)" onChange={e => setNote(e.target.value)} />
    <button className="primary" onClick={() => { const e = store.dispatch({ type: 'fixReport', by: user.id, reportId: r.id, note, at: nowIso() }); e ? toast(e) : toast('แจ้งผู้ส่งว่าแก้ไขแล้ว 🛠️', true); }}>🛠️ แจ้งว่าแก้ไขแล้ว</button>
  </div>;
}
