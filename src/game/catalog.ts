export type DeptId = 'solution' | 'admin' | 'asset' | 'inventory';
export interface Department {
  id: DeptId; nameTh: string; nameEn: string; color: string; landmark: string;
  wig: { titleTh: string; from: number; to: number; unit: string; better: 'lower' | 'higher'; source: string };
}
export interface LeadMeasure {
  id: string; deptId: DeptId; code: string; titleTh: string;
  frequency: 'daily' | 'weekly' | 'event'; kind: 'check' | 'quantity'; unit?: string;
  /** Real-world cadence note; in the game every LM is played daily so all teams play equally. */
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
  { id: 'sol-2', deptId: 'solution', code: 'LM2', titleTh: 'อัปเดต Project ประจำสัปดาห์', frequency: 'daily', kind: 'check', cadenceTh: 'งานจริงรายสัปดาห์' },
  { id: 'adm-1', deptId: 'admin', code: 'LM1', titleTh: 'ตรวจ Shipment Interface จาก E-POD ครบทุก Order', frequency: 'daily', kind: 'check' },
  { id: 'adm-2', deptId: 'admin', code: 'LM2', titleTh: 'ตรวจ Shipment Order ค้างในหน้า Plan Shipment', frequency: 'daily', kind: 'check' },
  { id: 'adm-3', deptId: 'admin', code: 'LM3', titleTh: 'ตรวจเอกสารรับสินค้า RN ก่อนส่งบัญชี', frequency: 'daily', kind: 'check' },
  { id: 'adm-4', deptId: 'admin', code: 'LM4', titleTh: 'ตรวจ Runwave เมื่อข้อมูล WMS ≠ SOA', frequency: 'daily', kind: 'check' },
  { id: 'ast-1', deptId: 'asset', code: 'LM1', titleTh: 'นับพาเลทเปล่า และคืน/โอนเมื่อเกิน 1,350', frequency: 'daily', kind: 'quantity', unit: 'พาเลท' },
  { id: 'ast-2', deptId: 'asset', code: 'LM2', titleTh: 'ส่งพาเลทให้บริษัทในเครือ / Loscam บางนา', frequency: 'daily', cadenceTh: 'เมื่อมีงาน · วันที่ไม่มีให้กรอก 0', kind: 'quantity', unit: 'พาเลท' },
  { id: 'ast-3', deptId: 'asset', code: 'LM3', titleTh: 'คัดแยกพาเลทชำรุดส่งซ่อม', frequency: 'daily', cadenceTh: 'เมื่อมีงาน · วันที่ไม่มีให้กรอก 0', kind: 'quantity', unit: 'พาเลท' },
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

export interface Decoration { id: string; nameTh: string; cost: number; emoji: string; tier: 'common' | 'rare' | 'landmark' | 'legend'; minLevel: number }
/** Zone decorations unlock by TEAM level (1–10); bought with team bricks and placed on the zone grid. */
export const DECORATIONS: Decoration[] = [
  { id: 'flowers', nameTh: 'แปลงดอกไม้', cost: 25, emoji: '🌷', tier: 'common', minLevel: 1 },
  { id: 'tree', nameTh: 'ต้นไม้', cost: 30, emoji: '🌳', tier: 'common', minLevel: 1 },
  { id: 'bench', nameTh: 'ม้านั่ง', cost: 35, emoji: '🪑', tier: 'common', minLevel: 1 },
  { id: 'lamp', nameTh: 'เสาไฟนีออน', cost: 40, emoji: '💡', tier: 'common', minLevel: 2 },
  { id: 'flag', nameTh: 'ธงทีม', cost: 60, emoji: '🚩', tier: 'common', minLevel: 2 },
  { id: 'pallets', nameTh: 'กองพาเลท', cost: 80, emoji: '📦', tier: 'common', minLevel: 3 },
  { id: 'kiosk', nameTh: 'ซุ้มกาแฟ', cost: 110, emoji: '☕', tier: 'common', minLevel: 3 },
  { id: 'forklift', nameTh: 'รถโฟล์คลิฟท์', cost: 120, emoji: '🚜', tier: 'rare', minLevel: 4 },
  { id: 'arch', nameTh: 'ซุ้มประตูดอกไม้', cost: 160, emoji: '🌸', tier: 'rare', minLevel: 4 },
  { id: 'neon', nameTh: 'ป้ายนีออนทีม', cost: 180, emoji: '🔆', tier: 'rare', minLevel: 5 },
  { id: 'fountain', nameTh: 'น้ำพุ', cost: 200, emoji: '⛲', tier: 'rare', minLevel: 5 },
  { id: 'solar', nameTh: 'แผงโซลาร์', cost: 220, emoji: '🔋', tier: 'rare', minLevel: 6 },
  { id: 'gazebo', nameTh: 'ศาลาพักผ่อน', cost: 260, emoji: '🛖', tier: 'rare', minLevel: 6 },
  { id: 'drone', nameTh: 'ลานโดรน', cost: 300, emoji: '🛸', tier: 'landmark', minLevel: 7 },
  { id: 'truck', nameTh: 'รถบรรทุก HAVI', cost: 350, emoji: '🚚', tier: 'landmark', minLevel: 7 },
  { id: 'statue', nameTh: 'รูปปั้นแชมป์', cost: 400, emoji: '🗽', tier: 'landmark', minLevel: 8 },
  { id: 'windmill', nameTh: 'กังหันลม', cost: 450, emoji: '🌬️', tier: 'landmark', minLevel: 8 },
  { id: 'balloon', nameTh: 'บอลลูนลมร้อน', cost: 500, emoji: '🎈', tier: 'legend', minLevel: 9 },
  { id: 'trophy', nameTh: 'ถ้วยทองยักษ์', cost: 600, emoji: '🏆', tier: 'legend', minLevel: 9 },
  { id: 'ferris', nameTh: 'ชิงช้าสวรรค์', cost: 700, emoji: '🎡', tier: 'legend', minLevel: 10 },
  { id: 'rocket', nameTh: 'จรวด 80M', cost: 800, emoji: '🚀', tier: 'legend', minLevel: 10 },
];
/** Decorations that take a 2×2 block of grid cells. */
export const BIG_DECOS = new Set(['ferris', 'balloon', 'truck', 'trophy', 'statue', 'drone', 'gazebo', 'windmill', 'rocket', 'fountain']);
/** Team level (1–10) multiplies every LM coin reward earned by that team. index = level */
export const LEVEL_MULT = [1, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4, 1.5];
export const FIREWORKS_COST = 50;

/** Each player must take at least 2 LMs; a department with only 1 LM takes 1. */
export const lmCountOf = (deptId: DeptId) => activeLms(deptId).length;
/** Minimum LMs a member must take: set by the department head (default 2, or 1 if the dept has only 1). */
export const minLmsFor = (deptId: DeptId, override?: number) => Math.max(1, Math.min(override ?? 2, lmCountOf(deptId)));
/** Season: 1 Dec 2026 – 30 Sep 2027 (BKK). */
export const SEASON_START = '2026-12-01'; export const SEASON_END = '2027-09-30';

export type CosmeticSlot = 'hat' | 'face' | 'back' | 'suit';
export interface Cosmetic { id: string; slot: CosmeticSlot; nameTh: string; emoji: string; price: number; minLevel: number }
/** price 0 = free basic item; price > 0 = special item bought with personal coins */
/** Costumes unlock by character level (1–15); price 0 = free once unlocked. Managers can wear everything. */
export const COSMETICS: Cosmetic[] = [
  { id: 'cap', slot: 'hat', nameTh: 'หมวกแก๊ป', emoji: '🧢', price: 0, minLevel: 1 },
  { id: 'beanie', slot: 'hat', nameTh: 'หมวกไหมพรม', emoji: '🧶', price: 0, minLevel: 1 },
  { id: 'helmet', slot: 'hat', nameTh: 'หมวกเซฟตี้', emoji: '⛑️', price: 0, minLevel: 1 },
  { id: 'glasses', slot: 'face', nameTh: 'แว่นตา', emoji: '👓', price: 0, minLevel: 1 },
  { id: 'clown', slot: 'face', nameTh: 'จมูกตัวตลก', emoji: '🔴', price: 30, minLevel: 2 },
  { id: 'santa', slot: 'hat', nameTh: 'หมวกซานต้า', emoji: '🎅', price: 35, minLevel: 3 },
  { id: 'cone', slot: 'hat', nameTh: 'หมวกกรวยจราจร', emoji: '🚧', price: 40, minLevel: 3 },
  { id: 'sunglasses', slot: 'face', nameTh: 'แว่นดำสายเท่', emoji: '🕶️', price: 50, minLevel: 4 },
  { id: 'pallet', slot: 'hat', nameTh: 'หมวกพาเลท', emoji: '🪵', price: 60, minLevel: 5 },
  { id: 'party', slot: 'hat', nameTh: 'หมวกปาร์ตี้', emoji: '🥳', price: 70, minLevel: 6 },
  { id: 'chicken', slot: 'hat', nameTh: 'หมวกไก่ กุ๊กๆ', emoji: '🐔', price: 80, minLevel: 7 },
  { id: 'mask', slot: 'face', nameTh: 'หน้ากากฮีโร่', emoji: '🦹', price: 90, minLevel: 8 },
  { id: 'durian', slot: 'hat', nameTh: 'หมวกทุเรียน', emoji: '🌵', price: 100, minLevel: 9 },
  { id: 'cape', slot: 'back', nameTh: 'ผ้าคลุมฮีโร่', emoji: '🦸', price: 120, minLevel: 10 },
  { id: 'tophat', slot: 'hat', nameTh: 'หมวกทรงสูงสุภาพบุรุษ', emoji: '🎩', price: 140, minLevel: 11 },
  { id: 'wings', slot: 'back', nameTh: 'ปีกนางฟ้า', emoji: '🪽', price: 150, minLevel: 12 },
  { id: 'jetpack', slot: 'back', nameTh: 'เจ็ทแพ็ค', emoji: '🚀', price: 170, minLevel: 13 },
  { id: 'banana', slot: 'suit', nameTh: 'ชุดกล้วยหอม', emoji: '🍌', price: 180, minLevel: 14 },
  { id: 'halo', slot: 'hat', nameTh: 'วงแหวนนักบุญ', emoji: '😇', price: 200, minLevel: 14 },
  { id: 'crown', slot: 'hat', nameTh: 'มงกุฎแชมป์', emoji: '👑', price: 250, minLevel: 15 },
];
export const HAIR_STYLES = ['สั้น', 'รองทรง', 'ยาว', 'มัดจุก', 'หยิก', 'สกินเฮด', 'โมฮอว์ก', 'แกละสองข้าง'];
export const EYES = ['จุด', 'ยิ้มตาหยี', 'ตาโต', 'ง่วงนอน', 'ขยิบตา'];
export const MOUTHS = ['ยิ้ม', 'ยิ้มกว้าง', 'อ้าปาก O', 'แลบลิ้น', 'เฉยๆ'];
export const FACIAL = ['ไม่มี', 'หนวด', 'หนวดเฟิ้ม', 'เครา', 'แพะ'];
export const HAIR_COLORS = ['#1f1a17', '#5a3825', '#b45309', '#e5e7eb', '#db2777', '#2563eb'];
