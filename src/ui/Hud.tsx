import { sfx } from '../audio/sound';
import { useObsVariant } from './observerProposal';
import { bkkDateKey } from '../game/time';
import { session } from '../data/safeStorage';
import { lazy, Suspense, useEffect, useState , useRef} from 'react';
import { deptById, DEPARTMENTS, lmById, minLmsFor, PROFIT_TARGET, SEASON_START } from '../game/catalog';
import { canHost, engagement, PLAYER_MAX_LEVEL, whole } from '../game/economy';
import { Avatar, bricksOf, coinsOf, lmDoneNow, streakOf, User, playerLevel, nudgesFor, pendingDailyLms, specialOf, unreadNews, REWARD, LAUNCH_GIFT, giftOpen, giftEligible, giftClaimed } from '../game/economy';
import { DECORATIONS } from '../game/catalog';
import { DailyChips, dailyItems, GuideSheet, QuizSheet, SpecialSheet } from './DailyUI';
import { awardMonth, monthTh } from './ManagerPanel';
import { bkkWeekday } from '../game/time';
import { local } from '../data/safeStorage';
import { fmt, fmtInt, nowIso, selectDeco, stopPlacing, useGame, useNow, usePlacing, useSky, useStore } from './hooks';
import { SEASON_TH } from '../game/sky';
import type { View } from './App';
import { ZonePanel } from './ZonePanel';
import { MeetingPanel } from './MeetingPanel';
import { ManagerPanel } from './ManagerPanel';
import { DuelPanel, DuelQuizPop, useDuelUnread } from './DuelPanel';
import { eventReminder } from '../game/eventReminder';
import { MenuPanel } from './MenuPanel';
import { AvatarEditor, ownedOnly } from './AvatarEditor';
import { LmPicker } from './LmPicker';
import { BoardPage } from './BoardPage';
import { NewsCenter } from './NewsCenter';
import { DecorMode } from './DecorMode';
import { HeadPanel } from './HeadPanel';
import { ChatPanel, useChatUnread } from './ChatPanel';
import { MailboxPanel, useMailCounts } from './MailboxPanel';
import type { DeptId } from '../game/catalog';
import { CaseDetailHost } from './CaseDetail';

const AvatarPreview = lazy(() => import('./AvatarPreview').then(m => ({ default: m.AvatarPreview })));
type Sheet = null | 'zone' | 'head' | 'manager' | 'menu' | 'avatar' | 'lms' | 'quiz' | 'guide' | 'special' | 'news' | 'chat' | 'duel';
export const EMPTY_CLICK = 'ddp:empty-click';

export function Hud({ user, view, onView, onLogout }: { user: User; view: View; onView: (v: View) => void; onLogout: () => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(5000);
  const [sheet, setSheet] = useState<Sheet>(null);
  const mailCounts = useMailCounts(user.id);
  const chatUnread = useChatUnread(user.id, sheet === 'chat');
  const duelUnread = useDuelUnread(user.id, sheet === 'duel'); const [duelTarget, setDuelTarget] = useState<string | undefined>();
  const openDuel = (to?: string) => { setDuelTarget(to); setSheet('duel'); };
  // v0.20: when the host closes the meeting, everyone except the Manager is sent back to the city
  const kicked = view.kind === 'meeting' && !s.meeting.open && !s.inMeeting.includes(user.id) && user.role !== 'manager';
  useEffect(() => { if (kicked) { onView({ kind: 'city' }); window.dispatchEvent(new CustomEvent('ddp:toast', { detail: { text: 'ปิดประชุมแล้ว ขอบคุณที่เข้าร่วม 🙏 ดูอันดับประจำสัปดาห์ได้ที่บอร์ด', good: true } })); } }, [kicked]);
  const [toast, setToast] = useState<{ text: string; good?: boolean } | null>(null);
  // launch gift: claim automatically on entering the game during the window and celebrate with a popup
  const [gift, setGift] = useState<{ from: number; to: number; team: boolean } | null>(null);
  useEffect(() => {
    const tryClaim = () => {
      const st = store.getState(); const at = nowIso();
      if (document.visibilityState !== 'visible' || !giftOpen(at) || !giftEligible(st, user.id) || giftClaimed(st, user.id)) return;
      const from = playerLevel(st, user.id).level; const team = !st.gifts?.[LAUNCH_GIFT.id]?.depts[user.deptId];
      if (store.dispatch({ type: 'claimGift', userId: user.id, at })) return;
      sfx('award'); setGift({ from, to: playerLevel(store.getState(), user.id).level, team });
    };
    tryClaim(); const t = setInterval(tryClaim, 30000); document.addEventListener('visibilitychange', tryClaim);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tryClaim); };
  }, [user.id]);
  const [qty, setQty] = useState<Record<string, string>>({});
  const [draftAv, setDraftAv] = useState<Avatar>(user.avatar);
  const [draftLms, setDraftLms] = useState<string[]>(user.activeLmIds);
  const [board, setBoard] = useState(false); const [headDept, setHeadDept] = useState<DeptId>(user.deptId);
  const placing = usePlacing();
  // daily list: opening the board counts once a day
  useEffect(() => { if (board) store.dispatch({ type: 'readBoard', userId: user.id, at: nowIso() }); }, [board]);
  // presence: mark me as in the city when the game opens / comes back to the screen (Manager HQ lights up)
  useEffect(() => {
    const ping = () => { if (document.visibilityState === 'visible') store.dispatch({ type: 'seen', userId: user.id, at: nowIso() }); };
    ping(); document.addEventListener('visibilitychange', ping); return () => document.removeEventListener('visibilitychange', ping);
  }, [user.id]);
  // daily list: minutes in game (only while the page is visible)
  useEffect(() => {
    // seconds on screen add up across short visits (kept per user per day on this device), so reopening the app never loses time;
    // gaps over 15 s (screen off, app in background, throttled timer) are not counted
    let last = Date.now();
    const t = setInterval(() => {
      const nowMs = Date.now(); const dt = nowMs - last; last = nowMs;
      if (document.visibilityState !== 'visible' || dt > 15000) return;
      const key = `ddpcity.playAcc.${user.id}.${bkkDateKey(new Date())}`;
      let acc = Number(local.getItem(key) || 0) + dt;
      while (acc >= 60000) {
        acc -= 60000;
        const before = store.getState().ledger.length; store.dispatch({ type: 'playTick', userId: user.id, at: nowIso() });
        if (store.getState().ledger.length > before) { setToast({ text: '⏱️ อยู่ในเกมครบ 15 นาทีวันนี้ +10🪙 +5🧱 ให้ทีม', good: true }); setTimeout(() => setToast(null), 3000); }
      }
      local.setItem(key, String(acc));
    }, 5000);
    return () => clearInterval(t);
  }, [user.id]);
  useEffect(() => { const h = (e: Event) => { const d = (e as CustomEvent).detail; setToast(d); setTimeout(() => setToast(null), 3000); }; window.addEventListener('ddp:toast', h); return () => window.removeEventListener('ddp:toast', h); }, []);
  const [boardTab, setBoardTab] = useState<string | undefined>();
  useEffect(() => { const h = (e: Event) => { setBoardTab((e as CustomEvent).detail?.tab); setBoard(true); }; window.addEventListener('ddp:open-board', h); return () => window.removeEventListener('ddp:open-board', h); }, []);
  useEffect(() => { const h = () => onView({ kind: 'hq' }); window.addEventListener('ddp:goto-hq', h); return () => window.removeEventListener('ddp:goto-hq', h); }, [onView]);
  useEffect(() => { const h = () => setSheet('news'); window.addEventListener('ddp:open-news', h); return () => window.removeEventListener('ddp:open-news', h); }, []);
  const dept = deptById(user.deptId); const sky = useSky(now);
  const lms = user.activeLmIds.map(lmById).filter(Boolean) as NonNullable<ReturnType<typeof lmById>>[];
  const open = lms.filter(l => !lmDoneNow(s, user.id, l.id, now));
  const streak = streakOf(s, user.id, now); const pl = playerLevel(s, user.id);
  const show = (text: string, good?: boolean) => { sfx(good ? 'success' : 'notify'); setToast({ text, good }); setTimeout(() => setToast(null), 2600); };
  const lmReward = (f: string) => f === 'weekly' ? 'สูงสุด 15' : '10';

  // tap on empty city space closes whatever is open (zone view falls back to the city)
  useEffect(() => {
    const h = () => { if (view.kind === 'decor') return selectDeco(null); setSheet(cur => { if (cur) return null; if (view.kind === 'mail') onView({ kind: 'hq' }); else if (view.kind === 'zone' || view.kind === 'hq' || view.kind === 'thanks' || view.kind === 'observer' || view.kind === 'lookout') onView({ kind: 'city' }); return null; }); };
    window.addEventListener(EMPTY_CLICK, h); return () => window.removeEventListener(EMPTY_CLICK, h);
  }, [view, onView]);

  const bkkH = (now.getUTCHours() + 7) % 24; const wd = bkkWeekday(now);
  const remindLm = wd >= 1 && wd <= 6 && open.find(l => (l.frequency === 'daily' && bkkH >= 15) || (l.frequency === 'weekly' && wd === 5 && bkkH >= 13 && bkkH < 16));
  useEffect(() => {
    if (remindLm && typeof Notification !== 'undefined' && Notification.permission === 'granted' && !session.getItem('reminded' + now.toDateString())) {
      try { new Notification('HAVI DDP City', { body: `อย่าลืม ${remindLm.code}: ${remindLm.titleTh}` }); } catch {} session.setItem('reminded' + now.toDateString(), '1');
    }
  }, [remindLm]);

  function logLm(lmId: string) {
    const lm = lmById(lmId)!; const q = qty[lmId] ?? '';
    const value = lm.kind === 'quantity' ? Number(q) : undefined;
    if (lm.kind === 'quantity' && q === '') return show('กรอกจำนวน' + (lm.unit ?? ''));
    const err = store.dispatch({ type: 'logLm', userId: user.id, lmId, value, at: nowIso() });
    if (err) return show(err);
    setQty({ ...qty, [lmId]: '' }); { const last = store.getState().ledger.filter(e => e.userId === user.id).slice(-2); const got = last.filter(e => e.at === last[last.length - 1].at); show(`+${got.reduce((a, e) => a + e.coins, 0)} คะแนน  +${whole(got.reduce((a, e) => a + e.bricks, 0))} 🧱 ให้ทีม` + (got.length > 1 ? ' 🔥 โบนัสต่อเนื่อง!' : ''), true); }
  }
  const openAvatar = () => { setDraftAv(user.avatar); setSheet('avatar'); };
  const openLms = () => { if (user.lmSetBy) return show('🔒 หัวหน้าแผนกกำหนด LM ให้คุณแล้ว ถ้าอยากเปลี่ยนให้คุยกับหัวหน้า'); setDraftLms(user.activeLmIds); setSheet('lms'); };

  const obsV = useObsVariant(); // proposal 2026-12-25
  const isMgr = user.role === 'manager'; const isObs = user.role === 'observer';
  // reward sound whenever my coins go up (LM, quiz, special, award…)
  const myCoins = coinsOf(s, user.id); const lastCoins = useRef(myCoins);
  useEffect(() => { if (myCoins > lastCoins.current) sfx('coin'); lastCoins.current = myCoins; }, [myCoins]);
  // mission card can be folded (remembered on this device) so the city/zone stays visible on phones
  const [lmMin, setLmMin] = useState(() => local.getItem('ddpcity.lmMin') === '1');
  const toggleLm = () => setLmMin(v => { local.setItem('ddpcity.lmMin', v ? '0' : '1'); return !v; });
  // all LMs done → fold by itself (once, when it becomes done or on opening the game); tapping the pill opens it again
  const allDone = lms.length > 0 && open.length === 0;
  useEffect(() => { if (allDone) setLmMin(true); }, [allDone]);
  const dailyList = dailyItems(s, user, now); const dailyDone = { done: dailyList.filter(i => i.done).length, total: dailyList.length };

  if (view.kind === 'decor') return <>
    <DecorMode user={user} dept={view.dept} toast={show} onExit={() => { onView({ kind: 'zone', dept: view.dept }); setSheet('zone'); }} />
    {toast && <div className={'toast ' + (toast.good ? 'good' : '')}>{toast.text}</div>}
  </>;
  return (
    <>
      {gift && <div className="gift-pop" onClick={() => setGift(null)}><div className="gift-card" onClick={e => e.stopPropagation()}>
        <div className="gift-box">🎁</div>
        <h2>ของขวัญเปิดเกม!</h2>
        <p>ขอบคุณที่เข้าร่วม HAVI Solution DDP City ตั้งแต่วันแรก ๆ</p>
        <ul><li>⭐ เลเวล <b>Lv{gift.from} → Lv{gift.to}</b></li><li>🪙 เหรียญ <b>+{LAUNCH_GIFT.coins}</b></li><li>🧱 อิฐทีม {dept.nameTh} <b>+{LAUNCH_GIFT.teamBricks}</b>{gift.team ? '' : ' (เพื่อนร่วมทีมรับให้ทีมแล้ว)'}</li></ul>
        <button className="primary big" onClick={() => setGift(null)}>รับของขวัญ 🎉</button>
      </div></div>}
      <header className="topbar">
        <div className="who" onClick={openAvatar} title="แต่งตัวละคร">
          <div className="mini-av" style={{ borderColor: dept.color }}><Suspense fallback={null}><AvatarPreview avatar={user.avatar} color={dept.color} mini /></Suspense><span>✏️</span></div>
          <div><b>{user.gameName}</b><small>{isMgr ? '👑 Manager' : isObs ? '👁 ผู้สังเกตการณ์' : <>Lv {pl.level}/{PLAYER_MAX_LEVEL} · {dept.nameTh}{s.deptHead?.[user.deptId] === user.id ? ' · 👔 หัวหน้า' : ''}</>}</small>
            {!isMgr && !isObs && <i className="xp" title={pl.max ? 'Lv สูงสุด' : `EXP ${pl.into}/${pl.need}`}><i style={{ width: `${pl.max ? 100 : Math.round((pl.into / pl.need) * 100)}%`, background: dept.color }} /></i>}</div>
        </div>
        <div className="stats">
          {!isMgr && !isObs && <span title="Streak">🔥 {streak}</span>}
          {!isMgr && !isObs && <span title="เหรียญส่วนตัว">🪙 {fmt(coinsOf(s, user.id))}</span>}
          {!isObs && <span title="อิฐทีม">🧱 {fmtInt(bricksOf(s, user.deptId))}</span>}
        </div>
      </header>

      <div className={'profit-hero' + (view.kind === 'meeting' ? ' in-meeting' : '')}>
        <div><b>🎯 เป้ากำไร FY2027 · 80 ล้านบาท</b><em className="wx">{sky.preview ? '👁 พรีวิว ' : ''}{sky.isDay ? '☀️' : '🌙'} {SEASON_TH[sky.season]}</em><span>{s.profitActual == null ? 'รอข้อมูลผลกำไรจริง' : `${fmt(+(s.profitActual / 1e6).toFixed(1))} ล้าน · ${Math.round((s.profitActual / PROFIT_TARGET) * 100)}%`}</span></div>
        <div className="bar"><i style={{ width: Math.min(100, ((s.profitActual ?? 0) / PROFIT_TARGET) * 100) + '%' }} /></div>
      </div>

      {remindLm && view.kind !== 'meeting' && <div className="remind">⏰ {remindLm.frequency === 'weekly' ? 'อัปเดต LM รายสัปดาห์ก่อนประชุม 16.00 น.' : `อย่าลืมทำ ${remindLm.code} วันนี้`}</div>}

      {(() => {
        const sp = specialOf(s, now); const am = awardMonth(now); const day = +new Date(now.getTime() + 7 * 3600000).toISOString().slice(8, 10);
        const latest = [...(s.announcements ?? [])].sort((a, b) => b.at.localeCompare(a.at))[0];
        const minNeed = minLmsFor(user.deptId, s.deptMinLms?.[user.deptId]);
        if (placing || view.kind === 'meeting' || view.kind === 'hq' || view.kind === 'thanks' || view.kind === 'mail' || view.kind === 'observer' || view.kind === 'lookout') return null;
        const lmPending = (s.lmRequests ?? []).filter(r => r.status === 'pending').length;
        const pw = (s.pwResets ?? []).filter(r => r.status === 'pending').length;
        if (!isMgr && wd === 0) return <div className="banner">😴 วันอาทิตย์เป็นวันพัก ไม่ต้องทำ LM หรือภารกิจ เดินเล่นในเมืองได้ตามสบาย แล้วพบกันวันจันทร์</div>;
        if (isMgr && pw) return <button className="banner mgr" onClick={() => setSheet('manager')}>🔑 มีคำขอตั้งรหัสผ่านใหม่ {pw} รายการ → แตะเพื่อยืนยัน</button>;
        if (isMgr && lmPending) return <button className="banner mgr" onClick={() => setSheet('manager')}>📨 หัวหน้าแผนกขอเปลี่ยน LM {lmPending} รายการ → แตะเพื่ออนุมัติ</button>;
        if (isMgr && am >= SEASON_START.slice(0, 7) && !(s.announcements ?? []).some(a => a.month === am) && (day >= 24 || day <= 7))
          return <button className="banner mgr" onClick={() => setSheet('manager')}>📣 เตรียมประกาศรางวัลประจำเดือน {monthTh(am)} ก่อนเข้าประชุม → แตะเพื่อดูผู้ชนะที่ระบบแนะนำ</button>;
        if (isMgr) { const er = eventReminder(s, now, engagement(s, now, 14)); if (er.due)
          return <button className="banner mgr" onClick={() => setSheet('manager')}>🎉 ถึงเวลาสร้างกิจกรรมใหม่แล้ว{er.reason === 'gap' ? ` (ไม่มีกิจกรรมมา ${er.daysSince} วัน)` : ' (คนเข้าเกมลดลง)'} · คุยกับอีวี่เพื่อออกแบบ → แตะเพื่อดู</button>; }
        if (user.role === 'player' && !user.lmSetBy && user.activeLmIds.length < minNeed)
          return <button className="banner warn" onClick={openLms}>👔 หัวหน้าแผนกกำหนดให้เลือก LM อย่างน้อย {minNeed} ข้อ → แตะเพื่อเลือกเพิ่ม</button>;
        const unread = unreadNews(s, user.id, now);
        if (unread.length)
          return <button className="banner news-banner" onClick={() => setSheet('news')}>📡 ประกาศยังไม่ได้อ่าน {unread.length} เรื่อง: {unread[0].title}{unread.length > 1 ? ' …' : ''} → แตะเพื่ออ่าน {isObs && obsV ? '' : `(ครบ +${REWARD.readAllNews}🪙)`}</button>;
        if (sp && sp.done[user.id] == null && !(isObs && obsV))
          return <button className="banner special" onClick={() => setSheet('special')}>🎯 กิจกรรมพิเศษเดือนนี้: {sp.kind === 'hunt' ? 'หาตัวละครลับในเมือง 🔍' : 'ตอบคำถาม DDP 5 ข้อ ❓'} รับ 🪙{sp.coins} 🧱{sp.bricks}</button>;
        return null;
      })()}
      {placing && <div className="banner place">↔️ แตะช่องสีเขียวบนพื้นโซนเพื่อวาง {DECORATIONS.find(d => d.id === s.decorations.find(x => x.id === placing.instId)?.decoId)?.nameTh} <button className="sm" onClick={stopPlacing}>ยกเลิก</button></div>}

      {view.kind === 'meeting' ? (
        <MeetingPanel user={user} onLeave={() => { store.dispatch({ type: 'leaveMeeting', userId: user.id }); onView({ kind: 'city' }); }} toast={show} />
      ) : (
        <>
          {!isMgr && lms.length > 0 && sheet === null && view.kind !== 'mail' && (
            (lmMin || view.kind === 'hq') ? <button className={'lm-mini ' + (open.length === 0 ? 'done' : '')} onClick={view.kind === 'hq' ? () => { onView({ kind: 'city' }); if (lmMin) toggleLm(); } : toggleLm}>
              🎯 ภารกิจวันนี้ <b>{lms.length - open.length}/{lms.length}</b>{open.length === 0 ? ' ✅' : ''} · 📋 ประจำวัน <b>{dailyDone.done}/{dailyDone.total}</b><span className="chev">▲ ขยาย</span></button> :
            <section className={'lm-card ' + (open.length === 0 ? 'done' : '')}>
              <div className="lm-head"><b>ภารกิจวันนี้</b><span>{lms.length - open.length}/{lms.length} เสร็จ</span><button className="sm" onClick={openLms}>{user.lmSetBy ? '🔒 LM' : 'เลือก LM'}</button><button className="sm fold" onClick={toggleLm} title="ย่อ">▼ ย่อ</button></div>
              {pendingDailyLms(s, user.id, bkkDateKey(now)).length > 0 && nudgesFor(s, user.id, bkkDateKey(now)).length > 0 &&
                <div className="nudge-in">🔔 {[...new Set(nudgesFor(s, user.id, bkkDateKey(now)).map(n => s.users.find(u => u.id === n.from)?.gameName))].join(', ')} สะกิดคุณ: ทำ LM ให้ครบวันนี้ ทีมรออยู่นะ 💪</div>}
              {lms.map(lm => { const done = lmDoneNow(s, user.id, lm.id, now); return (
                <div key={lm.id} className={'lm-row ' + (done ? 'done' : '')}>
                  <span className="lm-title"><span className="tag" style={{ background: dept.color }}>{lm.code}</span> {lm.titleTh}</span>
                  {done ? <span className="done-msg">✅</span> : <span className="lm-act">
                    {lm.kind === 'quantity' && <input inputMode="numeric" placeholder={lm.unit} value={qty[lm.id] ?? ''} onChange={e => setQty({ ...qty, [lm.id]: e.target.value.replace(/[^\d]/g, '') })} />}
                    <button className="primary" onClick={() => logLm(lm.id)}>ทำแล้ว</button></span>}
                </div>); })}
              {open.length === 0 && <div className="done-msg">ครบทุก LM แล้ว เก่งมาก! 🎉</div>}
              <DailyChips s={s} user={user} now={now} onOpen={id => (id === 'board' ? setBoard(true) : id === 'play' ? show('เปิดหน้าเกมไว้ เวลานับอัตโนมัติ ⏱️') : setSheet(id as Sheet))} />
            </section>
          )}
          <nav className="dock">
            <button className={view.kind === 'city' ? 'on' : ''} onClick={() => { onView({ kind: 'city' }); setSheet(null); }}>🏙️<span>เมือง</span></button>
            {isObs && obsV && <button className={view.kind === 'observer' || view.kind === 'lookout' ? 'on' : ''} onClick={() => { onView({ kind: 'observer' }); setSheet(null); }}>{obsV === 'balloon' ? '🎈' : '🏡'}<span>โซนฉัน</span></button>}
            {isObs && obsV && <button className={sheet === 'news' ? 'on' : ''} onClick={() => setSheet('news')}>📡<span>ประกาศ</span></button>}
            {isObs ? <button onClick={() => { setBoard(true); setSheet(null); }}>📊<span>บอร์ด</span></button>
              : <button className={view.kind === 'zone' ? 'on' : ''} onClick={() => { onView({ kind: 'zone', dept: user.deptId }); setSheet('zone'); }}>🏗️<span>โซนทีม</span></button>}
            <button className={s.meeting.open || canHost(s, user.id) ? '' : 'locked'} onClick={() => { const e = store.dispatch({ type: 'joinMeeting', userId: user.id, at: nowIso() }); if (e) { show(e); return; } sfx('join'); onView({ kind: 'meeting' }); setSheet(null); }}>{s.meeting.open ? '🎤' : canHost(s, user.id) ? '🎤' : '🔒'}<span>{s.meeting.open ? 'ประชุม 🟢' : 'ประชุม'}</span></button>
            <button className={sheet === 'chat' ? 'on' : ''} onClick={() => setSheet(sheet === 'chat' ? null : 'chat')}>💬<span>แชท</span>{chatUnread > 0 && <b className="badge">{chatUnread > 9 ? '9+' : chatUnread}</b>}</button>
            {user.role === 'player' && <button className={sheet === 'duel' ? 'on' : ''} onClick={() => (sheet === 'duel' ? setSheet(null) : openDuel())}>⚔️<span>ดวล</span>{duelUnread > 0 && <b className="badge">{duelUnread > 9 ? '9+' : duelUnread}</b>}</button>}
            <button className={sheet === 'avatar' ? 'on' : ''} onClick={openAvatar}>🧑‍🎤<span>แต่งตัว</span></button>
            {isMgr && <button onClick={() => setSheet('manager')}>🛠️<span>Manager</span></button>}
            <button onClick={() => setSheet('menu')}>☰<span>เมนู</span></button>
          </nav>
        </>
      )}

      {view.kind === 'hq' && sheet === null && <div className="zone-pills mail-pills">
        <button className="mail-letter" onClick={() => onView({ kind: 'mail', box: 'letter' })}>{isObs && obsV ? '🔒' : '💬'} กล่องรับความคิดเห็น (ไม่ระบุชื่อ){mailCounts.letter > 0 && <b className="badge">{mailCounts.letter}</b>}</button>
        <button className="mail-report" onClick={() => onView({ kind: 'mail', box: 'report' })}>💡 ข้อเสนอแนะปรับปรุงกิจกรรม {isObs && obsV ? '' : '(มีรางวัล)'}{mailCounts.report > 0 && <b className="badge">{mailCounts.report}</b>}</button></div>}
      {(view.kind === 'observer' || view.kind === 'lookout') && sheet === null && <div className="zone-pills mail-pills">
        {view.kind === 'observer' ? <button className="hq-btn" onClick={() => onView({ kind: 'lookout' })}>🔭 {obsV === 'house' ? 'ชมเมืองมุมสูง' : 'ขึ้นบอลลูนชมเมือง'}</button> : <button className="hq-btn" onClick={() => onView({ kind: 'observer' })}>↩️ กลับโซน Observer</button>}</div>}
      {view.kind === 'mail' && <MailboxPanel user={user} box={view.box} onBox={b => onView({ kind: 'mail', box: b })} onClose={() => onView({ kind: 'hq' })} toast={show} />}
      {view.kind === 'zone' && sheet === 'zone' && <ZonePanel user={user} dept={view.dept} onClose={() => setSheet(null)} onSwitch={d => onView({ kind: 'zone', dept: d })} onDecor={() => { onView({ kind: 'decor', dept: view.dept }); setSheet(null); }} onHead={() => { setHeadDept(view.dept); setSheet('head'); }} onDuel={openDuel} toast={show} />}
      {view.kind === 'city' && sheet === null && (
        <div className="zone-pills"><button className="board-btn" onClick={() => setBoard(true)}>📊 บอร์ด</button><button className="hq-btn" onClick={() => { onView({ kind: 'hq' }); setSheet(null); }}>👑 HQ</button><button className="ty-btn" onClick={() => { onView({ kind: 'thanks' }); setSheet(null); }}>✈️ Thank-you</button>{obsV && <button className="hq-btn" onClick={() => { onView({ kind: 'observer' }); setSheet(null); }}>{obsV === 'balloon' ? '🎈' : '🏡'} Observer</button>}{DEPARTMENTS.map(d => <button key={d.id} style={{ borderColor: d.color }} onClick={() => { onView({ kind: 'zone', dept: d.id }); setSheet('zone'); }}>{d.nameTh}</button>)}</div>
      )}
      {sheet === 'avatar' && (
        <aside className="sheet tall">
          <div className="sheet-head"><h3>🧑‍🎤 แต่งตัวละคร</h3><button className="x" onClick={() => setSheet(null)}>✕</button></div>
          <AvatarEditor user={user} value={draftAv} onChange={setDraftAv} toast={show} />
          <button className="primary big" onClick={() => { const me = s.users.find(u => u.id === user.id) ?? user; const [av, cut] = ownedOnly(draftAv, me); const e = store.dispatch({ type: 'setAvatar', userId: user.id, avatar: av }); if (e) return show(e); setDraftAv(av); show(cut ? 'บันทึกแล้ว ✨ ของที่ลองแต่ยังไม่ได้ซื้อถูกถอดออก' : 'บันทึกลุคใหม่แล้ว ✨', true); setSheet(null); }}>บันทึกลุคนี้</button>
        </aside>
      )}
      {sheet === 'lms' && (
        <aside className="sheet tall">
          <div className="sheet-head"><h3>🎯 ภารกิจ (LM) ของฉัน</h3><button className="x" onClick={() => setSheet(null)}>✕</button></div>
          <LmPicker user={user} value={draftLms} onChange={setDraftLms} />
          <button className="primary big" disabled={draftLms.length < minLmsFor(user.deptId, s.deptMinLms?.[user.deptId])} onClick={() => { const e = store.dispatch({ type: 'setActiveLms', userId: user.id, lmIds: draftLms }); e ? show(e) : (show('อัปเดตภารกิจแล้ว', true), setSheet(null)); }}>บันทึกภารกิจ</button>
        </aside>
      )}
      {sheet === 'quiz' && <QuizSheet s={s} user={user} now={now} onClose={() => setSheet(null)} onAnswer={c => { const e = store.dispatch({ type: 'answerQuiz', userId: user.id, at: nowIso(), choice: c }); if (e) show(e); return e; }} />}
      {user.role === 'player' && <DuelQuizPop user={user} />}
      {sheet === 'duel' && <DuelPanel user={user} target={duelTarget} onClose={() => setSheet(null)} toast={show} />}
      {sheet === 'chat' && <ChatPanel user={user} onClose={() => setSheet(null)} toast={show} />}
      {sheet === 'news' && <NewsCenter user={user} onClose={() => setSheet(null)} onSpecial={() => setSheet('special')} toast={show} />}
      {sheet === 'guide' && <GuideSheet s={s} user={user} onClose={() => setSheet(null)} />}
      {sheet === 'special' && <SpecialSheet s={s} user={user} now={now} onClose={() => setSheet(null)} onDone={a => { const e = store.dispatch({ type: 'completeSpecial', userId: user.id, at: nowIso(), answers: a }); e ? show(e) : show('ส่งแล้ว ได้รางวัลกิจกรรมพิเศษ 🎉', true); return e; }} />}
      {sheet === 'manager' && <ManagerPanel user={user} onClose={() => setSheet(null)} onTeam={x => { setHeadDept(x); setSheet('head'); }} toast={show} />}
      {sheet === 'head' && <HeadPanel user={user} dept={headDept} onClose={() => setSheet(null)} toast={show} />}
      {sheet === 'menu' && <MenuPanel user={user} onClose={() => setSheet(null)} onLogout={onLogout} onAvatar={openAvatar} onLms={isMgr ? undefined : openLms} onGuide={() => setSheet('guide')} />}
      {board && <BoardPage key={boardTab ?? 'x'} me={user.id} initialTab={boardTab as any} onClose={() => { setBoard(false); setBoardTab(undefined); }} />}
      <CaseDetailHost />
      {toast && <div className={'toast ' + (toast.good ? 'good' : '')}>{toast.text}</div>}
    </>
  );
}
