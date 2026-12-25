import { useState } from 'react';
import { deptById, minLmsFor, PET_LEVEL, PETS } from '../game/catalog';
import { newsItems, dailyOf, GameState, lmDoneNow, PLAYER_LEVELS, REWARD, specialOf, User, XP } from '../game/economy';
import { dailyQuiz, hidingSpot, specialQuiz } from '../game/quiz';
import { bkkDateKey } from '../game/time';
import { fmt, nowIso } from './hooks';

/** Today's checklist: the 4 things that give full points every day. */
export function dailyItems(s: GameState, user: User, now: Date) {
  const day = bkkDateKey(now); const rec = dailyOf(s, user.id, day);
  const daily = user.activeLmIds.filter(id => lmDoneNow(s, user.id, id, now)).length;
  return [
    { id: 'lm', icon: '🎯', label: 'ทำ LM ของตัวเอง', done: daily >= user.activeLmIds.length && user.activeLmIds.length > 0, detail: `${daily}/${user.activeLmIds.length}` },
    { id: 'board', icon: '📊', label: 'เปิดอ่านบอร์ด', done: !!rec.board, detail: rec.board ? 'อ่านแล้ว' : `+${REWARD.boardRead}🪙` },
    { id: 'quiz', icon: '❓', label: 'คำถามประจำวัน', done: !!rec.quiz, detail: rec.quiz === 'right' ? 'ตอบถูก' : rec.quiz ? 'ตอบแล้ว' : `+${REWARD.quizRight}🪙` },
    { id: 'play', icon: '⏱️', label: `อยู่ในเกม ${REWARD.playMinutes} นาที`, done: (rec.minutes ?? 0) >= REWARD.playMinutes, detail: `${Math.min(rec.minutes ?? 0, REWARD.playMinutes)}/${REWARD.playMinutes}` },
    ...(newsItems(s, now).length ? [{ id: 'news', icon: '📡', label: 'อ่านประกาศครบ', done: !!rec.newsAll, detail: rec.newsAll ? 'อ่านครบแล้ว' : `${(rec.news ?? []).filter(id => newsItems(s, now).some(n => n.id === id)).length}/${newsItems(s, now).length} · +${REWARD.readAllNews}🪙` }] : []),
  ];
}

export function DailyChips({ s, user, now, onOpen }: { s: GameState; user: User; now: Date; onOpen: (id: string) => void }) {
  const items = dailyItems(s, user, now); const n = items.filter(i => i.done).length;
  return <div className="daily">
    <div className="daily-head"><b>📋 ภารกิจประจำวัน {n}/{items.length}</b><button className="sm" onClick={() => onOpen('guide')}>📖 คู่มือ</button></div>
    <div className="daily-chips">{items.filter(i => i.id !== 'lm').map(i => <button key={i.id} className={i.done ? 'ok' : ''} onClick={() => onOpen(i.id)}>{i.done ? '✅' : i.icon} {i.label}<small>{i.detail}</small></button>)}</div>
  </div>;
}

export function QuizSheet({ s, user, now, onAnswer, onClose }: { s: GameState; user: User; now: Date; onAnswer: (choice: number) => string | undefined; onClose: () => void }) {
  const day = bkkDateKey(now); const q = dailyQuiz(user.id, user.deptId, day); const rec = dailyOf(s, user.id, day);
  const [picked, setPicked] = useState<number | null>(null); const answered = !!rec.quiz || picked != null;
  return <aside className="sheet">
    <div className="sheet-head"><h3>❓ คำถามประจำวัน</h3><button className="x" onClick={onClose}>✕</button></div>
    <p className="quiz-q">{q.q}</p>
    <div className="quiz-choices">{q.choices.map((c, i) => <button key={i} disabled={answered} className={answered ? (i === q.answer ? 'right' : i === picked ? 'wrong' : '') : ''}
      onClick={() => { const e = onAnswer(i); if (!e) setPicked(i); }}>{c}</button>)}</div>
    {answered && <p className={'quiz-result ' + ((picked ?? -1) === q.answer || rec.quiz === 'right' ? 'ok' : '')}>{(picked ?? -1) === q.answer || rec.quiz === 'right' ? `ถูกต้อง! +${REWARD.quizRight}🪙 +${REWARD.quizRightBricks}🧱` : `ยังไม่ถูก ได้ +${REWARD.quizWrong}🪙 ไว้ลองใหม่พรุ่งนี้`} · 💡 {q.explain}</p>}
    <small className="muted">วันละ 1 ข้อ ใช้เวลาไม่ถึงนาที ช่วยให้รู้จัก WIG/LM ของแผนกและวิธีเล่น DDP</small>
  </aside>;
}

export function SpecialSheet({ s, user, now, onDone, onClose }: { s: GameState; user: User; now: Date; onDone: (answers?: number[]) => string | undefined; onClose: () => void }) {
  const sp = specialOf(s, now); const [ans, setAns] = useState<number[]>([]); const [res, setRes] = useState<string>('');
  if (!sp) return null; const done = sp.done[user.id];
  const qs = sp.kind === 'quiz' ? specialQuiz(sp.month) : [];
  return <aside className="sheet tall">
    <div className="sheet-head"><h3>🎯 กิจกรรมพิเศษประจำเดือน</h3><button className="x" onClick={onClose}>✕</button></div>
    <p className="muted">รางวัลเต็ม 🪙{sp.coins} 🧱{sp.bricks} · ทำได้ 1 ครั้งต่อเดือน · ร่วมแล้ว {Object.keys(sp.done).length} คน</p>
    {done != null ? <p className="quiz-result ok">คุณร่วมกิจกรรมเดือนนี้แล้ว {sp.kind === 'quiz' ? `ได้ ${done}/5 ข้อ` : 'เจอตัวละครลับแล้ว 🎉'}</p>
      : sp.kind === 'hunt' ? <>
        <p className="quiz-q">🔍 หา "น้องพาเลททอง" ที่ซ่อนอยู่ในเมือง แล้วแตะที่ตัวเลย!</p>
        <p>💡 คำใบ้: <b>{hidingSpot(sp.month).hintTh}</b></p>
        <small className="muted">ลากเพื่อหมุนกล้อง ซูมเข้าออกได้ ตัวละครลับจะส่องแสงวิบวับเล็กๆ</small>
      </> : <>
        {qs.map((q, qi) => <div key={q.id} className="sp-q"><p className="quiz-q">{qi + 1}. {q.q}</p>
          <div className="quiz-choices">{q.choices.map((c, i) => <button key={i} className={ans[qi] === i ? 'on' : ''} onClick={() => { const a = [...ans]; a[qi] = i; setAns(a); }}>{c}</button>)}</div></div>)}
        <button className="primary big" disabled={ans.filter(x => x != null).length < qs.length} onClick={() => { const e = onDone(ans); setRes(e ?? 'ส่งคำตอบแล้ว 🎉'); }}>ส่งคำตอบ</button>
        {res && <p className="quiz-result">{res}</p>}
      </>}
  </aside>;
}

/** v0.33: observers have no LM, coins or bricks, so they get their own short guide. */
function ObserverGuide({ onClose }: { onClose: () => void }) {
  return <aside className="sheet tall guide">
    <div className="sheet-head"><h3>📖 คู่มือผู้สังเกตการณ์</h3><button className="x" onClick={onClose}>✕</button></div>
    <h4>👁 ทำอะไรได้บ้าง</h4>
    <ul>
      <li><b>🎈 โซนฉัน</b> บอลลูนสังเกตการณ์ ด้านหลัง Thank-you Station · กด <b>🔭 ขึ้นบอลลูนชมเมือง</b> เพื่อดูเมืองจากมุมสูง</li>
      <li><b>📊 บอร์ด</b> ดูคะแนนแผนก GOOD/BAD และสรุปรายเดือน · <b>📡 ประกาศ</b> อ่านข่าวและกิจกรรม</li>
      <li>เข้าประชุมวันศุกร์ ส่งอีโมจิ แชท และแต่งตัวด้วยของฟรี</li>
      <li><b>💡 กล่องข้อเสนอแนะ</b> (ระบุชื่อ) ส่งไอเดียหรือแจ้งปัญหาในเกมได้ Manager จะแจ้งผลกลับ</li>
    </ul>
    <h4>🔒 สงวนไว้สำหรับพนักงาน</h4>
    <ul>
      <li>เหรียญ 🪙 และอิฐ 🧱 ทุกกรณี</li>
      <li>กล่องรับความคิดเห็นแบบไม่ระบุชื่อ</li>
    </ul>
  </aside>;
}

export function GuideSheet({ s, user, onClose }: { s: GameState; user: User; onClose: () => void }) {
  const min = minLmsFor(user.deptId, s.deptMinLms?.[user.deptId]); const head = s.deptHead?.[user.deptId];
  if (user.role === 'observer') return <ObserverGuide onClose={onClose} />;
  return <aside className="sheet tall guide">
    <div className="sheet-head"><h3>📖 คู่มือ HAVI Solution DDP City</h3><button className="x" onClick={onClose}>✕</button></div>
    <h4>📋 ภารกิจประจำวัน (ทำครบ = ได้คะแนนเต็มของวัน)</h4>
    <ol>
      <li><b>ทำ LM ของตัวเอง</b> กด "ทำแล้ว" ทุกข้อที่เลือกไว้ (แผนกคุณต้องเลือกอย่างน้อย {min} ข้อ · หัวหน้าแผนก{head ? ` ${s.users.find(u => u.id === head)?.gameName}` : ''} เป็นคนกำหนด) · ทำครบทุกข้อของตัวเอง = วันละ 20🪙 เท่ากันทุกคน (แบ่งตามจำนวนข้อ เช่น 2 ข้อได้ข้อละ 10, 4 ข้อได้ข้อละ 5) × ตัวคูณระดับทีม</li>
      <li><b>เปิดอ่านบอร์ด</b> กดปุ่ม 📊 บอร์ด ดูคะแนนแผนกและตัวเอง +{REWARD.boardRead}🪙</li>
      <li><b>คำถามประจำวัน</b> 1 ข้อเกี่ยวกับ DDP/WIG/LM ของแผนก ถูก +{REWARD.quizRight}🪙 +{REWARD.quizRightBricks}🧱 · ผิด +{REWARD.quizWrong}🪙</li>
      <li><b>อยู่ในเกมครบ {REWARD.playMinutes} นาที/วัน</b> นับเฉพาะตอนเปิดหน้าเกม +{REWARD.playCoins}🪙 +{REWARD.playBricks}🧱 (เข้าคะแนนทีมด้วย)</li>
    </ol>
    <h4>👍 กติกา GOOD / 👎 BAD บนจอเวที</h4>
    <ul>
      <li><b>รายคน GOOD</b> = วันนั้นทำ LM รายวันที่ตัวเองเลือกไว้ <b>ครบทุกข้อ</b> · ไม่ครบ = BAD · วันนี้ที่ยังไม่ครบแสดงเป็น "วันนี้" จนกว่าจะหมดวัน</li>
      <li><b>แผนก GOOD</b> = ไม่มีใครพลาด LM รายวัน <b>และ</b> ไม่มีเคสงานจริงในวันนั้น · มีอย่างใดอย่างหนึ่ง = <b>BAD</b></li>
      <li>เคสงาน (เช่น Run Order error) พนักงานบันทึกเองในหน้าโซนทีม พร้อมแนวทางแก้ ได้ +{REWARD.caseReport}🪙 คนบันทึกไม่ถูกลงโทษ</li>
      <li>ป้ายสรุปด้านบนเวที = ตลอดกิจกรรม: % เข้าประชุม · % ทำ LM · วัน GOOD/BAD · ความสำเร็จ WIG ของแต่ละแผนก</li>
      <li>กฎนี้จะถูกถามในคำถามพิเศษประจำเดือนทุกครั้ง 😉</li>
    </ul>
    <h4>🏭 เข้ากะตอนประชุม</h4>
    <p>ถ้าวันศุกร์ต้องเข้ากะ หัวหน้าแผนกแจ้ง "เข้ากะ" ในหน้าโซนทีมได้ภายในวันประชุม · ระบบนับว่าเข้าประชุม (+{REWARD.meeting.shift}🪙 +{REWARD.meetingBricks}🧱) และตัวละครไปยืนที่โซนคลัง HAVI หน้าบ้านทีม Inventory</p>
    <h4>📡 บอร์ดประกาศ</h4>
    <p>แตะบอร์ดประกาศที่ลานกลาง (หรือแถบแจ้งเตือน) อ่านทุกหัวข้อ: รางวัลประจำเดือน · กิจกรรมพิเศษ · ประกาศทั่วไป · มี ❗ หมุนรอบบอร์ดจนกว่าจะอ่านครบ · อ่านครบทุกวัน +{REWARD.readAllNews}🪙</p>
    <h4>📅 ประจำสัปดาห์</h4>
    <ul>
      <li>LM รายสัปดาห์ นับเป็น 1 ช่องต่อสัปดาห์ในสัดส่วนเดียวกัน · ทำก่อนศุกร์ 16:00 ได้เต็ม หลังจากนั้นได้ 2/3</li>
      <li>เข้าประชุม WIG ศุกร์ 16:00 ที่ลานกลาง ก่อนเวลา +{REWARD.meeting.early} · ตรงเวลา +{REWARD.meeting.on_time} · สาย +{REWARD.meeting.late} · ส่งอีโมจิ +{REWARD.reaction} (สูงสุด {REWARD.reactionCap})</li>
      <li>📅 วันทำงาน จ-ส · วันอาทิตย์เป็นวันพัก ไม่มี LM และภารกิจ (ยอดรวมต่อสัปดาห์เท่าเดิม เฉลี่ยให้ 6 วัน)</li>
      <li>ทำ LM ต่อเนื่องทุก 6 วันทำงาน (ครบ 1 สัปดาห์) โบนัส +{REWARD.dailyStreakBonus}🪙 · สะกิดเพื่อนแล้วเพื่อนทำครบ +{REWARD.helpFriend}🪙</li>
      <li>📌 <b>บันทึกเคสงาน</b> (เช่น Run Order error) พร้อมแนวทางแก้ +{REWARD.caseReport}🪙 · วันที่แผนกมีเคสจะเป็น 👎 BAD บนจอเวที แต่คนบันทึกไม่ถูกลงโทษ</li>
    </ul>
    <h4>⭐ เลเวลตัวละคร (30 Lv)</h4>
    <p>EXP มาจากภารกิจประจำวัน: LM {XP.lmWeek} EXP/สัปดาห์ (แบ่งตามจำนวน LM ที่เลือก จึงยุติธรรมทุกคน) + อ่านบอร์ด {XP.board} + คำถาม {XP.quizRight} + อยู่ในเกม 15 นาที {XP.play} + ประชุม {XP.meeting.early}/{XP.meeting.on_time}/{XP.meeting.late} + กิจกรรมพิเศษ {XP.special} + รางวัลประจำเดือน {XP.award}. ใช้เหรียญซื้อของ EXP ไม่ลด · เลเวลปลดล็อกชุดแต่งตัวใหม่ทีละขั้น · Lv16–30 ใช้เลเวลละ 500 EXP เท่ากัน</p>
    <p className="muted">EXP สะสมที่ต้องใช้: {PLAYER_LEVELS.map((x, i) => `Lv${i + 1} ${fmt(x)}`).join(' · ')}</p>
    <p>ทำครบทุกวันได้ราว 340 EXP/สัปดาห์ ถึง Lv15 ในประมาณ 4 เดือน และ Lv30 ราวปลาย ส.ค. 2570 · ถึง Lv{PET_LEVEL} ซื้อสัตว์เลี้ยงได้ {PETS.length} แบบ ราคา {Math.min(...PETS.map(p => p.price))}–{Math.max(...PETS.map(p => p.price))}🪙 ตัวที่ซื้อแล้วเก็บไว้สลับได้ฟรี (ใครมีสัตว์เลี้ยงอยู่ก่อนแล้วได้เก็บตัวเดิมฟรี)</p>
    <h4>🏡 ระดับทีม (80 Lv)</h4>
    <p>สมาชิกบริจาคเหรียญเข้ากองทุนทีม แล้วหัวหน้าแผนกกดอัปเลเวล ค่าอัปขั้นละ 80 + 5 × (Lv − 1) แต้มถึง Lv50 (รวม 9,800) แล้ว Lv50 ขึ้นไปขั้นละ 325 + 18 × (Lv − 49) (Lv50→80 อีก 18,120) · เพื่อความเท่าเทียม เหรียญบริจาคและอิฐที่สมาชิกหาได้คูณด้วย ขนาดทีมเฉลี่ย ÷ จำนวนคนในทีม ทีมที่ขยันเท่ากันจึงได้เท่ากันไม่ว่าคนมากหรือน้อย · ทุกคนบริจาคราว 30% ของเหรียญ ทีมถึง Lv50 ในราว 5 เดือน (บริจาคราว 50–60% ถึง Lv80 ราว ก.ค. 2570) · บ้านและโซนโตทุก 5 เลเวล โซนขยายเป็น 15×15 ที่ Lv61 · เหรียญ LM เพิ่ม 1% ต่อเลเวลทีม สูงสุด ×1.49 ที่ Lv50</p>
    <h4>🧱 อิฐทีม และ 🪙 เหรียญส่วนตัว</h4>
    <p>อิฐทีมใช้ซื้อของตกแต่งโซน ทุกคนในทีมซื้อได้ ขายคืนได้เต็มราคา และใช้ซื้อพลุในประชุม · เหรียญส่วนตัวใช้ซื้อชุด ของถือ ซื้อสัตว์เลี้ยง และบริจาคให้ทีม · ทำ LM ของตัวเองครบทั้งสัปดาห์ได้ 100 เหรียญ + 100 อิฐเท่ากันทุกแผนก (คูณโบนัสเลเวลทีม) LM ตามเหตุการณ์นับรวมในเพดานนี้ · 🟢 จุดเขียวข้างป้ายชื่อ = กำลังออนไลน์อยู่ในเกม</p>
    <h4>🎯 กิจกรรมพิเศษ & 📣 ประกาศประจำเดือน</h4>
    <p>เดือนละครั้ง Manager เปิดกิจกรรมพิเศษ (ตอบคำถาม DDP 5 ข้อ หรือ หาตัวละครลับในเมือง) และประกาศรางวัลคนที่ 1 / ทีมยอดเยี่ยมบนป้ายประกาศที่ลานประชุม พร้อมคะแนนพิเศษ</p>
    <h4>🎄 ลูกเล่นตามเทศกาล</h4>
    <p>ช่วงคริสต์มาส ซานต้าบินผ่านฟ้าทุก 45 วินาที แตะให้โดนรับอิฐฟรีวันละครั้ง</p>
    <small className="muted">แผนก: {deptById(user.deptId).nameTh} · ทุกกติกาปรับได้ตามที่ Manager กำหนด</small>
  </aside>;
}
export const nowIsoFn = nowIso;
