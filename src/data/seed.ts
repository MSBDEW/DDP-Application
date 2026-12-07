import { lmById } from '../game/catalog';
import { Action, applyAction, emptyState, GameState } from '../game/economy';

const people: [string, string, string, 'solution' | 'admin' | 'asset' | 'inventory', string, string[]][] = [
  ['nok', 'นก', 'ใจดี', 'solution', 'f', ['sol-1','sol-2']], ['beam', 'บีม', 'สุขใส', 'solution', 'm', ['sol-1','sol-2']], ['ploy', 'พลอย', 'แสงทอง', 'solution', 'f', ['sol-2','sol-1']],
  ['ton', 'ต้น', 'มั่นคง', 'admin', 'm', ['adm-1','adm-2']], ['fah', 'ฟ้า', 'ใสสว่าง', 'admin', 'f', ['adm-2','adm-3']], ['golf', 'กอล์ฟ', 'ทองดี', 'admin', 'm', ['adm-3','adm-4']], ['mint', 'มิ้นท์', 'รักงาน', 'admin', 'f', ['adm-4','adm-1']],
  ['boss', 'บอส', 'ยอดเยี่ยม', 'asset', 'm', ['ast-1','ast-3']], ['joy', 'จอย', 'เป็นสุข', 'asset', 'f', ['ast-1','ast-3']], ['art', 'อาร์ต', 'ขยันยิ่ง', 'asset', 'n', ['ast-3','ast-1']],
  ['pim', 'พิม', 'แม่นยำ', 'inventory', 'f', ['inv-1','inv-2']], ['oat', 'โอ๊ต', 'ตรงเวลา', 'inventory', 'm', ['inv-2','inv-1']],
];
const skins = ['#f5d0b5', '#e8b996', '#d39b72', '#b97a52', '#8d5a3b'];

/** Demo city: manager "dew" (password 1234) + 12 demo players with a week of history. */
export function seedState(now: Date): GameState {
  const acts: Action[] = [
    { type: 'register', user: { id: 'dew', username: 'dew', passHash: '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4', firstName: 'ดิว', lastName: 'HAVI', gameName: 'Manager Dew', deptId: 'solution', role: 'manager', avatar: { body: 'm', hair: 2, skin: skins[1] } } },
  ];
  const hats = ['cap', undefined, 'helmet', undefined, 'beanie', undefined, 'helmet', undefined, 'cap', undefined, undefined, 'helmet'];
  people.forEach(([id, fn, ln, dept, body, lms], i) => {
    acts.push({ type: 'register', user: { id, username: id, passHash: '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4', firstName: fn, lastName: ln, gameName: fn, deptId: dept,
      avatar: { body, hair: i % 8, skin: skins[i % 5], hairColor: i % 6, eyes: i % 5, mouth: i % 5, facial: body === 'm' ? i % 5 : 0, hat: hats[i], face: i % 4 === 1 ? 'glasses' : undefined }, demo: true } });
    acts.push({ type: 'approveUser', by: 'dew', userId: id }, { type: 'setActiveLms', userId: id, lmIds: lms });
  });
  // history: last 8 calendar days, weekdays only, deterministic gaps
  for (let back = 16; back >= 1; back--) {
    const d = new Date(now.getTime() - back * 86400000); d.setUTCHours(3, 0, 0, 0);
    const wd = new Date(d.getTime() + 7 * 3600000).getUTCDay(); if (wd === 0 || wd === 6) continue;
    people.forEach(([id, , , , , lms], i) => lms.forEach((lm, j) => {
      const l = lmById(lm)!;
      if ((i * 7 + back * 3 + j * 2) % 5 === 0) return;
      if (l.cadenceTh?.startsWith('เมื่อมีงาน') && (back + i) % 3) return;
      acts.push({ type: 'logLm', userId: id, lmId: lm, at: d.toISOString(), value: l.kind === 'quantity' ? 1380 - back * 5 : undefined });
    }));
  }
  // past Friday meetings: most join early or on time, a few late
  for (let back = 16; back >= 1; back--) {
    const d = new Date(now.getTime() - back * 86400000); const wd = new Date(d.getTime() + 7 * 3600000).getUTCDay(); if (wd !== 5) continue;
    people.forEach(([id], i) => {
      if ((i + back) % 6 === 0) return;
      const t = new Date(d); t.setUTCHours(8, [50, 58, 3, 12][(i + back) % 4], 0, 0);
      acts.push({ type: 'joinMeeting', userId: id, at: t.toISOString() }, { type: 'leaveMeeting', userId: id });
    });
  }
  // a couple of players already show off fun costumes
  acts.push({ type: 'buyCosmetic', userId: 'boss', itemId: 'cone' }, { type: 'setAvatar', userId: 'boss', avatar: { body: 'm', hair: 7, skin: skins[2], eyes: 1, mouth: 1, facial: 1, hat: 'cone' } });
  acts.push({ type: 'buyCosmetic', userId: 'mint', itemId: 'sunglasses' }, { type: 'setAvatar', userId: 'mint', avatar: { body: 'f', hair: 2, skin: skins[1], hairColor: 4, eyes: 0, mouth: 0, face: 'sunglasses' } });
  acts.push({ type: 'createQuest', by: 'dew', quest: { id: 'q1', deptId: 'all', titleTh: 'ทำ LM ครบ 5 วันในสัปดาห์นี้', rewardCoins: 50, rewardBricks: 30, at: now.toISOString() } });
  acts.push({ type: 'createQuest', by: 'dew', quest: { id: 'q2', deptId: 'asset', titleTh: 'พาเลทเปล่าต่ำกว่า 1,350 สามวันติด', rewardCoins: 80, rewardBricks: 60, at: now.toISOString() } });
  acts.push({ type: 'reportIssue', issue: { id: 'iss1', userId: 'golf', title: 'RN จากคลังมาช้า ทำให้ตรวจไม่ทันก่อนส่งบัญชี', detail: 'เกิด 3 ครั้งในสัปดาห์', fix: 'ขอให้คลังส่ง RN ก่อน 14.00 น. ทุกวัน', at: now.toISOString() } });
  acts.push({ type: 'reportIssue', issue: { id: 'iss2', userId: 'joy', title: 'รถ Loscam มารับพาเลทไม่ตรงรอบ', detail: '', fix: 'นัดรอบรับคงที่ อังคาร/ศุกร์', at: now.toISOString() } });
  acts.push({ type: 'setHost', by: 'dew', hostId: 'fah', date: '' });
  acts.push({ type: 'nudge', from: 'beam', to: 'nok', at: now.toISOString() });
  // dept heads (assigned by the Manager) and this month's special activity
  ([['solution', 'ploy'], ['admin', 'fah'], ['asset', 'boss'], ['inventory', 'pim']] as const).forEach(([deptId, userId]) => acts.push({ type: 'setDeptHead', by: 'dew', deptId, userId }));
  const month = new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 7);
  acts.push({ type: 'startSpecial', by: 'dew', month, kind: 'hunt', coins: 50, bricks: 20, at: now.toISOString() });
  acts.push({ type: 'setActuals', by: 'dew', profit: 9_600_000, wig: { solution: 6.2, admin: 11, asset: 1420, inventory: 98.6 } });
  // a real work case so the stage board shows how a team case turns the day BAD
  for (let back = 1; back <= 5; back++) { const d = new Date(now.getTime() + 7 * 3600000 - back * 86400000); const wd = d.getUTCDay(); if (wd === 0 || wd === 6) continue;
    acts.push({ type: 'logCases', by: 'fah', deptId: 'admin', day: d.toISOString().slice(0, 10), n: 1, note: 'Run Order error: WMS ไม่ตรง SOA 1 รายการ', fix: 'เช็ก Plan Shipment ก่อนกด Runwave ทุกครั้ง', at: now.toISOString() }); break; }
  // shift duty for this week's meeting (marked by dept heads) + a general notice
  const fri = new Date(now.getTime() + 7 * 3600000); const wdn = fri.getUTCDay(); fri.setUTCDate(fri.getUTCDate() + (wdn === 6 ? 6 : wdn === 0 ? 5 : 5 - wdn));
  const friKey = fri.toISOString().slice(0, 10);
  acts.push({ type: 'markShift', by: 'boss', day: friKey, userId: 'art', on: true, at: now.toISOString() }, { type: 'markShift', by: 'pim', day: friKey, userId: 'oat', on: true, at: now.toISOString() });
  acts.push({ type: 'postNotice', by: 'dew', notice: { id: 'n1', title: 'ยินดีต้อนรับสู่ DDP FY2027 🎉', text: 'เป้าหมายปีนี้กำไร 80 ล้านบาท ทุกคนช่วยกันทำ LM ทุกวัน และเข้าประชุม WIG ทุกศุกร์ 16:00 นะครับ', at: now.toISOString() } });
  let s = emptyState();
  for (const a of acts) s = applyAction(s, a).state;
  // showcase: two teams already upgraded their zones and unlocked higher-tier decorations
  const deco = (deptId: 'admin' | 'inventory', decoId: string, by: string, i: number) => ({ id: `seed-${deptId}-${i}`, deptId, decoId, by, at: now.toISOString() });
  s = { ...s, deptLevel: { ...s.deptLevel, admin: 2, inventory: 3 },
    decorations: [...s.decorations,
      ...['tree', 'pallets', 'kiosk', 'bench'].map((d, i) => deco('admin', d, 'fah', i)),
      ...['fountain', 'neon', 'arch', 'solar', 'flowers', 'lamp'].map((d, i) => deco('inventory', d, 'pim', i))] };
  return s;
}
