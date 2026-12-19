import { activeLms, DEPARTMENTS, deptById, DeptId, PROFIT_TARGET } from './catalog';

export interface QuizQ { id: string; q: string; choices: string[]; answer: number; explain: string }

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function shuffle<T>(arr: T[], seed: number) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) >>> 0; const j = seed % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function make(id: string, q: string, right: string, wrong: string[], explain: string, seed: number): QuizQ {
  const choices = shuffle([right, ...wrong.slice(0, 3)], seed); return { id, q, choices, answer: choices.indexOf(right), explain };
}

/** Static DDP / 4DX knowledge questions. */
const DDP_BANK: [string, string, string[], string][] = [
  ['WIG ย่อมาจากอะไร', 'Wildly Important Goal', ['Weekly Important Goal', 'Work In Group', 'Win In Game'], 'WIG = เป้าหมายที่สำคัญยิ่ง ที่ทีมโฟกัสให้สำเร็จ'],
  ['Lead Measure (LM) คืออะไร', 'สิ่งที่เราลงมือทำได้เองและส่งผลต่อ WIG', ['ผลลัพธ์ปลายทางที่วัดทีหลัง', 'รายงานประจำเดือน', 'คะแนนประเมินผลงานประจำปี'], 'LM ทำนายผลและอยู่ในการควบคุมของเรา ส่วน Lag คือผลลัพธ์'],
  ['ประชุม WIG ของเราจัดเมื่อไร', 'ทุกวันศุกร์ 16:00', ['ทุกวันจันทร์ 9:00', 'สิ้นเดือน', 'เมื่อมีปัญหา'], 'Cadence of Accountability: ประชุมสั้นๆ สม่ำเสมอทุกสัปดาห์'],
  ['ในประชุม WIG แต่ละคนควรพูดเรื่องอะไร', 'สัปดาห์ที่แล้วทำตามคำมั่นไหม + สัปดาห์นี้จะทำอะไร', ['ปัญหาส่วนตัว', 'งานประจำทั้งหมด', 'ไม่ต้องพูดอะไร'], 'รายงานคำมั่น ดูสกอร์บอร์ด และให้คำมั่นใหม่'],
  ['4DX มีกี่วินัย', '4 วินัย', ['3 วินัย', '5 วินัย', '7 วินัย'], 'โฟกัส WIG · ทำตาม LM · สกอร์บอร์ด · ประชุมสม่ำเสมอ'],
  ['สกอร์บอร์ดที่ดีควรเป็นแบบไหน', 'ดูปุ๊บรู้ทันทีว่าทีมชนะหรือแพ้', ['มีข้อมูลเยอะที่สุด', 'ดูได้เฉพาะหัวหน้า', 'อัปเดตปีละครั้ง'], 'สกอร์บอร์ดของผู้เล่น ต้องง่ายและเห็นชัด'],
  ['DDP ของเราอ้างอิงจากแนวคิดใด', '4 Disciplines of Execution (Franklin Covey)', ['Six Sigma', 'Kaizen 5S', 'OKR ของ Google'], 'DDP = Discipline Development Process ตาม 4DX'],
  ['ถ้าลืมทำ LM วันนี้ควรทำอย่างไร', 'ทำทันทีที่นึกได้ และตั้งเตือนตัวเองวันถัดไป', ['รอทำพร้อมกันวันศุกร์', 'ไม่ต้องทำแล้ว', 'ให้เพื่อนทำแทน'], 'ความต่อเนื่องสำคัญ ทำให้เกิดวินัยและแต้มต่อเนื่อง'],
  ['"GOOD" ของแผนกบนจอเวทีหมายถึงอะไร', 'วันนั้นทุกคนทำ LM ครบ และไม่มีเคสงาน', ['มีคนเข้าเกมเยอะ', 'ยอดขายสูง', 'หัวหน้าเข้าประชุม'], 'แผนกได้ GOOD เมื่อไม่มีใครพลาด LM รายวัน และไม่มีเคสงานจริงในวันนั้น'],
  ['ช่วงเวลากิจกรรม DDP FY2027', 'ธ.ค. 2026 – ก.ย. 2027', ['ม.ค. – ธ.ค. 2027', 'ทั้งปีไม่มีกำหนด', 'เฉพาะไตรมาสแรก'], 'เล่นต่อเนื่อง 10 เดือน'],
];

/** GOOD/BAD rules — asked in every monthly special quiz so everyone remembers them. */
const RULE_BANK: [string, string, string[], string][] = [
  ['แผนกจะได้ 👎 BAD ในวันนั้นเมื่อไร', 'มีคนทำ LM รายวันไม่ครบ หรือมีเคสงานจริงที่บันทึกไว้', ['มีคนเข้าเกมไม่ถึง 15 นาที', 'ไม่มีใครส่งอีโมจิ', 'หัวหน้าไม่ได้อ่านบอร์ด'], 'BAD = มีคนพลาด LM รายวัน หรือมีเคสงาน (เช่น Run Order error)'],
  ['พนักงานคนหนึ่งได้ 👍 GOOD ในวันนั้นเมื่อไร', 'ทำ LM รายวันที่ตัวเองเลือกไว้ครบทุกข้อ', ['ทำ LM ข้อเดียวก็พอ', 'เข้าเกมก่อน 8 โมง', 'ได้เหรียญเกิน 100'], 'GOOD รายคน = LM รายวันที่เลือกไว้ครบทุกข้อในวันนั้น'],
  ['บันทึกเคสงานพร้อมแนวทางแก้ จะเกิดอะไรขึ้น', 'ได้ +5 เหรียญ และไม่ถูกลงโทษ แม้วันนั้นแผนกเป็น BAD', ['ถูกหักคะแนน', 'แผนกได้ GOOD ทันที', 'ต้องรอ Manager อนุมัติก่อน'], 'กล้าบอกเคส = ทีมเรียนรู้ร่วมกัน ไม่มีการลงโทษคนบันทึก'],
  ['พนักงานที่ต้องเข้ากะตอนประชุมศุกร์ นับอย่างไร', 'หัวหน้าแจ้งเข้ากะภายในวันประชุม แล้วนับว่าเข้าประชุม', ['นับว่าขาดประชุม', 'ต้องลาพักร้อน', 'ไม่ต้องทำอะไร ระบบรู้เอง'], 'คนเข้ากะไปยืนที่โซนคลัง HAVI และนับว่าเข้าประชุม'],
];
export const RULE_QUESTIONS = RULE_BANK.length;

/** One quick question per person per day (DDP knowledge + their department's data). */
export const dailyQuiz = (userId: string, deptId: DeptId, day: string): QuizQ => quizFor(hash(`${userId}|${day}`), deptId);
/** v0.30 (Dew 2026-12-19): bonus question after winning a duel — about the beaten player's team or DDP rules. */
export const duelQuiz = (duelId: string, deptId: DeptId): QuizQ => quizFor(hash(`duel|${duelId}`), deptId);
function quizFor(seed: number, deptId: DeptId): QuizQ {
  const d = deptById(deptId); const kind = seed % 4;
  if (kind === 0) {
    const others = DEPARTMENTS.filter(x => x.id !== d.id).map(x => x.wig.titleTh);
    return make(`wig-${d.id}`, `WIG ของแผนก ${d.nameTh} คืออะไร`, d.wig.titleTh, others, `${d.wig.titleTh} จาก ${d.wig.from} → ${d.wig.to} ${d.wig.unit}`, seed);
  }
  if (kind === 1) {
    const mine = activeLms(d.id); const lm = mine[seed % mine.length];
    const others = activeLms().filter(l => l.deptId !== d.id).map(l => l.titleTh); const pick = shuffle(others, seed).slice(0, 3);
    return make(`lm-${lm.id}`, `ข้อใดเป็น LM ของแผนก ${d.nameTh}`, lm.titleTh, pick, `${lm.code}: ${lm.titleTh}`, seed);
  }
  if (kind === 2) {
    const t = `${d.wig.to} ${d.wig.unit}`;
    const wrong = [`${d.wig.from} ${d.wig.unit}`, `${+(d.wig.to * 1.1).toFixed(2)} ${d.wig.unit}`, `${+(d.wig.from * 1.2).toFixed(2)} ${d.wig.unit}`];
    return make(`target-${d.id}`, `เป้าหมาย WIG ของแผนก ${d.nameTh} ภายใน ก.ย. 2027 คือเท่าไร`, t, wrong, `${d.wig.titleTh}: ${d.wig.from} → ${t}`, seed);
  }
  const bank = [...DDP_BANK, ...RULE_BANK]; const [q, right, wrong, explain] = bank[seed % bank.length];
  return make(`ddp-${seed % bank.length}`, q, right, wrong, explain, seed);
}

/** Monthly special quiz: 5 DDP questions (same for everyone in that month). */
export function specialQuiz(month: string): QuizQ[] {
  const seed = hash(month);
  const rules = shuffle(RULE_BANK.map((_, i) => i), seed).slice(0, 2).map(i => { const [q, r, w, e] = RULE_BANK[i]; return make(`rule-${i}`, q, r, w, e, seed + 50 + i); });
  const order = shuffle(DDP_BANK.map((_, i) => i), seed).slice(0, 2);
  const qs = [...rules, ...order.map(i => { const [q, r, w, e] = DDP_BANK[i]; return make(`sp-${i}`, q, r, w, e, seed + i); })];
  qs.push(make('sp-profit', 'เป้ากำไรรวมของบริษัท FY2027 คือเท่าไร', `${PROFIT_TARGET / 1e6} ล้านบาท`, ['33 ล้านบาท', '50 ล้านบาท', '100 ล้านบาท'], 'หอคอยกลางเมืองคือเป้ากำไร 80 ล้านบาท', seed + 9));
  return qs;
}

/** Where the secret character hides this month (one of several fixed spots in the city). */
export const HIDING_SPOTS: { pos: [number, number, number]; hintTh: string }[] = [
  { pos: [-3.2, 0.1, -16.5], hintTh: 'แอบอยู่หลังหอคอยกำไร' },
  { pos: [2.8, 12.35, -3.1], hintTh: 'นั่งอยู่บนหลังคาป้ายบิลบอร์ด' },
  { pos: [-22.5, 0.1, 2.2], hintTh: 'เดินเล่นอยู่ริมถนนฝั่งซ้ายสุด' },
  { pos: [22.5, 0.1, -12.5], hintTh: 'หลบอยู่มุมขวาด้านหลังเมือง' },
  { pos: [8.2, 0.1, 18.5], hintTh: 'ยืนดูการประชุมอยู่ห่างๆ ขวาล่าง' },
  { pos: [-6.6, 0.1, -12], hintTh: 'ซ่อนตัวใกล้โซนทีมด้านหลังซ้าย' },
];
export const hidingSpot = (month: string) => HIDING_SPOTS[hash(month) % HIDING_SPOTS.length];
