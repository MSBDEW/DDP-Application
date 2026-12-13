export type DeptId = 'solution' | 'admin' | 'asset' | 'inventory';
export interface Department {
  id: DeptId; nameTh: string; nameEn: string; color: string; landmark: string;
  wig: { titleTh: string; from: number; to: number; unit: string; better: 'lower' | 'higher'; source: string };
}
export interface LeadMeasure {
  id: string; deptId: DeptId; code: string; titleTh: string;
  frequency: 'daily' | 'weekly' | 'event'; kind: 'check' | 'quantity'; unit?: string;
  /** Optional note on the real-world cadence. */
  cadenceTh?: string; retired?: boolean;
}

export const PROFIT_TARGET = 80_000_000;

export const DEPARTMENTS: Department[] = [
  { id: 'solution', nameTh: 'Solution', nameEn: 'Solution Department', color: '#22d3ee', landmark: 'Proposal Tower',
    wig: { titleTh: 'ลดเวลาส่ง Proposal ให้ลูกค้าทุกราย', from: 7, to: 5, unit: 'วัน', better: 'lower', source: 'App WIN' } },
  { id: 'admin', nameTh: 'System Admin', nameEn: 'System Admin', color: '#a78bfa', landmark: 'Control Center',
    wig: { titleTh: 'ลดข้อผิดพลาด Run Order WMS × SOA', from: 15, to: 5, unit: 'เคส', better: 'lower', source: 'Count sheet' } },
  { id: 'asset', nameTh: 'Assets Control', nameEn: 'Assets Control', color: '#fbbf24', landmark: 'Pallet Yard',
    wig: { titleTh: 'ลดพาเลทเปล่า Loscam ต่อวัน', from: 1500, to: 1350, unit: 'พาเลท', better: 'lower', source: 'ยอดนับสต็อก + PRS' } },
  { id: 'inventory', nameTh: 'Inventory & System', nameEn: 'Inventory & System', color: '#34d399', landmark: 'Smart Warehouse',
    wig: { titleTh: 'เพิ่ม Stock Accuracy', from: 98.0, to: 99.99, unit: '%', better: 'higher', source: 'KPI Stock Accuracy HAVI' } },
];

export const LMS: LeadMeasure[] = [
  { id: 'sol-1', deptId: 'solution', code: 'LM1', titleTh: 'ตรวจ To-do ใน App WIN', frequency: 'daily', kind: 'check' },
  { id: 'sol-2', deptId: 'solution', code: 'LM2', titleTh: 'อัปเดต Project ประจำสัปดาห์', frequency: 'weekly', kind: 'check' },
  { id: 'adm-1', deptId: 'admin', code: 'LM1', titleTh: 'ตรวจ Shipment Interface จาก E-POD ครบทุก Order', frequency: 'daily', kind: 'check' },
  { id: 'adm-2', deptId: 'admin', code: 'LM2', titleTh: 'ตรวจ Shipment Order ค้างในหน้า Plan Shipment', frequency: 'daily', kind: 'check' },
  { id: 'adm-3', deptId: 'admin', code: 'LM3', titleTh: 'ตรวจเอกสารรับสินค้า RN ก่อนส่งบัญชี', frequency: 'daily', kind: 'check' },
  { id: 'adm-4', deptId: 'admin', code: 'LM4', titleTh: 'ตรวจ Runwave เมื่อข้อมูล WMS ≠ SOA', frequency: 'daily', kind: 'check' },
  { id: 'ast-1', deptId: 'asset', code: 'LM1', titleTh: 'นับพาเลทเปล่า และคืน/โอนเมื่อเกิน 1,350', frequency: 'daily', kind: 'quantity', unit: 'พาเลท' },
  { id: 'ast-2', deptId: 'asset', code: 'LM2', titleTh: 'ส่งพาเลทให้บริษัทในเครือ / Loscam บางนา', frequency: 'event', kind: 'quantity', unit: 'พาเลท' },
  { id: 'ast-3', deptId: 'asset', code: 'LM3', titleTh: 'คัดแยกพาเลทชำรุดส่งซ่อม', frequency: 'event', kind: 'quantity', unit: 'พาเลท' },
  { id: 'inv-1', deptId: 'inventory', code: 'LM1', titleTh: 'ตรวจ Stock ระหว่าง SOA กับ WMS', frequency: 'daily', kind: 'check' },
  { id: 'inv-2', deptId: 'inventory', code: 'LM2', titleTh: 'ตรวจ Transaction ระหว่าง BMS กับ WMS', frequency: 'daily', kind: 'check' },
];

export const deptById = (id: DeptId) => DEPARTMENTS.find(d => d.id === id)!;
/** LMs approved by the Manager after a dept head's request (added / edited / retired) live in game state; the reducer and UI sync them here. */
let LM_CUSTOM: Record<string, LeadMeasure> = {};
export function setLmRegistry(c?: Record<string, LeadMeasure>) { LM_CUSTOM = c ?? {}; }
export const lmById = (id: string): LeadMeasure | undefined => LM_CUSTOM[id] ?? LMS.find(l => l.id === id);
const codeNo = (l: LeadMeasure) => Number(l.code.replace(/\D/g, '')) || 0;
/** Active (not retired) LMs, optionally for one department, in LM-code order. */
export function activeLms(deptId?: DeptId): LeadMeasure[] {
  const all = [...LMS.map(l => LM_CUSTOM[l.id] ?? l), ...Object.values(LM_CUSTOM).filter(c => !LMS.some(l => l.id === c.id))];
  return all.filter(l => !l.retired && (!deptId || l.deptId === deptId)).sort((a, b) => a.deptId.localeCompare(b.deptId) || codeNo(a) - codeNo(b));
}
export const nextLmCode = (deptId: DeptId) => `LM${Math.max(0, ...[...LMS.map(l => LM_CUSTOM[l.id] ?? l), ...Object.values(LM_CUSTOM)].filter(l => l.deptId === deptId).map(codeNo)) + 1}`;

export interface Decoration { id: string; nameTh: string; cost: number; emoji: string; tier: 'common' | 'rare' | 'landmark' | 'legend'; minLevel: number; added?: string; tree?: boolean }
/** Zone decorations unlock by TEAM level (1–50, v0.19); bought with team bricks by any member and placed on the zone grid. */
export const DECORATIONS: Decoration[] = ([
  { id: 'flowers', nameTh: 'แปลงดอกไม้', cost: 60, emoji: '🌷', tier: 'common', minLevel: 1 },
  { id: 'tree', nameTh: 'ต้นไม้', cost: 60, emoji: '🌳', tier: 'common', minLevel: 1 },
  { id: 'bench', nameTh: 'ม้านั่ง', cost: 60, emoji: '🪑', tier: 'common', minLevel: 1 },
  { id: 'cones', nameTh: 'ชุดกรวยจราจร', cost: 80, emoji: '🚧', tier: 'common', minLevel: 2, added: '0.19' },
  { id: 'picnic', nameTh: 'โต๊ะปิกนิกพักเที่ยง', cost: 100, emoji: '🧺', tier: 'common', minLevel: 3, added: '0.19' },
  { id: 'lamp', nameTh: 'เสาไฟนีออน', cost: 140, emoji: '💡', tier: 'common', minLevel: 5 },
  { id: 'flag', nameTh: 'ธงทีม', cost: 140, emoji: '🚩', tier: 'common', minLevel: 5 },
  { id: 'busstop', nameTh: 'ป้ายรถรับส่งพนักงาน', cost: 250, emoji: '🚏', tier: 'common', minLevel: 7, added: '0.19' },
  { id: 'pallets', nameTh: 'กองพาเลท', cost: 240, emoji: '📦', tier: 'common', minLevel: 10 },
  { id: 'kiosk', nameTh: 'ซุ้มกาแฟ', cost: 240, emoji: '☕', tier: 'common', minLevel: 10 },
  { id: 'racking', nameTh: 'ชั้นวางสินค้า (Racking)', cost: 390, emoji: '🗄️', tier: 'common', minLevel: 12, added: '0.19' },
  { id: 'forklift', nameTh: 'รถโฟล์คลิฟท์', cost: 340, emoji: '🚜', tier: 'rare', minLevel: 15 },
  { id: 'arch', nameTh: 'ซุ้มประตูดอกไม้', cost: 340, emoji: '🌸', tier: 'rare', minLevel: 15 },
  { id: 'greenhouse', nameTh: 'โรงเรือนต้นไม้', cost: 530, emoji: '🌿', tier: 'rare', minLevel: 17, added: '0.19' },
  { id: 'neon', nameTh: 'ป้ายนีออนทีม', cost: 440, emoji: '🔆', tier: 'rare', minLevel: 20 },
  { id: 'fountain', nameTh: 'น้ำพุ', cost: 620, emoji: '⛲', tier: 'rare', minLevel: 20 },
  { id: 'evcharger', nameTh: 'จุดชาร์จรถ EV', cost: 480, emoji: '🔌', tier: 'rare', minLevel: 22, added: '0.19' },
  { id: 'solar', nameTh: 'แผงโซลาร์', cost: 540, emoji: '🔋', tier: 'rare', minLevel: 25 },
  { id: 'gazebo', nameTh: 'ศาลาพักผ่อน', cost: 760, emoji: '🛖', tier: 'rare', minLevel: 25 },
  { id: 'container', nameTh: 'ตู้คอนเทนเนอร์ห้องเย็น', cost: 810, emoji: '🧊', tier: 'rare', minLevel: 27, added: '0.19' },
  { id: 'dock', nameTh: 'ประตูขนถ่ายสินค้า (Dock)', cost: 870, emoji: '🚪', tier: 'landmark', minLevel: 29, added: '0.19' },
  { id: 'drone', nameTh: 'ลานโดรน', cost: 900, emoji: '🛸', tier: 'landmark', minLevel: 30 },
  { id: 'truck', nameTh: 'รถบรรทุก HAVI', cost: 900, emoji: '🚚', tier: 'landmark', minLevel: 30 },
  { id: 'billboard', nameTh: 'ป้าย LED ยักษ์', cost: 950, emoji: '📺', tier: 'landmark', minLevel: 32, added: '0.19' },
  { id: 'statue', nameTh: 'รูปปั้นแชมป์', cost: 1040, emoji: '🗽', tier: 'landmark', minLevel: 35 },
  { id: 'windmill', nameTh: 'กังหันลม', cost: 1040, emoji: '🌬️', tier: 'landmark', minLevel: 35 },
  { id: 'conveyor', nameTh: 'สายพานลำเลียง', cost: 1090, emoji: '📦', tier: 'landmark', minLevel: 37, added: '0.19' },
  { id: 'balloon', nameTh: 'บอลลูนลมร้อน', cost: 1180, emoji: '🎈', tier: 'landmark', minLevel: 40 },
  { id: 'trophy', nameTh: 'ถ้วยทองยักษ์', cost: 1180, emoji: '🏆', tier: 'landmark', minLevel: 40 },
  { id: 'watertower', nameTh: 'หอเก็บน้ำทีม', cost: 1200, emoji: '🗼', tier: 'legend', minLevel: 41, added: '0.19' },
  { id: 'agv', nameTh: 'หุ่นยนต์ขนของ AGV', cost: 900, emoji: '🤖', tier: 'legend', minLevel: 43, added: '0.19' },
  { id: 'ferris', nameTh: 'ชิงช้าสวรรค์', cost: 1320, emoji: '🎡', tier: 'legend', minLevel: 45 },
  { id: 'rocket', nameTh: 'จรวด 80M', cost: 1320, emoji: '🚀', tier: 'legend', minLevel: 45 },
  { id: 'helipad', nameTh: 'ลานเฮลิคอปเตอร์', cost: 1370, emoji: '🚁', tier: 'legend', minLevel: 47, added: '0.19' },
  { id: 'wigmonument', nameTh: 'อนุสาวรีย์ WIG 80M', cost: 1460, emoji: '🏛️', tier: 'legend', minLevel: 50, added: '0.19' },
  { id: 'bin', nameTh: 'ถังขยะแยกประเภท', cost: 60, emoji: '♻️', tier: 'common', minLevel: 1, added: '0.20' },
  { id: 'mailbox', nameTh: 'ตู้ไปรษณีย์ทีม', cost: 80, emoji: '📮', tier: 'common', minLevel: 2, added: '0.20' },
  { id: 'hydrant', nameTh: 'หัวดับเพลิง', cost: 100, emoji: '🧯', tier: 'common', minLevel: 3, added: '0.20' },
  { id: 'planter', nameTh: 'กระถางต้นไม้ใหญ่', cost: 120, emoji: '🪴', tier: 'common', minLevel: 4, added: '0.20' },
  { id: 'vending', nameTh: 'ตู้กดน้ำ', cost: 160, emoji: '🥤', tier: 'common', minLevel: 6, added: '0.20' },
  { id: 'bikerack', nameTh: 'ที่จอดจักรยาน', cost: 200, emoji: '🚲', tier: 'common', minLevel: 8, added: '0.20' },
  { id: 'swing', nameTh: 'ชิงช้า', cost: 220, emoji: '🛝', tier: 'common', minLevel: 9, added: '0.20' },
  { id: 'scooter', nameTh: 'สกู๊ตเตอร์ส่งของ', cost: 260, emoji: '🛵', tier: 'common', minLevel: 11, added: '0.20' },
  { id: 'pond', nameTh: 'บ่อปลาคาร์ป', cost: 420, emoji: '🐟', tier: 'rare', minLevel: 13, added: '0.20' },
  { id: 'handtruck', nameTh: 'รถลากพาเลท', cost: 320, emoji: '🛒', tier: 'rare', minLevel: 14, added: '0.20' },
  { id: 'tent', nameTh: 'เต็นท์กิจกรรม', cost: 500, emoji: '⛺', tier: 'rare', minLevel: 16, added: '0.20' },
  { id: 'foodtruck', nameTh: 'ฟู้ดทรัค', cost: 560, emoji: '🚚', tier: 'rare', minLevel: 18, added: '0.20' },
  { id: 'flagpoles', nameTh: 'เสาธงสามต้น', cost: 420, emoji: '🎌', tier: 'rare', minLevel: 19, added: '0.20' },
  { id: 'sculpture', nameTh: 'ประติมากรรมพาเลท', cost: 460, emoji: '🗿', tier: 'rare', minLevel: 21, added: '0.20' },
  { id: 'beacon', nameTh: 'ไฟสัญญาณหมุน', cost: 500, emoji: '🚨', tier: 'rare', minLevel: 23, added: '0.20' },
  { id: 'playground', nameTh: 'สไลเดอร์สนามเด็กเล่น', cost: 730, emoji: '🛝', tier: 'rare', minLevel: 24, added: '0.20' },
  { id: 'satellite', nameTh: 'จานดาวเทียม', cost: 560, emoji: '📡', tier: 'rare', minLevel: 26, added: '0.20' },
  { id: 'radar', nameTh: 'เรดาร์ติดตามรถ', cost: 600, emoji: '🛰️', tier: 'landmark', minLevel: 28, added: '0.20' },
  { id: 'pavilion', nameTh: 'ศาลาไทย', cost: 920, emoji: '🛕', tier: 'landmark', minLevel: 31, added: '0.20' },
  { id: 'tram', nameTh: 'รถรางชมเมือง', cost: 980, emoji: '🚋', tier: 'landmark', minLevel: 33, added: '0.20' },
  { id: 'stage', nameTh: 'เวทีมินิคอนเสิร์ต', cost: 1010, emoji: '🎤', tier: 'landmark', minLevel: 34, added: '0.20' },
  { id: 'aquarium', nameTh: 'ตู้ปลายักษ์', cost: 1060, emoji: '🐠', tier: 'landmark', minLevel: 36, added: '0.20' },
  { id: 'crane', nameTh: 'เครนยกตู้คอนเทนเนอร์', cost: 1120, emoji: '🏗️', tier: 'landmark', minLevel: 38, added: '0.20' },
  { id: 'robotarm', nameTh: 'แขนกลหุ่นยนต์', cost: 820, emoji: '🦾', tier: 'landmark', minLevel: 39, added: '0.20' },
  { id: 'hologram', nameTh: 'โฮโลแกรม WIG', cost: 880, emoji: '💠', tier: 'legend', minLevel: 42, added: '0.20' },
  { id: 'airship', nameTh: 'เรือเหาะทีม', cost: 1290, emoji: '🎈', tier: 'legend', minLevel: 44, added: '0.20' },
  { id: 'obelisk', nameTh: 'เสาคริสตัล', cost: 960, emoji: '🔷', tier: 'legend', minLevel: 46, added: '0.20' },
  { id: 'fireworkst', nameTh: 'ฐานยิงพลุอัตโนมัติ', cost: 1000, emoji: '🎆', tier: 'legend', minLevel: 48, added: '0.20' },
  { id: 'goldtruck', nameTh: 'รถบรรทุกทองคำ', cost: 1430, emoji: '🚛', tier: 'legend', minLevel: 49, added: '0.20' },
  { id: 'skygarden', nameTh: 'สวนลอยฟ้า', cost: 1460, emoji: '🏝️', tier: 'legend', minLevel: 50, added: '0.20' },
  { id: 't_pine', nameTh: 'ต้นสนหลายชั้น', cost: 60, emoji: '🌲', tier: 'common', minLevel: 1, added: '0.20', tree: true },
  { id: 't_round', nameTh: 'ต้นไม้พุ่มกลม', cost: 80, emoji: '🌳', tier: 'common', minLevel: 2, added: '0.20', tree: true },
  { id: 't_bush', nameTh: 'พุ่มไม้ตัดแต่ง', cost: 100, emoji: '🌿', tier: 'common', minLevel: 3, added: '0.20', tree: true },
  { id: 't_palm', nameTh: 'ต้นมะพร้าว', cost: 140, emoji: '🌴', tier: 'common', minLevel: 5, added: '0.20', tree: true },
  { id: 't_bamboo', nameTh: 'กอไผ่', cost: 180, emoji: '🎋', tier: 'common', minLevel: 7, added: '0.20', tree: true },
  { id: 't_golden', nameTh: 'ต้นราชพฤกษ์ (ดอกเหลือง)', cost: 220, emoji: '🌼', tier: 'common', minLevel: 9, added: '0.20', tree: true },
  { id: 't_pink', nameTh: 'ต้นชมพูพันธุ์ทิพย์', cost: 280, emoji: '🌸', tier: 'common', minLevel: 12, added: '0.20', tree: true },
  { id: 't_cactus', nameTh: 'กระบองเพชรยักษ์', cost: 340, emoji: '🌵', tier: 'rare', minLevel: 15, added: '0.20', tree: true },
  { id: 't_bonsai', nameTh: 'บอนไซกระถางใหญ่', cost: 440, emoji: '🪴', tier: 'rare', minLevel: 20, added: '0.20', tree: true },
  { id: 't_topiary', nameTh: 'ต้นไม้ดัดทรงเกลียว', cost: 560, emoji: '🌀', tier: 'rare', minLevel: 26, added: '0.20', tree: true },
  { id: 't_willow', nameTh: 'ต้นหลิวลู่ลม', cost: 680, emoji: '🍃', tier: 'landmark', minLevel: 32, added: '0.20', tree: true },
  { id: 't_bodhi', nameTh: 'ต้นโพธิ์ใหญ่', cost: 1180, emoji: '🌳', tier: 'landmark', minLevel: 40, added: '0.20', tree: true },
  { id: 't_crystal', nameTh: 'ต้นไม้คริสตัลเรืองแสง', cost: 980, emoji: '💎', tier: 'legend', minLevel: 47, added: '0.20', tree: true },
] as Decoration[]).sort((x, y) => x.minLevel - y.minLevel)
/** Before v0.19: [cost, team level 1–10]. */
export const DECORATIONS_V18: Record<string, [number, number]> = { flowers: [25, 1], tree: [30, 1], bench: [35, 1], lamp: [40, 2], flag: [60, 2], pallets: [80, 3], kiosk: [110, 3], forklift: [120, 4], arch: [160, 4], neon: [180, 5], fountain: [200, 5], solar: [220, 6], gazebo: [260, 6], drone: [300, 7], truck: [350, 7], statue: [400, 8], windmill: [450, 8], balloon: [500, 9], trophy: [600, 9], ferris: [700, 10], rocket: [800, 10] };
/** Decorations that take a 2×2 block of grid cells. */
export const BIG_DECOS = new Set(['balloon', 'billboard', 'busstop', 'container', 'conveyor', 'dock', 'drone', 'ferris', 'fountain', 'gazebo', 'greenhouse', 'helipad', 'racking', 'rocket', 'statue', 'trophy', 'truck', 'watertower', 'wigmonument', 'windmill', 'airship', 'aquarium', 'crane', 'foodtruck', 'goldtruck', 'pavilion', 'playground', 'pond', 'skygarden', 'stage', 'tent', 'tram', 't_bodhi']);
/** Team level (1–50, v0.19) multiplies every LM coin reward earned by that team: +1% per level, ×1.49 at Lv50. index = level */
export const LEVEL_MULT = Array.from({ length: 51 }, (_, i) => (i <= 1 ? 1 : Math.round((1 + 0.01 * (i - 1)) * 100) / 100));
export const TEAM_MAX_LEVEL = 50;
/** House and zone grow one stage (1–10) every 5 team levels. */
export const teamStage = (level: number) => Math.min(10, Math.max(1, Math.ceil(level / 5)));
/** Team fund (donated coins, headcount-adjusted) needed to go from level L to L+1 — Lv1→50 ≈ 9,800 in total. */
export const teamLevelCost = (level: number) => 80 + 5 * (level - 1);
/** Pets unlock at character Lv15: the first pick is free, every change after that costs coins. */
export const PETS = [
  { id: 'dog', nameTh: 'สุนัข', emoji: '🐕' }, { id: 'cat', nameTh: 'แมว', emoji: '🐈' }, { id: 'bird', nameTh: 'นก', emoji: '🐦' },
  { id: 'robot', nameTh: 'หุ่นยนต์', emoji: '🤖' }, { id: 'ship', nameTh: 'ยานบิน', emoji: '🛸' }, { id: 'drone', nameTh: 'โดรน', emoji: '🚁' },
] as const;
export const PET_LEVEL = 15; export const PET_CHANGE_COST = 150;
export const FIREWORKS_COST = 50;

/** Each player must take at least 2 LMs; a department with only 1 LM takes 1. */
export const lmCountOf = (deptId: DeptId) => activeLms(deptId).length;
/** Minimum LMs a member must take: set by the department head (default 2, or 1 if the dept has only 1). */
export const minLmsFor = (deptId: DeptId, override?: number) => Math.max(1, Math.min(override ?? 2, lmCountOf(deptId)));
/** Season: 1 Dec 2026 – 30 Sep 2027 (BKK). */
export const SEASON_START = '2026-12-01'; export const SEASON_END = '2027-09-30';

export type CosmeticSlot = 'hat' | 'face' | 'back' | 'suit' | 'hand';
export interface Cosmetic { id: string; slot: CosmeticSlot; nameTh: string; emoji: string; price: number; minLevel: number; added?: string }
/** Costumes unlock by character level (1–15); price 0 = free once unlocked. Managers can wear everything.
 *  v0.19: prices follow income (≈210 coins/week when every daily task is done); the whole wardrobe ≈ the coins earned by Lv15. */
export const COSMETICS: Cosmetic[] = ([
  { id: 'cap', slot: 'hat', nameTh: 'หมวกแก๊ป', emoji: '🧢', price: 0, minLevel: 1 },
  { id: 'beanie', slot: 'hat', nameTh: 'หมวกไหมพรม', emoji: '🧶', price: 0, minLevel: 1 },
  { id: 'helmet', slot: 'hat', nameTh: 'หมวกเซฟตี้', emoji: '⛑️', price: 0, minLevel: 1 },
  { id: 'glasses', slot: 'face', nameTh: 'แว่นตา', emoji: '👓', price: 0, minLevel: 1 },
  { id: 'polo', slot: 'suit', nameTh: 'เสื้อโปโล HAVI', emoji: '👕', price: 0, minLevel: 1, added: '0.19' },
  { id: 'clown', slot: 'face', nameTh: 'จมูกตัวตลก', emoji: '🔴', price: 30, minLevel: 2 },
  { id: 'coffee', slot: 'hand', nameTh: 'แก้วกาแฟ', emoji: '☕', price: 40, minLevel: 2, added: '0.19' },
  { id: 'santa', slot: 'hat', nameTh: 'หมวกซานต้า', emoji: '🎅', price: 40, minLevel: 3 },
  { id: 'cone', slot: 'hat', nameTh: 'หมวกกรวยจราจร', emoji: '🚧', price: 40, minLevel: 3 },
  { id: 'vest', slot: 'suit', nameTh: 'เสื้อกั๊กสะท้อนแสง', emoji: '🦺', price: 60, minLevel: 3, added: '0.19' },
  { id: 'sunglasses', slot: 'face', nameTh: 'แว่นดำสายเท่', emoji: '🕶️', price: 60, minLevel: 4 },
  { id: 'scanner', slot: 'hand', nameTh: 'เครื่องสแกนบาร์โค้ด', emoji: '🔫', price: 70, minLevel: 4, added: '0.19' },
  { id: 'pallet', slot: 'hat', nameTh: 'หมวกพาเลท', emoji: '🪵', price: 70, minLevel: 5 },
  { id: 'headset', slot: 'face', nameTh: 'หูฟังวิทยุพร้อมไมค์', emoji: '🎧', price: 80, minLevel: 5, added: '0.19' },
  { id: 'party', slot: 'hat', nameTh: 'หมวกปาร์ตี้', emoji: '🥳', price: 80, minLevel: 6 },
  { id: 'radio', slot: 'hand', nameTh: 'วิทยุสื่อสาร', emoji: '📻', price: 80, minLevel: 6, added: '0.19' },
  { id: 'chicken', slot: 'hat', nameTh: 'หมวกไก่ กุ๊กๆ', emoji: '🐔', price: 90, minLevel: 7 },
  { id: 'coldjacket', slot: 'suit', nameTh: 'แจ็กเก็ตห้องเย็น', emoji: '🧥', price: 120, minLevel: 7, added: '0.19' },
  { id: 'mask', slot: 'face', nameTh: 'หน้ากากฮีโร่', emoji: '🦹', price: 100, minLevel: 8 },
  { id: 'tablet', slot: 'hand', nameTh: 'แท็บเล็ตตรวจนับสต็อก', emoji: '📱', price: 110, minLevel: 8, added: '0.19' },
  { id: 'durian', slot: 'hat', nameTh: 'หมวกทุเรียน', emoji: '🌵', price: 110, minLevel: 9 },
  { id: 'overall', slot: 'suit', nameTh: 'ชุดหมีช่างซ่อมบำรุง', emoji: '🔧', price: 130, minLevel: 9, added: '0.19' },
  { id: 'cape', slot: 'back', nameTh: 'ผ้าคลุมฮีโร่', emoji: '🦸', price: 140, minLevel: 10 },
  { id: 'bizsuit', slot: 'suit', nameTh: 'สูทผู้บริหาร', emoji: '🤵', price: 160, minLevel: 10, added: '0.19' },
  { id: 'tophat', slot: 'hat', nameTh: 'หมวกทรงสูงสุภาพบุรุษ', emoji: '🎩', price: 150, minLevel: 11 },
  { id: 'briefcase', slot: 'hand', nameTh: 'กระเป๋าเอกสาร', emoji: '💼', price: 150, minLevel: 11, added: '0.19' },
  { id: 'wings', slot: 'back', nameTh: 'ปีกนางฟ้า', emoji: '🪽', price: 170, minLevel: 12 },
  { id: 'minitrophy', slot: 'hand', nameTh: 'ถ้วยรางวัล DDP', emoji: '🏆', price: 170, minLevel: 12, added: '0.19' },
  { id: 'jetpack', slot: 'back', nameTh: 'เจ็ทแพ็ค', emoji: '🚀', price: 190, minLevel: 13 },
  { id: 'pilot', slot: 'suit', nameTh: 'ชุดนักบินโดรน', emoji: '🛩️', price: 200, minLevel: 13, added: '0.19' },
  { id: 'banana', slot: 'suit', nameTh: 'ชุดกล้วยหอม', emoji: '🍌', price: 200, minLevel: 14 },
  { id: 'halo', slot: 'hat', nameTh: 'วงแหวนนักบุญ', emoji: '😇', price: 210, minLevel: 14 },
  { id: 'ddpjacket', slot: 'suit', nameTh: 'แจ็กเก็ตหนังทีม DDP', emoji: '🧥', price: 220, minLevel: 14, added: '0.19' },
  { id: 'crown', slot: 'hat', nameTh: 'มงกุฎแชมป์', emoji: '👑', price: 250, minLevel: 15 },
  { id: 'goldcape', slot: 'back', nameTh: 'ผ้าคลุมแชมป์สีทอง', emoji: '✨', price: 250, minLevel: 15, added: '0.19' },
  { id: 'bucket', slot: 'hat', nameTh: 'หมวกบักเก็ต', emoji: '👒', price: 0, minLevel: 1, added: '0.20' },
  { id: 'mask_med', slot: 'face', nameTh: 'หน้ากากอนามัย', emoji: '😷', price: 0, minLevel: 1, added: '0.20' },
  { id: 'clipboard', slot: 'hand', nameTh: 'คลิปบอร์ดตรวจงาน', emoji: '📋', price: 0, minLevel: 1, added: '0.20' },
  { id: 'backpack', slot: 'back', nameTh: 'เป้สะพายหลัง', emoji: '🎒', price: 40, minLevel: 2, added: '0.20' },
  { id: 'hoodie', slot: 'suit', nameTh: 'เสื้อฮู้ดทีม', emoji: '🧥', price: 40, minLevel: 2, added: '0.20' },
  { id: 'goggles', slot: 'face', nameTh: 'แว่นเซฟตี้', emoji: '🥽', price: 40, minLevel: 3, added: '0.20' },
  { id: 'handflag', slot: 'hand', nameTh: 'ธงเชียร์ทีม', emoji: '🚩', price: 50, minLevel: 3, added: '0.20' },
  { id: 'chef', slot: 'hat', nameTh: 'หมวกเชฟ', emoji: '👨‍🍳', price: 70, minLevel: 4, added: '0.20' },
  { id: 'raincoat', slot: 'suit', nameTh: 'เสื้อกันฝน', emoji: '🧥', price: 70, minLevel: 4, added: '0.20' },
  { id: 'monocle', slot: 'face', nameTh: 'แว่นเดี่ยวผู้ดี', emoji: '🧐', price: 70, minLevel: 5, added: '0.20' },
  { id: 'tube', slot: 'back', nameTh: 'กระบอกแบบแปลน', emoji: '📐', price: 70, minLevel: 5, added: '0.20' },
  { id: 'umbrella', slot: 'hand', nameTh: 'ร่มกันฝน', emoji: '☂️', price: 80, minLevel: 5, added: '0.20' },
  { id: 'cowboy', slot: 'hat', nameTh: 'หมวกคาวบอย', emoji: '🤠', price: 90, minLevel: 6, added: '0.20' },
  { id: 'chefsuit', slot: 'suit', nameTh: 'ชุดเชฟ', emoji: '🧑‍🍳', price: 100, minLevel: 6, added: '0.20' },
  { id: 'guitar', slot: 'back', nameTh: 'กีตาร์', emoji: '🎸', price: 110, minLevel: 7, added: '0.20' },
  { id: 'balloon_h', slot: 'hand', nameTh: 'ลูกโป่งหัวใจ', emoji: '🎈', price: 100, minLevel: 7, added: '0.20' },
  { id: 'vr', slot: 'face', nameTh: 'แว่น VR', emoji: '🥽', price: 120, minLevel: 8, added: '0.20' },
  { id: 'megaphone', slot: 'hand', nameTh: 'โทรโข่ง', emoji: '📣', price: 110, minLevel: 8, added: '0.20' },
  { id: 'graduate', slot: 'hat', nameTh: 'หมวกบัณฑิต', emoji: '🎓', price: 120, minLevel: 9, added: '0.20' },
  { id: 'thaisilk', slot: 'suit', nameTh: 'ชุดไทยผ้าไหม', emoji: '👘', price: 140, minLevel: 9, added: '0.20' },
  { id: 'starglasses', slot: 'face', nameTh: 'แว่นรูปดาว', emoji: '🤩', price: 130, minLevel: 10, added: '0.20' },
  { id: 'laptop', slot: 'hand', nameTh: 'แล็ปท็อป', emoji: '💻', price: 140, minLevel: 10, added: '0.20' },
  { id: 'viking', slot: 'hat', nameTh: 'หมวกไวกิ้ง', emoji: '⛑️', price: 160, minLevel: 11, added: '0.20' },
  { id: 'butterfly', slot: 'back', nameTh: 'ปีกผีเสื้อ', emoji: '🦋', price: 170, minLevel: 11, added: '0.20' },
  { id: 'santasuit', slot: 'suit', nameTh: 'ชุดซานต้า', emoji: '🎅', price: 180, minLevel: 12, added: '0.20' },
  { id: 'neonwand', slot: 'hand', nameTh: 'ไม้เรืองแสง', emoji: '🪄', price: 190, minLevel: 12, added: '0.20' },
  { id: 'astronaut', slot: 'hat', nameTh: 'หมวกนักบินอวกาศ', emoji: '👩‍🚀', price: 210, minLevel: 13, added: '0.20' },
  { id: 'astrosuit', slot: 'suit', nameTh: 'ชุดนักบินอวกาศ', emoji: '🧑‍🚀', price: 220, minLevel: 13, added: '0.20' },
  { id: 'dragonwings', slot: 'back', nameTh: 'ปีกมังกร', emoji: '🐉', price: 230, minLevel: 14, added: '0.20' },
  { id: 'chada', slot: 'hat', nameTh: 'ชฎาไทยสีทอง', emoji: '👑', price: 250, minLevel: 15, added: '0.20' },
] as Cosmetic[]).sort((x, y) => x.minLevel - y.minLevel)
/** Before v0.19 (for the preview's "was" column). */
export const COSMETICS_V18: Record<string, [number, number]> = { cap: [0, 1], beanie: [0, 1], helmet: [0, 1], glasses: [0, 1], clown: [30, 2], santa: [35, 3], cone: [40, 3], sunglasses: [50, 4], pallet: [60, 5], party: [70, 6], chicken: [80, 7], mask: [90, 8], durian: [100, 9], cape: [120, 10], tophat: [140, 11], wings: [150, 12], jetpack: [170, 13], banana: [180, 14], halo: [200, 14], crown: [250, 15] };
export const HAIR_STYLES = ['สั้น', 'รองทรง', 'ยาว', 'มัดจุก', 'หยิก', 'สกินเฮด', 'โมฮอว์ก', 'แกละสองข้าง'];
export const EYES = ['จุด', 'ยิ้มตาหยี', 'ตาโต', 'ง่วงนอน', 'ขยิบตา', 'ตาคม'];
export const MOUTHS = ['ยิ้ม', 'ยิ้มกว้าง', 'อ้าปาก O', 'แลบลิ้น', 'เฉยๆ', 'ยิ้มเห็นฟัน'];
export const BROWS = ['ปกติ', 'หนา', 'โก่ง', 'ขมวด', 'ไม่มี'];
export const NOSES = ['ไม่มี', 'จมูกเล็ก', 'จมูกกลม', 'จมูกโด่ง'];
export const FACE_SHAPES = ['กลม', 'กว้าง', 'เรียวยาว', 'อิ่มเต็ม'];
export const FACIAL = ['ไม่มี', 'หนวด', 'หนวดเฟิ้ม', 'เครา', 'แพะ'];
export const HAIR_COLORS = ['#1f1a17', '#5a3825', '#b45309', '#e5e7eb', '#db2777', '#2563eb', '#7c2d12', '#9ca3af', '#f5d58a', '#7c3aed'];
