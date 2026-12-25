import { activeLms, COSMETICS, DeptId, DEPARTMENTS, DECORATIONS, deptById, FIREWORKS_COST, LeadMeasure, LEVEL_MULT, lmById, LMS, minLmsFor, nextLmCode, PET_LEVEL, PETS, SEASON_START, setLmRegistry, TEAM_MAX_LEVEL, teamLevelCost, teamStage } from './catalog';
import { dailyQuiz, duelQuiz, specialQuiz } from './quiz';
import { layoutZone } from './zoneGrid';
import { PATCH_NOTES } from './patches';
import { Duel, DUEL, duelStatus, pendingQuiz, Hand, HANDS, HAND_INFO, handOf, resolveDuel } from './duel';
import { festivalOf, SANTA_BRICKS } from './festival';
import { cleanLetter, FEEDBACK, Letter, Report, REWARD_TIERS, RewardTier, ReportKind } from './feedback';
import { EVENTS, eventEndIso, eventLive, eventStartIso, GameEvent } from './events';
import { beforeFridayMeeting, bkkDateKey, bkkWeekday, isRestDay, isRestKey, isWorkday, workdaysPerWeek, fridaysOfMonth, isoWeekKey, meetingStatus, MeetingStatus, nextMeetingDay, occurrenceKey, prevDateKey, prevWeekKey } from './time';

/** Scoring rules (pilot defaults proposed 2026-12-06, configurable). Points = coins earned. */
export const REWARD = {
  helpFriend: 5,
  lmDaily: 10, lmWeeklyOnTime: 15, lmWeeklyLate: 10, lmBricks: 10,
  dailyStreakEvery: 5, dailyStreakBonus: 20, weeklyStreakEvery: 4, weeklyStreakBonus: 30,
  meeting: { early: 15, on_time: 10, late: 3, shift: 10 } as Record<MeetingStatus, number>, meetingBricks: 5, fullMonthAttendance: 50,
  reaction: 1, reactionCap: 10, weeklyTopPlayer: 50, weeklyTopDeptBricks: 100,
  boardRead: 2, caseReport: 5, readAllNews: 3, quizRight: 5, quizRightBricks: 2, quizWrong: 1, playMinutes: 15, playCoins: 10, playBricks: 5,
};

export interface Avatar {
  body: string; hair: number; skin: string; hairColor?: number; eyes?: number; mouth?: number; facial?: number; brows?: number; nose?: number; shape?: number;
  hat?: string; face?: string; back?: string; suit?: string; hand?: string;
}
export interface User {
  id: string; username: string; passHash: string; firstName: string; lastName: string; gameName: string;
  deptId: DeptId; role: 'manager' | 'player' | 'observer'; status: 'pending' | 'approved' | 'resigned'; activeLmIds: string[]; owned: string[]; avatar: Avatar; demo?: boolean; pet?: string;
  /** v0.27: pets bought with coins (kept forever; switching between them is free). */ pets?: string[];
  /** Set when the dept head (or Manager) assigned this member's LMs; the member can no longer change them. */
  lmSetBy?: string; lmSetAt?: string;
  /** v0.26.1: Bangkok day the Manager approved this player. Board days before it are not counted (no BAD before joining). */
  joinedOn?: string;
  /** v0.27 (Dew 2026-12-18): the dept head (or Manager) closed the account when the person left the company. History is kept. */
  resignedAt?: string; resignedBy?: string;
}
export interface LmLog { key: string; userId: string; lmId: string; deptId: DeptId; occ: string; dateKey: string; value?: number; at: string;
  /** v0.22.1: ticked by the Manager as compensation for a system fault, not reported by the person. */ comp?: boolean }
export interface LedgerEntry { userId: string; deptId: DeptId; coins: number; bricks: number; reason: string; at: string; gift?: boolean;
  /** v0.19: team-fund points from a donation (coins × headcount factor); fair = bricks already headcount-adjusted. */ fund?: number; fair?: boolean;
  /** v0.20.2: exact (unrounded) LM pay [coins, bricks] before rounding; whole-number pay carries the remainder within the week. */ lmExact?: [number, number];
  /** v0.20.3: LM pay before the team multiplier, counted toward the weekly LM cap. */ lmBase?: number;
  /** v0.28: RPS duel coins and shield buys — personal coins only, never counted in rankings or team points. */ duel?: boolean;
  /** v0.32.0: reward for a bug report / game suggestion — personal coins only, never counted in rankings, LM or team points. */ fb?: boolean }
export interface Quest { id: string; deptId: DeptId | 'all'; titleTh: string; rewardCoins: number; rewardBricks: number; completedBy: string[]; at: string }
export interface Commitment { id: string; userId: string; weekKey: string; text: string; result?: string }
export interface Issue { id: string; userId: string; deptId: DeptId; title: string; detail: string; fix: string; status: 'open' | 'presented' | 'resolved'; at: string; note?: string }
export interface MeetingState { date: string; hostId?: string; /** v0.20: plaza open only while the Manager / host runs the meeting. */ open?: boolean; openedAt?: string; openedBy?: string; order: DeptId[]; current: number; screenWeek?: string; screenView?: 'overview' | DeptId | '';
  /** v0.25 (Dew): weekly top 3 stays secret until the Manager presses RUN in the meeting, then reveals 3rd → 2nd → 1st one press at a time. */
  reveal?: Reveal }
export interface Reveal { at: string; by: string; top: RoundScore[]; shown: number; shownAt: string[] }
export interface DailyRec { board?: boolean; quiz?: 'right' | 'wrong'; minutes?: number; news?: string[]; newsAll?: boolean }
export type NewsCat = 'award' | 'update' | 'special' | 'dept';
/** Dew 2026-12-11: four notice categories, each posted for a set number of days (1–30), then kept under "ประกาศเก่า". */
export const NEWS_CATS: Record<NewsCat, { icon: string; th: string; tag: string; color: string }> = {
  award: { icon: '🏆', th: 'ประกาศรางวัล DDP', tag: 'AWARD', color: '#fbbf24' },
  update: { icon: '🛠️', th: 'อัปเดตในเกม', tag: 'UPDATE', color: '#22d3ee' },
  special: { icon: '🎯', th: 'กิจกรรมพิเศษ', tag: 'EVENT', color: '#a78bfa' },
  dept: { icon: '📢', th: 'ประกาศจากแผนก', tag: 'DEPT', color: '#34d399' },
};
export interface Notice { id: string; title: string; text: string; by: string; at: string; until?: string; cat?: NewsCat; days?: number }
/** A dept head asks to add / edit / remove one of the department's LMs; the Manager approves or rejects. Kept forever as the change log. */
export interface LmRequest { id: string; deptId: DeptId; by: string; at: string; op: 'add' | 'edit' | 'remove'; lmId?: string; titleTh: string; kind: 'check' | 'quantity'; unit?: string; frequency?: 'daily' | 'weekly'; reason: string;
  status: 'pending' | 'approved' | 'rejected'; decidedBy?: string; decidedAt?: string; note?: string; resultLmId?: string; before?: string }
export interface WorkCase { n: number; note: string; fix?: string; by: string; at: string }
/** v0.31 (Dew 20 Dec 2026): one work case = one entry, kept per person per day (a person can add several the same day).
 *  The fix is required and both texts have a minimum length so nobody types just "-". Kept forever, viewable by everyone. */
export interface CaseEntry { id: string; deptId: DeptId; day: string; userId: string; note: string; fix: string; at: string; editedBy?: string; editedAt?: string }
export const CASE_MIN = { note: 5, fix: 10 } as const;
/** Error text for a case form, or '' when both fields are long enough (counted on trimmed text). */
export function caseTextError(note: string, fix: string): string {
  if ([...note.trim()].length < CASE_MIN.note) return `ใส่รายละเอียดเคสอย่างน้อย ${CASE_MIN.note} ตัวอักษร`;
  if ([...fix.trim()].length < CASE_MIN.fix) return `ต้องบอกแนวทางการแก้ไขอย่างน้อย ${CASE_MIN.fix} ตัวอักษร`;
  return '';
}
export interface Announcement { id: string; month: string; title: string; text: string; winners: { kind: 'user' | 'dept'; id: string; coins: number; bricks: number }[]; by: string; at: string }
export interface Special { month: string; kind: 'quiz' | 'hunt'; coins: number; bricks: number; by: string; at: string; done: Record<string, number> }
export interface PlacedDeco { id: string; deptId: DeptId; decoId: string; by: string; at: string; gx?: number; gz?: number; stored?: boolean; paid?: number;
  /** v0.24: facing, quarter turns 0–3 (Dew: rotate 4 ways in decoration mode). */ rot?: number }
export interface Nudge { from: string; to: string; at: string }
export interface FxEvent { id: string; kind: 'emoji' | 'fireworks' | 'award' | 'rank'; rank?: number; userId: string; deptId: DeptId; emoji?: string; text?: string; by?: string; at: string }

export interface PwReset { id: string; userId: string; at: string; newHash: string; status: 'pending' | 'approved' | 'rejected'; decidedBy?: string; decidedAt?: string }

export interface GameState {
  users: User[]; logs: LmLog[]; ledger: LedgerEntry[];
  deptLevel: Record<DeptId, number>; decorations: PlacedDeco[];
  spent: Record<DeptId, number>; spentCoins: Record<string, number>;
  quests: Quest[]; attendance: Record<string, Record<string, MeetingStatus>>; inMeeting: string[];
  issues: Issue[]; meeting: MeetingState; weeksClosed: string[];
  fx: FxEvent[]; commitments: Commitment[]; nudges?: Nudge[];
  daily?: Record<string, Record<string, DailyRec>>; deptHead?: Partial<Record<DeptId, string>>; deptMinLms?: Partial<Record<DeptId, number>>; workCases?: Partial<Record<DeptId, Record<string, WorkCase>>>; caseLog?: CaseEntry[]; shifts?: Record<string, Record<string, string>>; notices?: Notice[];
  announcements?: Announcement[]; specials?: Special[];
  /** Last time each user had the game open (playTick / seen), for showing who is in the city right now. */
  seen?: Record<string, string>;
  /** Password reset requests from the login page; the Manager confirms before the new password works. */
  pwResets?: PwReset[];
  /** One-off login gifts: who claimed (user → at) and which teams already got their bricks; bonusXp lifts a player's level only. */
  gifts?: Record<string, { users: Record<string, string>; depts: Partial<Record<DeptId, string>> }>;
  bonusXp?: Record<string, number>;
  /** Team levels 1–80 (v0.27): bought by the dept head from the team fund (members' donations). */
  teamLv?: Partial<Record<DeptId, number>>;
  /** v0.21: trial-week free team levels — days (YYYY-MM-DD) each dept earned +1 Lv. */ teamGiftDays?: Partial<Record<DeptId, string[]>>; fundSpent?: Partial<Record<DeptId, number>>;
  userLog?: { by: string; userId: string; at: string; what: string }[];
  lmCustom?: Record<string, LeadMeasure>; lmRequests?: LmRequest[]; lmAssigns?: { by: string; userId: string; lmIds: string[]; at: string }[];
  /** v0.20 city chat: last CHAT_KEEP messages, seen by everyone; bubble shows over the sender's head for CHAT_BUBBLE_MS. */
  chats?: ChatMsg[];
  /** v0.20 weekly rounds: each closed meeting ends a round; scores restart from zero after it. */
  rounds?: Round[];
  /** v0.28 RPS duel: standing hand, shield charges left, recent duels. */
  rpsHand?: Record<string, Hand>; shields?: Record<string, number>; duels?: Duel[];
  /** v0.32.0 mailboxes at the Manager HQ: anonymous letters (no sender stored, Manager-only) and named game reports. */
  letters?: Letter[]; reports?: Report[];
  profitActual: number | null; wigActual: Record<DeptId, number | null>;
}
export interface RoundScore { userId: string; lmPct: number; att: number; main: number; speed: number; play: number; donate: number; bonus: number; total: number; lastAt: string }
export interface Round { id: string; from: string; closedAt: string; by: string; top: RoundScore[] }
/** Dew 2026-12-13: main = LM% × 70 + meeting 30 (on time / shift 30, late 15); bonus (tie-break) = speed 0–4 + game play 0–3 + team donation 0–3. */
export const ROUND_W = { lm: 70, att: 30, attLate: 15, speed: 4, play: 3, donate: 3, donateFull: 100 };
export const ROUND_PRIZE = [50, 30, 20];
export interface ChatMsg { id: string; userId: string; text: string; at: string }
export const CHAT_MAX = 60, CHAT_KEEP = 50, CHAT_BUBBLE_MS = 8000, CHAT_GAP_MS = 3000;
export const CHAT_QUICK = ['สู้ๆ! 💪', 'ทำ LM แล้ว ✅', 'ขอบคุณครับ/ค่ะ 🙏', 'เจอกันที่ประชุม 🎤', 'ใครยังไม่ทำ LM บ้าง? 👀', 'เก่งมาก 👏', 'สวัสดีครับ/ค่ะ 👋', 'ทีมเราไปต่อ! 🚀'];
/** Latest message of a user still inside the bubble window, if any. */
export function chatBubbleOf(s: GameState, userId: string, nowMs: number): ChatMsg | undefined {
  const c = s.chats ?? [];
  for (let i = c.length - 1; i >= 0; i--) { if (c[i].userId === userId) return nowMs - Date.parse(c[i].at) < CHAT_BUBBLE_MS ? c[i] : undefined; }
  return undefined;
}

export type Action =
  | { type: 'register'; user: Omit<User, 'status' | 'role' | 'activeLmIds' | 'owned'> & { role?: User['role'] } }
  | { type: 'approveUser'; by: string; userId: string; day?: string }
  | { type: 'setJoinedOn'; by: string; userId: string; day: string }
  | { type: 'setActiveLms'; userId: string; lmIds: string[] }
  | { type: 'buyCosmetic'; userId: string; itemId: string }
  | { type: 'setAvatar'; userId: string; avatar: Avatar }
  | { type: 'logLm'; userId: string; lmId: string; value?: number; at: string; comp?: boolean }
  | { type: 'compensateLm'; by: string; day: string; at: string }
  | { type: 'sellCosmetic'; userId: string; itemId: string; at?: string }
  | { type: 'grantTeam'; by: string; deptId: DeptId; fund?: number; bricks?: number; reason: string; at: string }
  | { type: 'buyDecoration'; userId: string; decoId: string; at: string }
  | { type: 'placeDecoration'; userId: string; instId: string; gx: number; gz: number; at?: string; rot?: number }
  | { type: 'rotateDecoration'; userId: string; instId: string; at?: string }
  | { type: 'storeDecoration'; userId: string; instId: string }
  | { type: 'sellDecoration'; userId: string; instId: string }
  | { type: 'readBoard'; userId: string; at: string }
  | { type: 'answerQuiz'; userId: string; at: string; choice: number }
  | { type: 'playTick'; userId: string; at: string }
  | { type: 'seen'; userId: string; at: string }
  | { type: 'goOffline'; userId: string; at: string }
  | { type: 'setDeptHead'; by: string; deptId: DeptId; userId: string }
  | { type: 'claimGift'; userId: string; at: string }
  /** v0.26.3: Manager gives back a launch gift whose claim was wiped by the 14 Dec data fault (xp = what peers received). */
  | { type: 'restoreGift'; by: string; userId: string; xp: number; at: string }
  | { type: 'changeDept'; by: string; userId: string; deptId: DeptId; at: string }
  | { type: 'setUserRole'; by: string; userId: string; role: 'player' | 'observer'; at: string }
  | { type: 'removeUser'; by: string; userId: string; at: string; reason?: string }
  | { type: 'resignUser'; by: string; userId: string; passHash: string; at: string }
  | { type: 'requestPwReset'; id: string; username: string; firstName: string; lastName: string; newHash: string; at: string }
  | { type: 'decidePwReset'; by: string; reqId: string; approve: boolean; at: string }
  | { type: 'requestLm'; req: Omit<LmRequest, 'status' | 'decidedBy' | 'decidedAt' | 'note' | 'resultLmId' | 'before'> }
  | { type: 'assignLms'; by: string; userId: string; lmIds: string[]; at: string }
  | { type: 'decideLm'; by: string; reqId: string; approve: boolean; note?: string; at: string }
  | { type: 'setDeptMinLms'; by: string; deptId: DeptId; n: number }
  | { type: 'logCases'; by: string; deptId: DeptId; day: string; n: number; note: string; fix?: string; at: string }
  | { type: 'addCase'; id: string; by: string; deptId: DeptId; day: string; note: string; fix: string; at: string }
  | { type: 'editCase'; id: string; by: string; note: string; fix: string; at: string }
  | { type: 'removeCase'; id: string; by: string; at: string }
  | { type: 'markShift'; by: string; day: string; userId: string; on: boolean; at: string }
  | { type: 'postNotice'; by: string; notice: Omit<Notice, 'by'> }
  | { type: 'readNews'; userId: string; itemId: string; at: string }
  | { type: 'setScreen'; by: string; week?: string; view?: MeetingState['screenView'] }
  | { type: 'announce'; by: string; ann: Omit<Announcement, 'by'> }
  | { type: 'startSpecial'; by: string; month: string; kind: Special['kind']; coins: number; bricks: number; at: string }
  | { type: 'completeSpecial'; userId: string; at: string; answers?: number[] }
  | { type: 'buyFireworks'; userId: string; at: string; id: string }
  | { type: 'emoji'; userId: string; emoji: string; at: string; id: string }
  | { type: 'createQuest'; by: string; quest: Omit<Quest, 'completedBy'> }
  | { type: 'completeQuest'; by: string; questId: string; userId: string; at: string }
  | { type: 'joinMeeting'; userId: string; at: string }
  | { type: 'leaveMeeting'; userId: string }
  | { type: 'commit'; userId: string; text: string; at: string; id: string }
  | { type: 'reportIssue'; issue: Omit<Issue, 'status' | 'deptId'> }
  | { type: 'setIssueStatus'; by: string; issueId: string; status: Issue['status']; note?: string }
  | { type: 'setHost'; by: string; hostId: string; date: string }
  | { type: 'setMeetingOrder'; by: string; order: DeptId[] }
  | { type: 'showDept'; by: string; index: number }
  | { type: 'closeWeek'; by: string; at: string }
  | { type: 'nudge'; from: string; to: string; at: string }
  | { type: 'claimSanta'; userId: string; at: string }
  | { type: 'donate'; userId: string; coins: number; at: string }
  | { type: 'teamLevelUp'; by: string; deptId: DeptId; at: string }
  | { type: 'setPet'; userId: string; pet: string; at: string }
  | { type: 'chat'; userId: string; text: string; at: string; id: string }
  | { type: 'deleteChat'; by: string; chatId: string }
  | { type: 'openMeeting'; by: string; at: string }
  | { type: 'closeMeeting'; by: string; at: string; id: string }
  | { type: 'revealTop'; by: string; at: string }
  | { type: 'restoreTeamLv'; by: string; deptId: DeptId; level: number; reason: string; at: string }
  | { type: 'grantCoinsAll'; by: string; id: string; coins: number; reason: string; at: string }
  | { type: 'restoreItems'; by: string; userId: string; itemIds: string[]; reason: string; at: string }
  | { type: 'setHand'; userId: string; hand: Hand; at: string }
  | { type: 'buyShield'; userId: string; at: string }
  | { type: 'duel'; id: string; from: string; to: string; hand: Hand; stake: number; at: string }
  | { type: 'answerDuelQuiz'; userId: string; duelId: string; choice: number; at: string }
  | { type: 'sendLetter'; id: string; title: string; detail: string; at: string }
  | { type: 'markLetter'; by: string; letterId: string; read?: boolean; kept?: boolean }
  | { type: 'deleteLetter'; by: string; letterId: string }
  | { type: 'sendReport'; id: string; userId: string; kind: ReportKind; title: string; detail: string; at: string }
  | { type: 'decideReport'; by: string; reportId: string; accept: boolean; tier?: RewardTier; note?: string; at: string }
  | { type: 'fixReport'; by: string; reportId: string; note?: string; at: string }
  | { type: 'setActuals'; by: string; profit?: number | null; wig?: Partial<Record<DeptId, number | null>> };

const zeroDept = <T,>(v: T) => Object.fromEntries(DEPARTMENTS.map(d => [d.id, v])) as Record<DeptId, T>;
export function emptyState(): GameState {
  return { users: [], logs: [], ledger: [], deptLevel: zeroDept(1), decorations: [], spent: zeroDept(0), spentCoins: {},
    quests: [], attendance: {}, inMeeting: [], issues: [], meeting: { date: '', order: DEPARTMENTS.map(d => d.id), current: -1 }, weeksClosed: [], fx: [], commitments: [], nudges: [], profitActual: null, wigActual: zeroDept(null) };
}

// ---------- derived values ----------
export const coinsOf = (s: GameState, userId: string) =>
  s.ledger.filter(e => e.userId === userId).reduce((a, e) => a + e.coins, 0) - (s.spentCoins[userId] ?? 0);
export const bricksOf = (s: GameState, deptId: DeptId) =>
  s.ledger.filter(e => e.deptId === deptId).reduce((a, e) => a + e.bricks, 0) - s.spent[deptId];
export const userById = (s: GameState, id: string) => s.users.find(u => u.id === id);
/** Dew 2026-12-12: team benefits follow diligence, never headcount. Each member's bricks and donations are scaled by
 *  average team size ÷ own team size, so equally diligent teams of 5 or 12 people get the same. */
export function headcountFactor(s: GameState, deptId: DeptId) {
  const n = (d: DeptId) => s.users.filter(u => u.deptId === d && u.status === 'approved' && u.role === 'player').length;
  const sizes = DEPARTMENTS.map(d => n(d.id)).filter(x => x > 0); const mine = n(deptId);
  if (!mine || !sizes.length) return 1;
  return sizes.reduce((a, b) => a + b, 0) / sizes.length / mine;
}
/** v0.20.1: team bricks/fund stay exact (1 decimal) for fairness; screens show whole numbers rounded DOWN, so a shown amount is always affordable. */
export const whole = (n: number) => Math.floor(Math.round(n * 1000) / 1000);
export const fundOf = (s: GameState, deptId: DeptId) => s.ledger.filter(e => e.deptId === deptId && e.fund).reduce((a, e) => a + (e.fund ?? 0), 0) - (s.fundSpent?.[deptId] ?? 0);
const isManager = (s: GameState, id: string) => userById(s, id)?.role === 'manager';
const round1 = (x: number) => Math.round(x * 10) / 10;

export function streakOf(s: GameState, userId: string, now: Date): number {
  const days = new Set(s.logs.filter(l => l.userId === userId).map(l => l.dateKey));
  let k = bkkDateKey(now); if (!days.has(k)) k = prevDateKey(k);
  let n = 0;
  // skip rest days: a Sunday with no log does not break a streak
  for (let i = 0; i < 400; i++) {
    if (days.has(k)) n++; else if (isWorkday(k)) break;
    k = prevDateKey(k);
  }
  return n;
}

export function lmDoneNow(s: GameState, userId: string, lmId: string, now: Date): boolean {
  const lm = lmById(lmId); if (!lm) return false;
  const occ = occurrenceKey(lm.frequency, now);
  return s.logs.some(l => l.userId === userId && l.lmId === lmId && l.occ === occ);
}

/** Week-to-date LM completion for a department (same % rule as the rankings: members × LMs × workdays). */
export function deptScore(s: GameState, deptId: DeptId, now: Date) {
  const r = deptLmPct(s, deptId, now, weekPeriod(isoWeekKey(now)));
  return { done: r.done, expected: r.exp, pct: Math.round(r.pct) };
}

/** Points = coins earned (not spent) within a period prefix of dateKey, e.g. '2026-12' or a week key. */
export function ranking(s: GameState, filter: (e: LedgerEntry) => boolean, deptId?: DeptId) {
  const pts: Record<string, number> = {};
  for (const e of s.ledger) if (filter(e) && e.coins > 0 && !e.gift && !e.duel && !e.fb && (!deptId || e.deptId === deptId)) pts[e.userId] = (pts[e.userId] ?? 0) + e.coins;
  return s.users.filter(u => u.status === 'approved' && u.role === 'player' && (!deptId || u.deptId === deptId))
    .map(u => ({ user: u, points: pts[u.id] ?? 0 }))
    .sort((a, b) => b.points - a.points || a.user.gameName.localeCompare(b.user.gameName));
}
export const weekFilter = (now: Date) => { const w = isoWeekKey(now); return (e: LedgerEntry) => isoWeekKey(new Date(e.at)) === w; };

export const levelMult = (s: GameState, deptId: DeptId, now: Date) => LEVEL_MULT[teamLevel(s, deptId, now).level] ?? 1;
export const canHost = (s: GameState, userId: string) => isManager(s, userId) || s.meeting.hostId === userId;

export function weeklyStreakOf(s: GameState, userId: string, now: Date): number {
  const weeks = new Set(s.logs.filter(l => l.userId === userId && lmById(l.lmId)?.frequency === 'weekly').map(l => l.occ));
  let k = isoWeekKey(now); let d = now; if (!weeks.has(k)) { d = new Date(now.getTime() - 7 * 86400000); k = isoWeekKey(d); }
  let n = 0; while (weeks.has(k) && n < 60) { n++; d = new Date(d.getTime() - 7 * 86400000); k = isoWeekKey(d); }
  return n;
}

export interface Period { key: string; from: string; to: string }
const addDays = (k: string, n: number) => { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** ISO week (Mon–Sun) as BKK date keys. */
export const weekPeriod = (week: string): Period => { const [y, w] = week.split('-W').map(Number); const jan4 = new Date(Date.UTC(y, 0, 4)); const mon = addDays(jan4.toISOString().slice(0, 10), -((jan4.getUTCDay() + 6) % 7) + (w - 1) * 7); return { key: 'w' + week, from: mon, to: addDays(mon, 6) }; };
export const monthPeriod = (month: string): Period => ({ key: 'm' + month, from: month + '-01', to: month + '-31' });
/** LM completion % for a set of players over a period (up to today). Daily LM = expected every workday; weekly LM = expected once a week,
 *  counted on its Friday deadline; event LMs are extra and never expected. Same rule for every player and team, so team size,
 *  number of LMs and daily/weekly mix never change the ratio. */
export function lmPctOf(s: GameState, players: User[], now: Date, period: Period) {
  const today = bkkDateKey(now); let exp = 0, ok = 0;
  const done = memo(s, 'lmset', () => new Set(s.logs.flatMap(l => [`${l.userId}|${l.lmId}|${l.dateKey}`, `${l.userId}|${l.lmId}|${l.occ}`])));
  const end = period.to < today ? period.to : today;
  for (let k = period.from < SEASON_START ? SEASON_START : period.from; k <= end; k = addDays(k, 1)) {
    if (!isWorkday(k)) continue;
    const wk = new Date(k + 'T05:00:00Z').getUTCDay() === 5 ? isoWeekKey(new Date(k + 'T05:00:00Z')) : '';
    for (const m of players) for (const id of m.activeLmIds) {
      const f = lmById(id)?.frequency;
      if (f === 'daily') { exp++; if (done.has(`${m.id}|${id}|${k}`)) ok++; }
      else if (f === 'weekly' && wk) { exp++; if (done.has(`${m.id}|${id}|${wk}`)) ok++; }
    }
  }
  return { done: ok, exp, pct: exp ? Math.round((ok / exp) * 1000) / 10 : 0 };
}
export function deptLmPct(s: GameState, deptId: DeptId, now: Date, period: Period) {
  return memo(s, `dpct|${deptId}|${bkkDateKey(now)}|${period.key}`, () =>
    lmPctOf(s, s.users.filter(u => u.deptId === deptId && u.status === 'approved' && u.role === 'player'), now, period));
}
export const playerLmPct = (s: GameState, u: User, now: Date, period: Period) => memo(s, `ppct|${u.id}|${bkkDateKey(now)}|${period.key}`, () => lmPctOf(s, [u], now, period));
/** Departments ranked by LM completion % in a period (tie → higher average points per member). */
export function deptRankByPct(s: GameState, now: Date, period: Period, points: (e: LedgerEntry) => boolean) {
  return DEPARTMENTS.map(d => ({ d, pct: deptLmPct(s, d.id, now, period).pct, avg: deptAvgPoints(s, d.id, points).avg })).sort((a, b) => b.pct - a.pct || b.avg - a.avg);
}

/** Members' average points this week: fair across departments of different size. */
export function deptAvgPoints(s: GameState, deptId: DeptId, filter: (e: LedgerEntry) => boolean) {
  const members = s.users.filter(u => u.deptId === deptId && u.status === 'approved' && u.role === 'player');
  const total = s.ledger.filter(e => e.deptId === deptId && e.coins > 0 && !e.duel && !e.fb && filter(e) && members.some(m => m.id === e.userId)).reduce((a, e) => a + e.coins, 0);
  return { total, members: members.length, avg: members.length ? Math.round(total / members.length) : 0 };
}

/** Per-department completion % for each of the last n workdays (oldest first) — continuity strip. */
export function deptDailyStrip(s: GameState, deptId: DeptId, now: Date, n = 10) {
  const members = s.users.filter(u => u.deptId === deptId && u.status === 'approved' && u.role === 'player');
  const out: { date: string; pct: number | null }[] = []; let k = bkkDateKey(now);
  while (out.length < n) {
    if (isWorkday(k)) {
      let exp = 0, done = 0;
      for (const m of members) for (const id of m.activeLmIds) { if (lmById(id)?.frequency !== 'daily') continue; exp++; if (s.logs.some(l => l.userId === m.id && l.lmId === id && l.dateKey === k)) done++; }
      out.push({ date: k, pct: exp ? Math.round((done / exp) * 100) : null });
    }
    k = prevDateKey(k);
  }
  return out.reverse();
}

export function disciplinedPlayers(s: GameState, now: Date, n = 5) {
  return s.users.filter(u => u.status === 'approved' && u.role === 'player')
    .map(u => ({ user: u, streak: streakOf(s, u.id, now) })).filter(x => x.streak > 0)
    .sort((a, b) => b.streak - a.streak).slice(0, n);
}

/** Selling back returns exactly what the team paid (same price as bought). */
export const decoRefund = (x: PlacedDeco) => x.paid ?? DECORATIONS.find(d => d.id === x.decoId)?.cost ?? 0;

/** Equal LM pay for everyone: a full week of one's own daily + weekly LMs is worth the same as 2 daily LMs × 5 days
 *  (= 100 coins / 100 bricks before the team-level multiplier), whatever the number or mix of LMs. Returns the multiplier per LM tick. */
/** Round a running total to a whole number, ignoring float noise (16.666…×6 = 100). */
export const carryRound = (n: number) => Math.round(Math.round(n * 1e6) / 1e6);
/** v0.20.3: max LM pay per person per week before the team-level multiplier (a full week of own LMs = 100). */
export const LM_WEEK_CAP = 100;
export function lmShare(u: User, dayKey = '9999-12-31') {
  const fs = u.activeLmIds.map(id => lmById(id)?.frequency); const slots = fs.filter(f => f === 'daily').length * workdaysPerWeek(dayKey) + fs.filter(f => f === 'weekly').length;
  return slots ? 10 / slots : 1;
}

// ---------- reducer ----------
/** Observers (executives / DDP team) watch and join meetings but never log LMs, spend team bricks or count toward a department. */
const OBSERVER_BLOCKED = new Set<Action['type']>(['donate', 'teamLevelUp', 'setActiveLms', 'logLm', 'buyDecoration', 'placeDecoration', 'storeDecoration', 'sellDecoration', 'logCases', 'buyFireworks', 'nudge', 'claimSanta', 'completeSpecial', 'commit', 'reportIssue', 'setHand', 'buyShield', 'duel', 'answerDuelQuiz', 'buyCosmetic', 'sellCosmetic', 'setPet']);
/** v0.22: Sunday is a rest day — no LMs and no daily-mission rewards (weekly totals are spread over Mon–Sat). */
export const REST_MSG = 'วันอาทิตย์เป็นวันพัก 😴 ไม่ต้องทำ LM หรือภารกิจ พรุ่งนี้ค่อยลุยกันใหม่';
const REST_BLOCKED = new Set<Action['type']>(['logLm', 'readBoard', 'answerQuiz', 'nudge', 'logCases', 'duel']);
export const CLOSED_MSG = 'บัญชีนี้ปิดแล้ว (ลาออก) ขอบคุณที่ร่วมเดินทางกับ HAVI Solution ✈️';
const RESIGNED_OK = new Set<Action['type']>(['goOffline', 'removeUser']);
/** v0.27: people who left, oldest first: their name cards on the Thank-you Station board. */
export const resignedUsers = (s: GameState) => s.users.filter(u => u.status === 'resigned').sort((a, b) => (a.resignedAt ?? '').localeCompare(b.resignedAt ?? ''));
const actorOf = (a: Action): string | undefined => (a as any).userId ?? (a as any).by ?? (a as any).from ?? (a as any).issue?.by;
/** In the city right now: the game was open within the last 2.5 minutes (ticks every minute while visible). */
export const isOnline = (s: GameState, userId: string, now: Date) => { const t = s.seen?.[userId]; return !!t && now.getTime() - Date.parse(t) < 150_000; };
export const isObserver = (s: GameState, id?: string) => !!id && userById(s, id)?.role === 'observer';
export function applyAction(s: GameState, a: Action): { state: GameState; error?: string } {
  setLmRegistry(s.lmCustom);
  if (OBSERVER_BLOCKED.has(a.type) && isObserver(s, actorOf(a))) return { state: s, error: 'ผู้สังเกตการณ์ดูได้อย่างเดียว ไม่ต้องทำ LM และไม่ใช้เหรียญหรืออิฐ' };
  if (REST_BLOCKED.has(a.type) && (a as any).at && isRestDay(new Date((a as any).at))) return { state: s, error: REST_MSG };
  if (!RESIGNED_OK.has(a.type) && userById(s, actorOf(a) ?? '')?.status === 'resigned') return { state: s, error: CLOSED_MSG };
  const r = applyActionInner(s, a);
  return r.error ? r : { state: teamGiftCheck(withFullLmSets(fairBricks(s, r.state)), a) };
}
/** v0.21 (Dew): trial week Mon 14 – Fri 18 Dec 2026. A team whose every approved player enters the game and finishes all
 *  their daily LMs that day gets +1 team level for free (no bricks/fund), once per day, granted automatically. */
export const TRIAL_LEVEL_GIFT = { from: '2026-12-14', to: '2026-12-18' };
export function teamGiftMet(s: GameState, deptId: DeptId, day: string) {
  const members = s.users.filter(u => u.role === 'player' && u.status === 'approved' && u.deptId === deptId);
  return members.length > 0 && members.every(u => activeOn(s, u.id, day) && pendingDailyLms(s, u.id, day).length === 0);
}
function teamGiftCheck(s: GameState, a: Action): GameState {
  const at = (a as any).at as string | undefined; if (!at) return s;
  const t = new Date(at); if (isNaN(t.getTime())) return s;
  const day = bkkDateKey(t); if (day < TRIAL_LEVEL_GIFT.from || day > TRIAL_LEVEL_GIFT.to) return s;
  let out = s;
  for (const d of DEPARTMENTS) {
    const got = out.teamGiftDays?.[d.id] ?? []; if (got.includes(day) || !teamGiftMet(out, d.id, day)) continue;
    const lv = Math.min(TEAM_MAX_LEVEL, (out.teamLv?.[d.id] ?? 1) + 1);
    out = { ...out, teamLv: { ...(out.teamLv ?? {}), [d.id]: lv }, teamGiftDays: { ...(out.teamGiftDays ?? {}), [d.id]: [...got, day] } };
  }
  return out;
}
/** New bricks a member earned in this action are scaled by the headcount factor (team-wide gifts and awards stay as they are). */
function fairBricks(prev: GameState, next: GameState): GameState {
  if (next.ledger.length <= prev.ledger.length) return next;
  let changed = false;
  const ledger = next.ledger.map((e, i) => {
    if (i < prev.ledger.length || e.fair || e.gift || !e.userId || e.bricks <= 0) return e;
    const u = userById(next, e.userId); if (!u || u.role !== 'player' || u.deptId !== e.deptId) return e; // team awards from the Manager stay as given
    changed = true; return { ...e, bricks: round1(e.bricks * headcountFactor(next, e.deptId)), fair: true };
  });
  return changed ? { ...next, ledger } : next;
}
/** Dew 2026-12-09: every approved staff member without LMs gets the full LM set of their department automatically (the head can still adjust per person). */
function withFullLmSets(s: GameState): GameState {
  if (!s.users.some(u => u.role === 'player' && u.status === 'approved' && !u.activeLmIds.length)) return s;
  return { ...s, users: s.users.map(u => (u.role === 'player' && u.status === 'approved' && !u.activeLmIds.length ? { ...u, activeLmIds: activeLms(u.deptId).map(l => l.id) } : u)) };
}
function applyActionInner(s: GameState, a: Action): { state: GameState; error?: string } {
  const fail = (error: string) => ({ state: s, error });
  const ok = (patch: Partial<GameState>) => ({ state: { ...s, ...patch } });
  switch (a.type) {
    case 'register': {
      if (s.users.some(u => u.username.toLowerCase() === a.user.username.toLowerCase())) return fail('ชื่อผู้ใช้นี้ถูกใช้แล้ว');
      // only the very first account may be a manager; everyone else signs up as staff or observer and waits for approval
      const role = a.user.role === 'manager' && s.users.some(u => u.role === 'manager') ? 'player' : (a.user.role ?? 'player');
      return ok({ users: [...s.users, { ...a.user, role, status: role === 'manager' ? 'approved' : 'pending', activeLmIds: [], owned: [] }] });
    }
    case 'approveUser':
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      return ok({ users: s.users.map(u => (u.id === a.userId ? { ...u, status: 'approved', ...(a.day && !u.joinedOn ? { joinedOn: a.day } : {}) } : u)) });
    case 'setJoinedOn': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.day)) return fail('วันที่ไม่ถูกต้อง');
      if (!userById(s, a.userId)) return fail('ไม่พบผู้ใช้');
      return ok({ users: s.users.map(u => (u.id === a.userId ? { ...u, joinedOn: a.day } : u)) });
    }
    case 'setActiveLms': {
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      if (u.lmSetBy) return fail('หัวหน้าแผนกกำหนด LM ให้แล้ว ขอเปลี่ยนได้ที่หัวหน้า');
      const ids = [...new Set(a.lmIds)];
      if (ids.some(id => lmById(id)?.deptId !== u.deptId)) return fail('เลือก LM ของแผนกตัวเองเท่านั้น');
      const min = minLmsFor(u.deptId, s.deptMinLms?.[u.deptId]); if (ids.length < min) return fail(`เลือก LM อย่างน้อย ${min} ข้อ`);
      return ok({ users: s.users.map(x => (x.id === u.id ? { ...x, activeLmIds: ids } : x)) });
    }
    case 'assignLms': {
      const u = userById(s, a.userId); if (!u || u.role !== 'player') return fail('ไม่พบพนักงาน');
      if (!isManager(s, a.by) && s.deptHead?.[u.deptId] !== a.by) return fail('เฉพาะหัวหน้าแผนกหรือ Manager');
      const ids = [...new Set(a.lmIds)];
      if (ids.some(id => { const l = lmById(id); return !l || l.deptId !== u.deptId || l.retired; })) return fail('เลือก LM ของแผนกนั้นเท่านั้น');
      if (!ids.length) return fail('ต้องมี LM อย่างน้อย 1 ข้อ');
      return ok({ users: s.users.map(x => (x.id === u.id ? { ...x, activeLmIds: ids, lmSetBy: a.by, lmSetAt: a.at } : x)),
        lmAssigns: [...(s.lmAssigns ?? []), { by: a.by, userId: u.id, lmIds: ids, at: a.at }] });
    }
    case 'buyCosmetic': {
      const u = userById(s, a.userId); const c = COSMETICS.find(x => x.id === a.itemId);
      if (!u || !c) return fail('ไม่พบไอเทม');
      if (c.price === 0 || u.owned.includes(c.id) || u.role === 'manager') return fail('มีไอเทมนี้แล้ว');
      if (playerLevel(s, u.id).level < c.minLevel) return fail(`ปลดล็อกที่ Lv${c.minLevel}`);
      if (coinsOf(s, u.id) < c.price) return fail('เหรียญไม่พอ');
      return ok({ spentCoins: { ...s.spentCoins, [u.id]: (s.spentCoins[u.id] ?? 0) + c.price }, users: s.users.map(x => (x.id === u.id ? { ...x, owned: [...x.owned, c.id] } : x)) });
    }
    case 'sellCosmetic': { // v0.23 (Dew): sell a bought costume back for exactly its price
      const u = userById(s, a.userId); const c = COSMETICS.find(x => x.id === a.itemId);
      if (!u || !c) return fail('ไม่พบไอเทม');
      if (u.role === 'manager' || c.price <= 0 || !u.owned.includes(c.id)) return fail('ขายคืนได้เฉพาะชุดที่ซื้อด้วยเหรียญ');
      const av = { ...u.avatar } as any; if (av[c.slot] === c.id) delete av[c.slot];
      return ok({ spentCoins: { ...s.spentCoins, [u.id]: (s.spentCoins[u.id] ?? 0) - c.price },
        users: s.users.map(x => (x.id === u.id ? { ...x, owned: x.owned.filter(o => o !== c.id), avatar: av } : x)) });
    }
    case 'setAvatar': {
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      for (const slot of ['hat', 'face', 'back', 'suit', 'hand'] as const) {
        const id = a.avatar[slot]; if (!id) continue; const c = COSMETICS.find(x => x.id === id);
        if (!c || c.slot !== slot) return fail('ไอเทมไม่ถูกต้อง');
        if (u.role !== 'manager' && (playerLevel(s, u.id).level < c.minLevel || (c.price > 0 && !u.owned.includes(id)))) return fail('ยังไม่ได้ปลดล็อกไอเทมนี้');
      }
      return ok({ users: s.users.map(x => (x.id === a.userId ? { ...x, avatar: a.avatar } : x)) });
    }
    case 'logLm': {
      const u = userById(s, a.userId);
      if (!u || u.status !== 'approved') return fail('บัญชีรอ Manager อนุมัติ');
      const lm = u.activeLmIds.includes(a.lmId) ? lmById(a.lmId) : undefined; if (!lm) return fail('LM นี้ไม่ได้อยู่ในภารกิจของคุณ');
      if (a.comp && (s as any).__compBy !== true) return fail('เฉพาะ Manager');
      if (!a.comp && lm.kind === 'quantity' && (a.value === undefined || !(a.value >= 0))) return fail('กรอกจำนวนให้ถูกต้อง');
      const now = new Date(a.at); const occ = occurrenceKey(lm.frequency, now);
      const key = `${u.id}|${lm.id}|${occ}`;
      if (s.logs.some(l => l.key === key)) return fail('บันทึกแล้วสำหรับรอบนี้');
      const logs = [...s.logs, { key, userId: u.id, lmId: lm.id, deptId: u.deptId, occ, dateKey: bkkDateKey(now), value: a.comp ? undefined : a.value, at: a.at, ...(a.comp ? { comp: true } : {}) }];
      const mult = levelMult(s, u.deptId, now);
      const share = lmShare(u, bkkDateKey(now)); const late = lm.frequency === 'weekly' && !beforeFridayMeeting(now) ? REWARD.lmWeeklyLate / REWARD.lmWeeklyOnTime : 1;
      const base = lm.frequency === 'event' ? REWARD.lmDaily : REWARD.lmDaily * share * late;
      // v0.20.2 carry-over rounding: pay whole numbers, but carry each person's remainder within the week so a full week
      // pays exactly the planned total (e.g. 100) whatever the number of LMs or team-level multiplier.
      // v0.20.3 (Dew): event LMs count inside the same weekly LM cap (100 before multiplier) as everyone else.
      const wk = isoWeekKey(now); let sumC = 0, sumB = 0, sumBase = 0;
      for (const e of s.ledger) if (e.lmExact && e.userId === u.id && isoWeekKey(new Date(e.at)) === wk) { sumC += e.lmExact[0]; sumB += e.lmExact[1]; sumBase += e.lmBase ?? 0; }
      const allowed = Math.max(0, Math.min(base, LM_WEEK_CAP - sumBase)); const ratio = base > 0 ? allowed / base : 0; const capped = allowed < base - 1e-9;
      const exC = allowed * mult; const exB = REWARD.lmBricks * (lm.frequency === 'event' ? 1 : share) * ratio * mult;
      const ledger = [...s.ledger, { userId: u.id, deptId: u.deptId, coins: carryRound(sumC + exC) - carryRound(sumC), bricks: carryRound(sumB + exB) - carryRound(sumB), lmExact: [exC, exB] as [number, number], lmBase: allowed, reason: `LM ${lm.code}${mult > 1 ? ` ×${mult}` : ''}${a.comp ? ' (ชดเชยระบบขัดข้อง)' : ''}${capped ? ' (ครบเพดาน LM สัปดาห์นี้)' : ''}`, at: a.at }];
      const after2 = { ...s, logs };
      if (lm.frequency === 'daily') {
        const before = streakOf(s, u.id, now); const after = streakOf(after2, u.id, now);
        if (after > before && after % workdaysPerWeek(bkkDateKey(now)) === 0) // a full work week in a row (6 from 14 Dec 2026)
          ledger.push({ userId: u.id, deptId: u.deptId, coins: REWARD.dailyStreakBonus, bricks: 0, reason: `ต่อเนื่อง ${after} วัน`, at: a.at });
      } else if (lm.frequency === 'weekly') {
        const before = weeklyStreakOf(s, u.id, now); const after = weeklyStreakOf(after2, u.id, now);
        if (after > before && after % REWARD.weeklyStreakEvery === 0)
          ledger.push({ userId: u.id, deptId: u.deptId, coins: REWARD.weeklyStreakBonus, bricks: 0, reason: `รายสัปดาห์ต่อเนื่อง ${after} สัปดาห์`, at: a.at });
      }
      if (lm.frequency === 'daily') {
        const day = bkkDateKey(now);
        if (pendingDailyLms({ ...s, logs }, u.id, day).length === 0)
          for (const n of (s.nudges ?? []).filter(n => n.to === u.id && bkkDateKey(new Date(n.at)) === day)) {
            const helper = userById(s, n.from); const reason = `ช่วยเพื่อน ${u.gameName}`;
            if (helper?.role === 'player' && !ledger.some(e => e.userId === helper.id && e.reason === reason && bkkDateKey(new Date(e.at)) === day))
              ledger.push({ userId: helper.id, deptId: helper.deptId, coins: REWARD.helpFriend, bricks: 0, reason, at: a.at });
          }
      }
      return ok({ logs, ledger });
    }
    case 'buyDecoration': {
      const u = userById(s, a.userId); const d = DECORATIONS.find(x => x.id === a.decoId);
      if (!u || u.status !== 'approved' || !d) return fail('ซื้อไม่ได้');
      const tl = teamLevel(s, u.deptId, new Date(a.at)).level;
      if (tl < d.minLevel) return fail(`ทีมต้องถึง Lv${d.minLevel} ก่อน`);
      if (bricksOf(s, u.deptId) < d.cost) return fail('อิฐทีมไม่พอ');
      const inst: PlacedDeco = { id: `${a.at}-${u.id}`, deptId: u.deptId, decoId: d.id, by: u.id, at: a.at, paid: d.cost };
      const mine = s.decorations.filter(x => x.deptId === u.deptId && !x.stored);
      const lay = layoutZone([...mine, inst], teamStage(tl)); const spot = lay.placed.find(x => x.id === inst.id);
      // zone full → the item goes to the team's storage instead of failing
      const placed: PlacedDeco = spot ? { ...inst, gx: spot.gx, gz: spot.gz } : { ...inst, stored: true };
      return ok({ spent: { ...s.spent, [u.deptId]: s.spent[u.deptId] + d.cost }, decorations: [...s.decorations, placed] });
    }
    case 'placeDecoration': {
      const u = userById(s, a.userId); const inst = s.decorations.find(x => x.id === a.instId);
      if (!u || !inst || (u.deptId !== inst.deptId && u.role !== 'manager')) return fail('จัดวางได้เฉพาะโซนทีมตัวเอง');
      const tl = teamLevel(s, inst.deptId, a.at ? new Date(a.at) : new Date()).level;
      const others = s.decorations.filter(x => x.deptId === inst.deptId && x.id !== inst.id && !x.stored);
      const lay = layoutZone(others, teamStage(tl));
      if (!lay.fits(inst.decoId, a.gx, a.gz)) return fail('วางตรงนี้ไม่ได้ (ทับของอื่น บ้าน หรือที่ยืนของทีม)');
      return ok({ decorations: s.decorations.map(x => (x.id === inst.id ? { ...x, gx: a.gx, gz: a.gz, stored: undefined, ...(a.rot != null ? { rot: ((Math.round(a.rot) % 4) + 4) % 4 } : {}) } : x)) });
    }
    case 'rotateDecoration': { // v0.24: turn 90° clockwise; square footprint, so the spot stays valid
      const u = userById(s, a.userId); const inst = s.decorations.find(x => x.id === a.instId);
      if (!u || !inst || (u.deptId !== inst.deptId && u.role !== 'manager')) return fail('หมุนได้เฉพาะของในโซนทีมตัวเอง');
      return ok({ decorations: s.decorations.map(x => (x.id === inst.id ? { ...x, rot: ((x.rot ?? 0) + 1) % 4 } : x)) });
    }
    case 'storeDecoration': {
      const u = userById(s, a.userId); const inst = s.decorations.find(x => x.id === a.instId);
      if (!u || !inst || (u.deptId !== inst.deptId && u.role !== 'manager')) return fail('จัดเก็บได้เฉพาะของโซนทีมตัวเอง');
      if (inst.stored) return fail('ของชิ้นนี้อยู่ในคลังแล้ว');
      return ok({ decorations: s.decorations.map(x => (x.id === inst.id ? { ...x, stored: true, gx: undefined, gz: undefined } : x)) });
    }
    case 'sellDecoration': {
      const u = userById(s, a.userId); const inst = s.decorations.find(x => x.id === a.instId);
      if (!u || !inst || (u.deptId !== inst.deptId && u.role !== 'manager')) return fail('ขายคืนได้เฉพาะของโซนทีมตัวเอง');
      const refund = decoRefund(inst);
      return ok({ spent: { ...s.spent, [inst.deptId]: s.spent[inst.deptId] - refund }, decorations: s.decorations.filter(x => x.id !== inst.id) });
    }
    case 'buyFireworks': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return fail('ไม่ได้รับอนุญาต');
      if (bricksOf(s, u.deptId) < FIREWORKS_COST) return fail('อิฐทีมไม่พอ');
      return ok({ spent: { ...s.spent, [u.deptId]: s.spent[u.deptId] + FIREWORKS_COST },
        fx: [...s.fx.slice(-40), { id: a.id, kind: 'fireworks', userId: u.id, deptId: u.deptId, at: a.at }] });
    }
    case 'emoji': {
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      const recent = s.fx.filter(f => f.userId === u.id && f.kind === 'emoji' && Date.parse(a.at) - Date.parse(f.at) < 1000);
      if (recent.length) return fail('ช้าลงหน่อย');
      const fx = [...s.fx.slice(-40), { id: a.id, kind: 'emoji' as const, userId: u.id, deptId: u.deptId, emoji: a.emoji, at: a.at }];
      const day = bkkDateKey(new Date(a.at)); const inMeet = s.inMeeting.includes(u.id) && !!s.attendance[day]?.[u.id];
      const given = s.ledger.filter(e => e.userId === u.id && e.reason === 'Reaction' && bkkDateKey(new Date(e.at)) === day).length;
      if (!inMeet || u.role !== 'player' || given >= REWARD.reactionCap) return ok({ fx });
      return ok({ fx, ledger: [...s.ledger, { userId: u.id, deptId: u.deptId, coins: REWARD.reaction, bricks: 0, reason: 'Reaction', at: a.at }] });
    }
    case 'createQuest':
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      return ok({ quests: [...s.quests, { ...a.quest, completedBy: [] }] });
    case 'completeQuest': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const q = s.quests.find(x => x.id === a.questId); const u = userById(s, a.userId);
      if (!q || !u || q.completedBy.includes(u.id)) return fail('ให้รางวัลไปแล้ว');
      if (u.role === 'observer') return fail('ผู้สังเกตการณ์ไม่รับเหรียญหรืออิฐ');
      return ok({ quests: s.quests.map(x => (x.id === q.id ? { ...x, completedBy: [...x.completedBy, u.id] } : x)),
        ledger: [...s.ledger, { userId: u.id, deptId: u.deptId, coins: q.rewardCoins, bricks: q.rewardBricks, reason: `Quest: ${q.titleTh}`, at: a.at }],
        // award ceremony on the plaza stage: recipient steps up beside the Manager + golden fireworks
        fx: [...s.fx.slice(-40), { id: `award-${a.at}-${u.id}`, kind: 'award' as const, userId: u.id, deptId: u.deptId, text: q.titleTh, by: a.by, at: a.at }] });
    }
    case 'joinMeeting': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return fail('บัญชีรออนุมัติ');
      if (!s.meeting.open && !canHost(s, u.id)) return fail('ลานประชุมยังไม่เปิด รอ Manager หรือผู้ดำเนินการประชุมเปิดประชุมก่อนนะ');
      const now = new Date(a.at); const day = bkkDateKey(now);
      const inMeeting = s.inMeeting.includes(u.id) ? s.inMeeting : [...s.inMeeting, u.id];
      if (!s.meeting.open || s.attendance[day]?.[u.id]) return ok({ inMeeting });
      const st = joinStatus(s.meeting.openedAt!, now);
      const attendance = { ...s.attendance, [day]: { ...(s.attendance[day] ?? {}), [u.id]: st } };
      if (u.role !== 'player') return ok({ inMeeting, attendance });
      const label = { early: 'เข้าประชุมก่อนเวลา', on_time: 'เข้าประชุมตรงเวลา', late: 'เข้าประชุม (ช้า)' }[st];
      const ledger = [...s.ledger, { userId: u.id, deptId: u.deptId, coins: REWARD.meeting[st], bricks: st === 'late' ? 0 : REWARD.meetingBricks, reason: label, at: a.at }];
      const fridays = fridaysOfMonth(now);
      if (fridays[fridays.length - 1] === day && fridays.every(f => attendance[f]?.[u.id]))
        ledger.push({ userId: u.id, deptId: u.deptId, coins: REWARD.fullMonthAttendance, bricks: 0, reason: 'เข้าประชุมครบทั้งเดือน', at: a.at });
      return ok({ inMeeting, attendance, ledger });
    }
    case 'openMeeting': {
      if (!canHost(s, a.by)) return fail('เฉพาะ Manager หรือผู้ดำเนินการประชุม');
      if (s.meeting.open) return fail('เปิดประชุมอยู่แล้ว');
      return ok({ meeting: { ...s.meeting, open: true, openedAt: a.at, openedBy: a.by, date: bkkDateKey(new Date(a.at)) } });
    }
    case 'revealTop': { // v0.25: Manager presses RUN (locks the result + pays prizes), then each press reveals the next place: 3rd → 2nd → 1st
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if (!s.meeting.open) return fail('เปิดประชุมก่อน แล้วค่อยกด RUN');
      const r0 = s.meeting.reveal;
      if (r0 && r0.shown >= r0.top.length) return fail('ประกาศครบแล้ว');
      const ledger = [...s.ledger];
      let rv: Reveal;
      if (!r0) {
        const top = roundRanking(s, new Date(a.at)).filter(r => r.total > 0).slice(0, 3);
        if (!top.length) return fail('รอบนี้ยังไม่มีใครได้คะแนน');
        ledger.push(...top.map((r, i) => ({ userId: r.userId, deptId: userById(s, r.userId)!.deptId, coins: ROUND_PRIZE[i], bricks: 0, reason: `ที่ ${i + 1} ประจำสัปดาห์`, at: a.at })));
        rv = { at: a.at, by: a.by, top, shown: 0, shownAt: [] };
      } else rv = r0;
      const place = rv.top.length - 1 - rv.shown; // index into top: last place first
      const w = rv.top[place]; const u = userById(s, w.userId);
      const next: Reveal = { ...rv, shown: rv.shown + 1, shownAt: [...rv.shownAt, a.at] };
      return ok({ ledger, meeting: { ...s.meeting, reveal: next },
        fx: [...s.fx.slice(-40), { id: `rank-${rv.at}-${place}`, kind: 'rank' as const, rank: place + 1, userId: w.userId, deptId: u?.deptId ?? 'solution', at: a.at }] });
    }
    case 'closeMeeting': {
      if (!canHost(s, a.by)) return fail('เฉพาะ Manager หรือผู้ดำเนินการประชุม');
      if (!s.meeting.open) return fail('ยังไม่ได้เปิดประชุม');
      const now = new Date(a.at); const locked = s.meeting.reveal; // v0.25: RUN already locked + paid the top 3
      const top = locked ? locked.top : roundRanking(s, now).filter(r => r.total > 0).slice(0, 3);
      const ledger = locked ? [...s.ledger] : [...s.ledger, ...top.map((r, i) => ({ userId: r.userId, deptId: userById(s, r.userId)!.deptId, coins: ROUND_PRIZE[i], bricks: 0, reason: `ที่ ${i + 1} ประจำสัปดาห์`, at: a.at }))];
      const round: Round = { id: a.id, from: roundStart(s), closedAt: a.at, by: a.by, top };
      const wk = isoWeekKey(now); let weeksClosed = s.weeksClosed;
      if (!weeksClosed.includes(wk)) { // best department by LM % still gets its weekly team bricks
        const best = deptRankByPct(s, now, weekPeriod(wk), e => isoWeekKey(new Date(e.at)) === wk)[0];
        if (best && best.pct > 0) ledger.push({ userId: a.by, deptId: best.d.id, coins: 0, bricks: REWARD.weeklyTopDeptBricks, reason: 'แผนกทำ LM ได้ % สูงสุดประจำสัปดาห์', at: a.at });
        weeksClosed = [...weeksClosed, wk];
      }
      const keep = s.inMeeting.filter(id => userById(s, id)?.role === 'manager');
      return ok({ ledger, weeksClosed, rounds: [...(s.rounds ?? []), round], inMeeting: keep, meeting: { ...s.meeting, open: false, current: -1, reveal: undefined } });
    }
    case 'leaveMeeting':
      return ok({ inMeeting: s.inMeeting.filter(id => id !== a.userId) });
    case 'chat': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return fail('ไม่ได้รับอนุญาต');
      const text = a.text.replace(/\s+/g, ' ').trim();
      if (!text) return fail('พิมพ์ข้อความก่อนส่ง');
      if ([...text].length > CHAT_MAX) return fail(`ข้อความยาวได้ไม่เกิน ${CHAT_MAX} ตัวอักษร`);
      const last = [...(s.chats ?? [])].reverse().find(c => c.userId === u.id);
      if (last && Date.parse(a.at) - Date.parse(last.at) < CHAT_GAP_MS) return fail('ส่งถี่ไป รอสักครู่นะ');
      return ok({ chats: [...(s.chats ?? []), { id: a.id, userId: u.id, text, at: a.at }].slice(-CHAT_KEEP) });
    }
    case 'deleteChat': {
      if (userById(s, a.by)?.role !== 'manager') return fail('เฉพาะ Manager ลบข้อความได้');
      return ok({ chats: (s.chats ?? []).filter(c => c.id !== a.chatId) });
    }
    case 'commit':
      if (!a.text.trim()) return fail('พิมพ์สิ่งที่จะทำ');
      return ok({ commitments: [...s.commitments, { id: a.id, userId: a.userId, weekKey: isoWeekKey(new Date(a.at)), text: a.text.trim() }] });
    case 'reportIssue': {
      const u = userById(s, a.issue.userId); if (!u || u.status !== 'approved') return fail('ไม่ได้รับอนุญาต');
      if (!a.issue.title.trim() || !a.issue.fix.trim()) return fail('กรอกปัญหาและแนวทางแก้ไข');
      return ok({ issues: [...s.issues, { ...a.issue, title: a.issue.title.trim(), detail: a.issue.detail.trim(), fix: a.issue.fix.trim(), deptId: u.deptId, status: 'open' }] });
    }
    case 'setIssueStatus':
      if (!canHost(s, a.by)) return fail('เฉพาะ Manager หรือผู้ดำเนินการประชุม');
      return ok({ issues: s.issues.map(i => (i.id === a.issueId ? { ...i, status: a.status, note: a.note ?? i.note } : i)) });
    case 'setHost':
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      return ok({ meeting: { ...s.meeting, hostId: a.hostId, date: a.date, current: -1 } });
    case 'setMeetingOrder':
      if (!canHost(s, a.by)) return fail('เฉพาะผู้ดำเนินการประชุม');
      if (a.order.length !== DEPARTMENTS.length || new Set(a.order).size !== DEPARTMENTS.length) return fail('ลำดับต้องครบ 4 แผนก');
      return ok({ meeting: { ...s.meeting, order: a.order, current: -1 } });
    case 'showDept':
      if (!canHost(s, a.by)) return fail('เฉพาะผู้ดำเนินการประชุม');
      return ok({ meeting: { ...s.meeting, current: Math.max(-1, Math.min(DEPARTMENTS.length - 1, a.index)) } });
    case 'closeWeek': {
      if (!canHost(s, a.by)) return fail('เฉพาะ Manager หรือผู้ดำเนินการประชุม');
      const now = new Date(a.at); const wk = isoWeekKey(now);
      if (s.weeksClosed.includes(wk)) return fail('แจกรางวัลสัปดาห์นี้ไปแล้ว');
      const inWeek = (e: LedgerEntry) => isoWeekKey(new Date(e.at)) === wk;
      const ledger = [...s.ledger];
      for (const d of DEPARTMENTS) {
        const top = ranking(s, inWeek, d.id)[0];
        if (top && top.points > 0) ledger.push({ userId: top.user.id, deptId: d.id, coins: REWARD.weeklyTopPlayer, bricks: 0, reason: 'ที่ 1 ของแผนกประจำสัปดาห์', at: a.at });
      }
      const best = deptRankByPct(s, new Date(a.at), weekPeriod(wk), inWeek)[0];
      if (best && best.pct > 0) ledger.push({ userId: a.by, deptId: best.d.id, coins: 0, bricks: REWARD.weeklyTopDeptBricks, reason: 'แผนกทำ LM ได้ % สูงสุดประจำสัปดาห์', at: a.at });
      return ok({ ledger, weeksClosed: [...s.weeksClosed, wk] });
    }
    case 'nudge': {
      const f = userById(s, a.from), t = userById(s, a.to);
      if (!f || !t || f.status !== 'approved' || t.status !== 'approved' || f.id === t.id) return fail('สะกิดไม่ได้');
      if (f.deptId !== t.deptId && f.role !== 'manager') return fail('สะกิดได้เฉพาะเพื่อนร่วมทีม');
      const day = bkkDateKey(new Date(a.at));
      if (pendingDailyLms(s, t.id, day).length === 0) return fail(`${t.gameName} ทำ LM วันนี้ครบแล้ว 👍`);
      if ((s.nudges ?? []).some(n => n.from === f.id && n.to === t.id && bkkDateKey(new Date(n.at)) === day)) return fail('วันนี้สะกิดคนนี้ไปแล้ว');
      return ok({ nudges: [...(s.nudges ?? []).slice(-200), { from: f.id, to: t.id, at: a.at }] });
    }
    case 'claimSanta': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return fail('ไม่ได้รับอนุญาต');
      if (festivalOf(new Date(a.at)) !== 'christmas') return fail('ซานต้ากลับขั้วโลกเหนือแล้ว');
      const day = bkkDateKey(new Date(a.at));
      if (s.ledger.some(e => e.userId === u.id && e.reason === 'Santa' && bkkDateKey(new Date(e.at)) === day)) return fail('วันนี้รับของขวัญจากซานต้าแล้ว พรุ่งนี้มาใหม่นะ 🎅');
      return ok({ ledger: [...s.ledger, { userId: u.id, deptId: u.deptId, coins: 0, bricks: SANTA_BRICKS, reason: 'Santa', at: a.at }] });
    }
    case 'readBoard': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return ok({});
      const day = bkkDateKey(new Date(a.at)); const rec = dailyOf(s, u.id, day); if (rec.board) return ok({});
      return ok({ daily: setDaily(s, u.id, day, { board: true }), ledger: u.role === 'player' ? [...s.ledger, { userId: u.id, deptId: u.deptId, coins: REWARD.boardRead, bricks: 0, reason: 'อ่านบอร์ด', at: a.at }] : s.ledger });
    }
    case 'answerQuiz': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return fail('บัญชีรออนุมัติ');
      const day = bkkDateKey(new Date(a.at)); if (dailyOf(s, u.id, day).quiz) return fail('วันนี้ตอบคำถามแล้ว พรุ่งนี้มาใหม่นะ');
      const right = dailyQuiz(u.id, u.deptId, day).answer === a.choice;
      const ledger = u.role === 'player' ? [...s.ledger, { userId: u.id, deptId: u.deptId, coins: right ? REWARD.quizRight : REWARD.quizWrong, bricks: right ? REWARD.quizRightBricks : 0, reason: right ? 'ตอบคำถามประจำวันถูก' : 'ตอบคำถามประจำวัน', at: a.at }] : s.ledger;
      return ok({ daily: setDaily(s, u.id, day, { quiz: right ? 'right' : 'wrong' }), ledger });
    }
    case 'seen': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return ok({});
      return ok({ seen: { ...(s.seen ?? {}), [u.id]: a.at } });
    }
    case 'goOffline': { // logging out: show offline at once (HQ lights off) and step out of the meeting
      const u = userById(s, a.userId); if (!u) return ok({});
      const seen = { ...(s.seen ?? {}) }; delete seen[u.id];
      return ok({ seen, inMeeting: s.inMeeting.filter(id => id !== u.id) });
    }
    case 'playTick': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return ok({});
      const seen = { ...(s.seen ?? {}), [u.id]: a.at };
      const day = bkkDateKey(new Date(a.at)); const m = dailyOf(s, u.id, day).minutes ?? 0; if (m >= 240 || isRestKey(day)) return ok({ seen });
      const daily = setDaily(s, u.id, day, { minutes: m + 1 });
      if (m + 1 === REWARD.playMinutes && u.role === 'player')
        return ok({ seen, daily, ledger: [...s.ledger, { userId: u.id, deptId: u.deptId, coins: REWARD.playCoins, bricks: REWARD.playBricks, reason: `อยู่ในเกมครบ ${REWARD.playMinutes} นาที`, at: a.at }] });
      return ok({ seen, daily });
    }
    case 'donate': {
      const u = userById(s, a.userId); if (!u || u.role !== 'player' || u.status !== 'approved') return fail('บริจาคได้เฉพาะพนักงาน');
      const c = Math.floor(a.coins); if (!(c > 0)) return fail('ใส่จำนวนเหรียญ');
      if (coinsOf(s, u.id) < c) return fail('เหรียญไม่พอ');
      const fund = round1(c * headcountFactor(s, u.deptId));
      return ok({ ledger: [...s.ledger, { userId: u.id, deptId: u.deptId, coins: -c, bricks: 0, fund, reason: `บริจาคให้ทีม ${c} เหรียญ`, at: a.at }] });
    }
    case 'compensateLm': { // v0.22.1 (Dew): system fault on 14 Dec 2026 — tick today's missing daily LMs for staff who entered the game that day
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if (bkkDateKey(new Date(a.at)) !== a.day) return fail('ชดเชยได้เฉพาะวันนี้');
      let st: GameState = { ...s, __compBy: true } as any; let n = 0;
      for (const u of s.users.filter(x => x.role === 'player' && x.status === 'approved' && activeOn(s, x.id, a.day)))
        for (const lmId of pendingDailyLms(st, u.id, a.day)) {
          const r = applyActionInner(st, { type: 'logLm', userId: u.id, lmId, at: a.at, comp: true }); if (!r.error) { st = r.state; n++; }
        }
      if (!n) return fail('ไม่มี LM ที่ต้องชดเชย');
      delete (st as any).__compBy; return { state: st };
    }
    case 'restoreTeamLv': { // v0.26 (Dew 2026-12-15): give back team levels lost by the stale-tab overwrite, free (fund untouched)
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if (!a.reason?.trim()) return fail('ใส่เหตุผล');
      const lv = Math.min(TEAM_MAX_LEVEL, Math.floor(a.level)); const cur = teamLevel(s, a.deptId).level;
      if (!(lv > cur)) return ok({});
      return ok({ teamLv: { ...(s.teamLv ?? {}), [a.deptId]: lv }, userLog: [...(s.userLog ?? []), { by: a.by, userId: '', at: a.at, what: `คืนเลเวลทีม ${deptById(a.deptId).nameTh} Lv${cur} → Lv${lv} (${a.reason.trim()})` }] });
    }
    case 'grantCoinsAll': { // v0.26 (Dew 2026-12-15): the same coin compensation to every approved player, once per id
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const coins = Math.max(0, Math.round(a.coins)); if (!coins || !a.reason?.trim()) return fail('ใส่จำนวนเหรียญและเหตุผล');
      const tag = `[${a.id}]`; if (s.ledger.some(e => e.reason.endsWith(tag))) return fail('แจกรายการนี้ไปแล้ว');
      const got = s.users.filter(u => u.status === 'approved' && u.role === 'player');
      return ok({ ledger: [...s.ledger, ...got.map(u => ({ userId: u.id, deptId: u.deptId, coins, bricks: 0, gift: true, reason: `${a.reason.trim()} ${tag}`, at: a.at }))] });
    }
    case 'restoreItems': { // v0.26: give back costumes a player had bought (lost by the overwrite), free
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      const add = [...new Set(a.itemIds)].filter(id => COSMETICS.some(c => c.id === id) && !u.owned.includes(id));
      if (!add.length) return ok({});
      return ok({ users: s.users.map(x => (x.id === u.id ? { ...x, owned: [...x.owned, ...add] } : x)), userLog: [...(s.userLog ?? []), { by: a.by, userId: u.id, at: a.at, what: `คืนของ ${add.join(', ')} (${a.reason})` }] });
    }
    case 'grantTeam': { // v0.22.2 (Dew): Manager compensation to a department's level fund and/or bricks, shown in its history
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const fund = Math.max(0, Math.round(a.fund ?? 0)), bricks = Math.max(0, Math.round(a.bricks ?? 0));
      if (!fund && !bricks) return fail('ใส่จำนวนกองทุนหรืออิฐ');
      if (!a.reason?.trim()) return fail('ใส่เหตุผล');
      return ok({ ledger: [...s.ledger, { userId: '', deptId: a.deptId, coins: 0, bricks, ...(fund ? { fund } : {}), gift: true, reason: a.reason.trim(), at: a.at }] });
    }
    case 'teamLevelUp': {
      if (s.deptHead?.[a.deptId] !== a.by && !isManager(s, a.by)) return fail('เฉพาะหัวหน้าแผนก');
      const t = teamLevel(s, a.deptId); if (t.max) return fail('ทีมถึงเลเวลสูงสุดแล้ว');
      if (fundOf(s, a.deptId) < t.need) return fail('กองทุนทีมยังไม่พอ');
      return ok({ teamLv: { ...(s.teamLv ?? {}), [a.deptId]: t.level + 1 }, fundSpent: { ...(s.fundSpent ?? {}), [a.deptId]: (s.fundSpent?.[a.deptId] ?? 0) + t.need } });
    }
    case 'setPet': { // v0.27 (Dew 2026-12-18): buy from Lv20 at each pet's price; owned pets switch free; '' puts the pet away
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      // the pet being left (even one picked before v0.27) is written into `pets` so it stays owned
      const setPet = (extra: Partial<User> = {}, cost = 0) => ok({ users: s.users.map(x => (x.id === u.id ? { ...x, pet: a.pet || undefined, ...(u.role === 'manager' ? {} : { pets: petsOwned(u) }), ...extra } : x)), ...(cost ? { spentCoins: { ...s.spentCoins, [u.id]: (s.spentCoins[u.id] ?? 0) + cost } } : {}) });
      if (!a.pet) return u.pet ? setPet() : ok({});
      const p = PETS.find(x => x.id === a.pet); if (!p) return fail('ไม่พบสัตว์เลี้ยง');
      if (u.pet === a.pet) return ok({});
      if (u.role === 'manager' || petsOwned(u).includes(p.id)) return setPet();
      const lv = playerLevel(s, u.id).level; const need = Math.max(PET_LEVEL, p.minLevel);
      if (lv < need) return fail(`ปลดล็อกที่ Lv${need}`);
      if (coinsOf(s, u.id) < p.price) return fail('เหรียญไม่พอ');
      return setPet({ pets: [...petsOwned(u), p.id] }, p.price);
    }
    case 'claimGift': {
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      if (!giftOpen(a.at)) return fail('รับของขวัญได้วันที่ 14/12 เวลา 08:00–18:00 เท่านั้น');
      if (!giftEligible(s, u.id)) return fail('ของขวัญนี้สำหรับพนักงานที่เข้าเกมก่อนวันที่ 14/12');
      if (giftClaimed(s, u.id)) return fail('รับของขวัญไปแล้ว');
      const g = s.gifts?.[LAUNCH_GIFT.id] ?? { users: {}, depts: {} };
      const cur = playerLevel(s, u.id).level; const target = Math.min(PLAYER_LEVELS.length, cur + LAUNCH_GIFT.levels);
      const xp = PLAYER_LEVELS[target - 1] - PLAYER_LEVELS[cur - 1];
      const ledger = [...s.ledger, { userId: u.id, deptId: u.deptId, coins: LAUNCH_GIFT.coins, bricks: 0, reason: '🎁 ของขวัญเปิดเกม', at: a.at, gift: true }];
      const teamFirst = !g.depts[u.deptId];
      if (teamFirst) ledger.push({ userId: '', deptId: u.deptId, coins: 0, bricks: LAUNCH_GIFT.teamBricks, reason: '🎁 ของขวัญเปิดเกม (ทีม)', at: a.at, gift: true });
      return ok({ ledger, bonusXp: { ...(s.bonusXp ?? {}), [u.id]: (s.bonusXp?.[u.id] ?? 0) + xp },
        gifts: { ...(s.gifts ?? {}), [LAUNCH_GIFT.id]: { users: { ...g.users, [u.id]: a.at }, depts: teamFirst ? { ...g.depts, [u.deptId]: a.at } : g.depts } } });
    }
    case 'restoreGift': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      if (!giftEligible(s, u.id)) return fail('ของขวัญนี้สำหรับพนักงานที่เข้าเกมก่อนวันที่ 14/12');
      if (giftClaimed(s, u.id)) return fail('รับของขวัญไปแล้ว');
      if (!(a.xp > 0 && a.xp <= 3000)) return fail('XP ไม่ถูกต้อง');
      const g = s.gifts?.[LAUNCH_GIFT.id] ?? { users: {}, depts: {} };
      const ledger = [...s.ledger, { userId: u.id, deptId: u.deptId, coins: LAUNCH_GIFT.coins, bricks: 0, reason: '🎁 ของขวัญเปิดเกม (คืนจากระบบขัดข้อง)', at: a.at, gift: true }];
      return ok({ ledger, bonusXp: { ...(s.bonusXp ?? {}), [u.id]: (s.bonusXp?.[u.id] ?? 0) + Math.round(a.xp) },
        gifts: { ...(s.gifts ?? {}), [LAUNCH_GIFT.id]: { users: { ...g.users, [u.id]: a.at }, depts: g.depts } } });
    }
    case 'changeDept': { // Manager moves a staff member: they get the new department's full LM set and stop being head of the old one
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const u = userById(s, a.userId); if (!u || u.role === 'manager') return fail('ไม่พบพนักงาน');
      if (u.deptId === a.deptId) return ok({});
      const deptHead = { ...(s.deptHead ?? {}) }; if (deptHead[u.deptId] === u.id) delete deptHead[u.deptId];
      const users = s.users.map(x => (x.id === u.id ? { ...x, deptId: a.deptId, activeLmIds: [], lmSetBy: undefined, lmSetAt: undefined } : x));
      return ok({ users, deptHead, userLog: [...(s.userLog ?? []), { by: a.by, userId: u.id, at: a.at, what: `ย้ายแผนก ${deptById(u.deptId).nameTh} → ${deptById(a.deptId).nameTh}` }] });
    }
    case 'setUserRole': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const u = userById(s, a.userId); if (!u || u.role === 'manager') return fail('ไม่พบผู้ใช้');
      if (u.role === a.role) return ok({});
      const deptHead = { ...(s.deptHead ?? {}) }; if (a.role === 'observer' && deptHead[u.deptId] === u.id) delete deptHead[u.deptId];
      const users = s.users.map(x => (x.id === u.id ? { ...x, role: a.role, activeLmIds: a.role === 'observer' ? [] : x.activeLmIds, lmSetBy: undefined } : x));
      return ok({ users, deptHead, userLog: [...(s.userLog ?? []), { by: a.by, userId: u.id, at: a.at, what: a.role === 'observer' ? 'เปลี่ยนเป็นผู้สังเกตการณ์' : 'เปลี่ยนเป็นพนักงาน' }] });
    }
    case 'resignUser': { // v0.27 (Dew 2026-12-18): head presses, confirms with OWN password; effective at once
      const by = userById(s, a.by); const u = userById(s, a.userId);
      if (!by || !u || u.role !== 'player' || u.status !== 'approved') return fail('ไม่พบพนักงาน');
      if (u.id === by.id) return fail('แจ้งลาออกให้ตัวเองไม่ได้ ให้ Manager เป็นผู้กด');
      if (by.role !== 'manager' && s.deptHead?.[u.deptId] !== by.id) return fail('เฉพาะหัวหน้าแผนกนั้นหรือ Manager');
      if (by.passHash !== a.passHash) return fail('รหัสผ่านไม่ถูกต้อง');
      const c = Math.max(0, Math.floor(coinsOf(s, u.id))); // Dew: straight 1 coin = 1 fund point, no decimals
      const deptHead = { ...(s.deptHead ?? {}) }; if (deptHead[u.deptId] === u.id) delete deptHead[u.deptId];
      return ok({
        users: s.users.map(x => (x.id === u.id ? { ...x, status: 'resigned' as const, resignedAt: a.at, resignedBy: by.id } : x)),
        ledger: c ? [...s.ledger, { userId: u.id, deptId: u.deptId, coins: -c, bricks: 0, fund: c, reason: `ลาออก: โอนเหรียญเข้ากองทุนทีม ${c} เหรียญ`, at: a.at }] : s.ledger,
        deptHead, inMeeting: s.inMeeting.filter(x => x !== u.id),
        userLog: [...(s.userLog ?? []), { by: by.id, userId: u.id, at: a.at, what: `แจ้งลาออก ${u.gameName} (${u.firstName} ${u.lastName}) · โอน ${c} เหรียญเข้าทีม` }],
      });
    }
    case 'removeUser': { // v0.24.2 (Dew): Manager removes a wrongly created account and everything recorded for it
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const u = userById(s, a.userId); if (!u || u.role === 'manager' || u.id === a.by) return fail('ลบบัญชีนี้ไม่ได้');
      const id = u.id;
      const dropKey = <T,>(m?: Record<string, T>) => { if (!m || !(id in m)) return m; const c = { ...m }; delete c[id]; return c; };
      const perDay = <T,>(m?: Record<string, Record<string, T>>) => m && Object.fromEntries(Object.entries(m).map(([k, v]) => [k, dropKey(v)!]));
      const deptHead = { ...(s.deptHead ?? {}) }; for (const k of Object.keys(deptHead) as DeptId[]) if (deptHead[k] === id) delete deptHead[k];
      return ok({
        users: s.users.filter(x => x.id !== id),
        logs: s.logs.filter(l => l.userId !== id),
        ledger: s.ledger.filter(l => l.userId !== id), // its coins and the team bricks it earned go with it
        spentCoins: dropKey(s.spentCoins)!, attendance: perDay(s.attendance)!, shifts: perDay(s.shifts), daily: dropKey(s.daily),
        inMeeting: s.inMeeting.filter(x => x !== id), seen: dropKey(s.seen), bonusXp: dropKey(s.bonusXp), deptHead,
        nudges: s.nudges?.filter(n => n.from !== id && n.to !== id),
        pwResets: s.pwResets?.filter(r => r.userId !== id),
        userLog: [...(s.userLog ?? []), { by: a.by, userId: id, at: a.at, what: `ลบบัญชี ${u.username} (${u.firstName} ${u.lastName})${a.reason ? ` — ${a.reason}` : ''}` }],
      });
    }
    case 'requestPwReset': { // from the login page, no old password: name must match, then the Manager confirms
      const u = s.users.find(x => x.username.toLowerCase() === a.username.trim().toLowerCase());
      const same = (x: string, y: string) => x.trim().toLowerCase() === y.trim().toLowerCase();
      if (!u || !same(u.firstName, a.firstName) || !same(u.lastName, a.lastName)) return fail('ข้อมูลไม่ตรงกับบัญชีใด ตรวจชื่อผู้ใช้ ชื่อ และนามสกุลอีกครั้ง');
      const rest = (s.pwResets ?? []).filter(r => !(r.userId === u.id && r.status === 'pending')); // newest request replaces an older pending one
      return ok({ pwResets: [...rest, { id: a.id, userId: u.id, at: a.at, newHash: a.newHash, status: 'pending' }] });
    }
    case 'decidePwReset': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager ยืนยันการตั้งรหัสใหม่');
      const r = (s.pwResets ?? []).find(x => x.id === a.reqId); if (!r || r.status !== 'pending') return fail('ไม่พบคำขอที่รอยืนยัน');
      const pwResets = (s.pwResets ?? []).map(x => (x.id === r.id ? { ...x, status: a.approve ? 'approved' as const : 'rejected' as const, decidedBy: a.by, decidedAt: a.at, newHash: '' } : x));
      const users = a.approve ? s.users.map(u => (u.id === r.userId ? { ...u, passHash: r.newHash } : u)) : s.users;
      return ok({ pwResets, users });
    }
    case 'setDeptHead':
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if (userById(s, a.userId)?.deptId !== a.deptId) return fail('หัวหน้าต้องอยู่ในแผนกนั้น');
      return ok({ deptHead: { ...(s.deptHead ?? {}), [a.deptId]: a.userId } });
    case 'requestLm': {
      const r = a.req; if (s.deptHead?.[r.deptId] !== r.by) return fail('เฉพาะหัวหน้าแผนกที่ Manager แต่งตั้งเท่านั้น');
      const cur = r.lmId ? lmById(r.lmId) : undefined;
      if (r.op !== 'add' && (!cur || cur.deptId !== r.deptId || cur.retired)) return fail('ไม่พบ LM นี้ในแผนก');
      if (r.op !== 'remove' && !r.titleTh.trim()) return fail('ใส่ชื่อ LM');
      if (r.op === 'remove' && activeLms(r.deptId).length <= 1) return fail('แผนกต้องมี LM อย่างน้อย 1 ข้อ');
      if (!r.reason.trim()) return fail('ใส่เหตุผลที่ขอเปลี่ยน');
      if (r.lmId && (s.lmRequests ?? []).some(x => x.status === 'pending' && x.lmId === r.lmId)) return fail('LM นี้มีคำขอรออนุมัติอยู่แล้ว');
      const req: LmRequest = { ...r, titleTh: (r.op === 'remove' ? cur!.titleTh : r.titleTh).trim(), reason: r.reason.trim(), status: 'pending', before: cur ? `${cur.code} ${cur.titleTh} (${cur.frequency === 'weekly' ? 'รายสัปดาห์' : cur.frequency === 'daily' ? 'รายวัน' : 'เมื่อมีเหตุการณ์'})` : undefined };
      return ok({ lmRequests: [...(s.lmRequests ?? []), req] });
    }
    case 'decideLm': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager อนุมัติการเปลี่ยน LM');
      const r = (s.lmRequests ?? []).find(x => x.id === a.reqId); if (!r || r.status !== 'pending') return fail('ไม่พบคำขอที่รออนุมัติ');
      const decided: LmRequest = { ...r, status: a.approve ? 'approved' : 'rejected', decidedBy: a.by, decidedAt: a.at, note: a.note?.trim() || undefined };
      if (!a.approve) return ok({ lmRequests: (s.lmRequests ?? []).map(x => (x.id === r.id ? decided : x)) });
      const custom = { ...(s.lmCustom ?? {}) }; let users = s.users; let lm: LeadMeasure;
      if (r.op === 'add') {
        lm = { id: `${r.deptId}-c${Date.parse(r.at).toString(36)}`, deptId: r.deptId, code: nextLmCode(r.deptId), titleTh: r.titleTh, frequency: r.frequency ?? 'daily', kind: r.kind, unit: r.kind === 'quantity' ? r.unit || 'รายการ' : undefined };
      } else {
        const cur = lmById(r.lmId!); if (!cur || cur.retired) return fail('LM นี้ถูกลบไปแล้ว');
        lm = r.op === 'edit' ? { ...cur, titleTh: r.titleTh, frequency: r.frequency ?? cur.frequency, kind: r.kind, unit: r.kind === 'quantity' ? r.unit || cur.unit || 'รายการ' : undefined } : { ...cur, retired: true };
        if (r.op === 'remove') users = s.users.map(u => (u.activeLmIds.includes(cur.id) ? { ...u, activeLmIds: u.activeLmIds.filter(x => x !== cur.id) } : u));
      }
      custom[lm.id] = lm; setLmRegistry(custom);
      if (r.op === 'add') users = users.map(u => (u.deptId === r.deptId && u.role === 'player' && !u.activeLmIds.includes(lm.id) ? { ...u, activeLmIds: [...u.activeLmIds, lm.id] } : u));
      // announce on the news board until the next Friday WIG meeting so everyone knows
      const now = new Date(a.at); let until = new Date(nextMeetingDay(now) + 'T09:00:00Z'); if (until <= now) until = new Date(until.getTime() + 7 * 86400000);
      const verb = r.op === 'add' ? 'เพิ่ม' : r.op === 'edit' ? 'ปรับ' : 'ยกเลิก';
      const notice: Notice = { id: `lm-${r.id}`, by: a.by, at: a.at, until: until.toISOString(), title: `🎯 ${deptById(r.deptId).nameTh} ${verb} ${lm.code}: ${lm.titleTh}`,
        text: `${r.op === 'edit' && r.before ? `เดิม: ${r.before}\n` : ''}เหตุผล: ${r.reason}\nหัวหน้าแผนก ${userById(s, r.by)?.gameName ?? ''} ขอเมื่อ ${r.at.slice(0, 10)} · Manager อนุมัติ ${a.at.slice(0, 10)} · มีผลทันที · ${lm.frequency === 'weekly' ? 'ทำทุกสัปดาห์ (ก่อนศุกร์ 16:00)' : lm.frequency === 'daily' ? 'ทำทุกวัน' : 'เมื่อมีเหตุการณ์'}${r.op === 'add' ? ' · เพิ่มให้สมาชิกทุกคนในแผนกแล้ว (หัวหน้าปรับรายคนได้)' : ''}` };
      return ok({ lmCustom: custom, users, notices: [...(s.notices ?? []), notice], lmRequests: (s.lmRequests ?? []).map(x => (x.id === r.id ? { ...decided, resultLmId: lm.id } : x)) });
    }
    case 'setDeptMinLms': {
      if (!isManager(s, a.by) && s.deptHead?.[a.deptId] !== a.by) return fail('เฉพาะหัวหน้าแผนกหรือ Manager');
      const n = Math.max(1, Math.min(activeLms(a.deptId).length, Math.round(a.n)));
      return ok({ deptMinLms: { ...(s.deptMinLms ?? {}), [a.deptId]: n } });
    }
    case 'logCases': {
      const u = userById(s, a.by); if (!u || u.status !== 'approved') return fail('ไม่ได้รับอนุญาต');
      if (u.role !== 'manager' && u.deptId !== a.deptId) return fail('บันทึกเคสได้เฉพาะแผนกตัวเอง');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.day) || a.day > bkkDateKey(new Date(a.at))) return fail('วันที่ไม่ถูกต้อง');
      const n = Math.max(0, Math.min(99, Math.round(a.n)));
      if (n > 0 && !a.note.trim()) return fail('ใส่รายละเอียดเคสสั้นๆ ก่อน');
      if (n > 0 && !(a.fix ?? '').trim()) return fail('ใส่แนวทางแก้ด้วย จะได้คะแนนและทีมเรียนรู้ร่วมกัน');
      const cur = { ...(s.workCases?.[a.deptId] ?? {}) };
      if (n === 0) delete cur[a.day]; else cur[a.day] = { n, note: a.note.trim(), fix: (a.fix ?? '').trim(), by: u.id, at: a.at };
      // honesty reward: owning up to a case with a fix pays once per person per case-day, so nobody wants to hide cases
      const reason = `บันทึกเคสงาน+แนวทางแก้ ${a.deptId} ${a.day}`;
      const pay = n > 0 && u.role === 'player' && !s.ledger.some(e => e.userId === u.id && e.reason === reason);
      return ok({ workCases: { ...(s.workCases ?? {}), [a.deptId]: cur }, ledger: pay ? [...s.ledger, { userId: u.id, deptId: u.deptId, coins: REWARD.caseReport, bricks: 0, reason, at: a.at }] : s.ledger });
    }
    case 'addCase': {
      const u = userById(s, a.by); if (!u || u.status !== 'approved' || u.role === 'observer') return fail('ไม่ได้รับอนุญาต');
      if (u.role !== 'manager' && u.deptId !== a.deptId) return fail('บันทึกเคสได้เฉพาะแผนกตัวเอง');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.day) || a.day > bkkDateKey(new Date(a.at))) return fail('วันที่ไม่ถูกต้อง');
      if (new Date(a.day + 'T00:00:00Z').getUTCDay() === 0) return fail('วันอาทิตย์เป็นวันหยุด เลือกวันทำงาน (จ.–ส.)');
      if ((s.caseLog ?? []).some(c => c.id === a.id)) return fail('บันทึกเคสนี้ไปแล้ว');
      const err = caseTextError(a.note, a.fix); if (err) return fail(err);
      const entry: CaseEntry = { id: a.id, deptId: a.deptId, day: a.day, userId: u.id, note: a.note.trim(), fix: a.fix.trim(), at: a.at };
      // honesty reward: same rule as before, once per person per case-day, so nobody wants to hide cases
      const reason = `บันทึกเคสงาน+แนวทางแก้ ${a.deptId} ${a.day}`;
      const pay = u.role === 'player' && !s.ledger.some(e => e.userId === u.id && e.reason === reason);
      return ok({ caseLog: [...(s.caseLog ?? []), entry], ledger: pay ? [...s.ledger, { userId: u.id, deptId: u.deptId, coins: REWARD.caseReport, bricks: 0, reason, at: a.at }] : s.ledger });
    }
    case 'editCase': case 'removeCase': {
      const c = (s.caseLog ?? []).find(x => x.id === a.id); if (!c) return fail('ไม่พบเคสนี้');
      if (c.userId !== a.by && !isManager(s, a.by) && s.deptHead?.[c.deptId] !== a.by) return fail('แก้ได้เฉพาะคนบันทึก หัวหน้าแผนก หรือ Manager');
      if (a.type === 'removeCase') return ok({ caseLog: (s.caseLog ?? []).filter(x => x.id !== a.id) });
      const err = caseTextError(a.note, a.fix); if (err) return fail(err);
      return ok({ caseLog: (s.caseLog ?? []).map(x => (x.id === a.id ? { ...x, note: a.note.trim(), fix: a.fix.trim(), editedBy: a.by, editedAt: a.at } : x)) });
    }
    case 'markShift': {
      const by = userById(s, a.by); const u = userById(s, a.userId);
      if (!by || !u || u.role !== 'player') return fail('ไม่พบพนักงาน');
      if (!isManager(s, a.by) && s.deptHead?.[u.deptId] !== a.by) return fail('เฉพาะหัวหน้าแผนกหรือ Manager');
      if (new Date(a.day + 'T00:00:00Z').getUTCDay() !== 5) return fail('เลือกได้เฉพาะวันประชุม (ศุกร์)');
      if (bkkDateKey(new Date(a.at)) > a.day) return fail('ต้องแจ้งภายในวันประชุม');
      const cur = s.attendance[a.day]?.[u.id];
      if (a.on && cur && cur !== 'shift') return fail(`${u.gameName} เข้าประชุมแล้ว`);
      const reason = `เข้ากะ ${a.day} (นับเข้าประชุม)`;
      const shifts = { ...(s.shifts ?? {}), [a.day]: { ...(s.shifts?.[a.day] ?? {}) } };
      const att = { ...(s.attendance[a.day] ?? {}) };
      let ledger = s.ledger.filter(e => !(e.userId === u.id && e.reason === reason));
      if (a.on) {
        shifts[a.day][u.id] = a.by; att[u.id] = 'shift';
        ledger = [...ledger, { userId: u.id, deptId: u.deptId, coins: REWARD.meeting.shift, bricks: REWARD.meetingBricks, reason, at: a.at }];
        const fr = fridaysOfMonth(new Date(a.day + 'T09:00:00Z')); const attendance2 = { ...s.attendance, [a.day]: att };
        if (fr[fr.length - 1] === a.day && fr.every(f => attendance2[f]?.[u.id]) && !ledger.some(e => e.userId === u.id && e.reason === 'เข้าประชุมครบทั้งเดือน' && bkkDateKey(new Date(e.at)).slice(0, 7) === a.day.slice(0, 7)))
          ledger.push({ userId: u.id, deptId: u.deptId, coins: REWARD.fullMonthAttendance, bricks: 0, reason: 'เข้าประชุมครบทั้งเดือน', at: a.at });
      } else { if (cur !== 'shift') return ok({}); delete shifts[a.day][u.id]; delete att[u.id]; }
      return ok({ shifts, attendance: { ...s.attendance, [a.day]: att }, ledger });
    }
    case 'postNotice': { // Manager or any appointed dept head; the poster's name is shown on the notice
      const isHead = Object.values(s.deptHead ?? {}).includes(a.by);
      if (!isManager(s, a.by) && !isHead) return fail('เฉพาะ Manager หรือหัวหน้าแผนก');
      if (!a.notice.title.trim()) return fail('ใส่หัวข้อประกาศ');
      const cat = a.notice.cat && NEWS_CATS[a.notice.cat] ? a.notice.cat : 'dept';
      if (cat === 'special') return fail('กิจกรรมพิเศษสร้างโดยอีวี่เท่านั้น'); // v0.26.5: events are coded, see game/events.ts
      const days = a.notice.days ?? 7;
      if (!Number.isInteger(days) || days < 1 || days > 30) return fail('ระยะเวลาประกาศ 1–30 วัน');
      const until = a.notice.until ?? new Date(Date.parse(a.notice.at) + days * 86400000).toISOString();
      return ok({ notices: [...(s.notices ?? []), { ...a.notice, cat, days, until, title: a.notice.title.trim(), text: a.notice.text.trim(), by: a.by }] });
    }
    case 'readNews': {
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      const now = new Date(a.at); const day = bkkDateKey(now); const items = newsItems(s, now).map(n => n.id);
      if (!items.includes(a.itemId)) return fail('ไม่พบประกาศ');
      const rec = dailyOf(s, u.id, day); const news = [...new Set([...(rec.news ?? []), a.itemId])];
      const all = items.every(id => news.includes(id)); const pay = all && !rec.newsAll && u.role === 'player' && !isRestKey(day);
      return ok({ daily: setDaily(s, u.id, day, { news, newsAll: rec.newsAll || all }),
        ledger: pay ? [...s.ledger, { userId: u.id, deptId: u.deptId, coins: REWARD.readAllNews, bricks: 0, reason: 'อ่านประกาศครบวันนี้', at: a.at }] : s.ledger });
    }
    case 'setScreen':
      if (!canHost(s, a.by)) return fail('เฉพาะผู้ดำเนินรายการหรือ Manager');
      return ok({ meeting: { ...s.meeting, ...(a.week !== undefined ? { screenWeek: a.week } : {}), ...(a.view !== undefined ? { screenView: a.view } : {}) } });
    case 'announce': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if (!a.ann.title.trim()) return fail('ใส่หัวข้อประกาศก่อน');
      const ledger = [...s.ledger];
      for (const w of a.ann.winners) {
        if (w.kind === 'user') { const u = userById(s, w.id); if (u && u.role !== 'observer') ledger.push({ userId: u.id, deptId: u.deptId, coins: w.coins, bricks: w.bricks, reason: `รางวัลประจำเดือน ${a.ann.month}`, at: a.ann.at }); }
        else { const members = s.users.filter(u => u.deptId === w.id && u.status === 'approved' && u.role === 'player');
          members.forEach((u, i) => ledger.push({ userId: u.id, deptId: u.deptId, coins: w.coins, bricks: i === 0 ? w.bricks : 0, reason: `ทีมยอดเยี่ยมประจำเดือน ${a.ann.month}`, at: a.ann.at })); }
      }
      return ok({ announcements: [...(s.announcements ?? []), { ...a.ann, by: a.by }], ledger,
        fx: [...s.fx.slice(-40), { id: `ann-${a.ann.id}`, kind: 'award' as const, userId: a.ann.winners[0]?.kind === 'user' ? a.ann.winners[0].id : a.by, deptId: userById(s, a.by)!.deptId, text: a.ann.title, by: a.by, at: a.ann.at }] });
    }
    case 'startSpecial': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if ((s.specials ?? []).some(x => x.month === a.month)) return fail('เดือนนี้มีกิจกรรมพิเศษแล้ว (เดือนละครั้ง)');
      return ok({ specials: [...(s.specials ?? []), { month: a.month, kind: a.kind, coins: a.coins, bricks: a.bricks, by: a.by, at: a.at, done: {} }] });
    }
    case 'completeSpecial': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return fail('บัญชีรออนุมัติ');
      const month = bkkDateKey(new Date(a.at)).slice(0, 7); const sp = (s.specials ?? []).find(x => x.month === month);
      if (!sp) return fail('ยังไม่มีกิจกรรมพิเศษเดือนนี้'); if (sp.done[u.id] != null) return fail('คุณร่วมกิจกรรมเดือนนี้แล้ว');
      let score = 5;
      if (sp.kind === 'quiz') { const qs = specialQuiz(month); if (!a.answers || a.answers.length !== qs.length) return fail('ตอบให้ครบทุกข้อ'); score = qs.filter((q, i) => q.answer === a.answers![i]).length; }
      const coins = Math.round((sp.coins * score) / 5), bricks = Math.round((sp.bricks * score) / 5);
      const specials = (s.specials ?? []).map(x => (x.month === month ? { ...x, done: { ...x.done, [u.id]: score } } : x));
      return ok({ specials, ledger: u.role === 'player' ? [...s.ledger, { userId: u.id, deptId: u.deptId, coins, bricks, reason: sp.kind === 'quiz' ? `กิจกรรมพิเศษ: ตอบคำถาม DDP ${score}/5` : 'กิจกรรมพิเศษ: เจอตัวละครลับ', at: a.at }] : s.ledger });
    }
    case 'setHand': {
      const u = userById(s, a.userId); if (!u || u.role !== 'player' || u.status !== 'approved') return fail('ดวลได้เฉพาะพนักงาน');
      if (!HANDS.includes(a.hand)) return fail('เลือกค้อน กรรไกร หรือกระดาษ');
      return ok({ rpsHand: { ...(s.rpsHand ?? {}), [u.id]: a.hand } });
    }
    case 'buyShield': {
      const u = userById(s, a.userId); if (!u || u.role !== 'player' || u.status !== 'approved') return fail('ดวลได้เฉพาะพนักงาน');
      if ((s.shields?.[u.id] ?? 0) > 0) return fail('ยังมีโล่อยู่ ใช้ให้หมดก่อนค่อยซื้อใหม่');
      if (coinsOf(s, u.id) < DUEL.shieldCost) return fail(`เหรียญไม่พอ (โล่ราคา ${DUEL.shieldCost} เหรียญ)`);
      return ok({ shields: { ...(s.shields ?? {}), [u.id]: DUEL.shieldCharges },
        ledger: [...s.ledger, { userId: u.id, deptId: u.deptId, coins: -DUEL.shieldCost, bricks: 0, duel: true, reason: `🛡️ ซื้อโล่ (กันได้ ${DUEL.shieldCharges} ครั้ง)`, at: a.at }] });
    }
    case 'duel': {
      const f = userById(s, a.from), t = userById(s, a.to);
      if (!f || f.role !== 'player' || f.status !== 'approved') return fail('ดวลได้เฉพาะพนักงาน');
      if (!t || t.role !== 'player' || t.status !== 'approved') return fail('ท้าได้เฉพาะพนักงานที่เล่นเกม');
      if (f.deptId === t.deptId) return fail('ท้าได้เฉพาะคนทีมอื่น');
      if (!HANDS.includes(a.hand)) return fail('เลือกค้อน กรรไกร หรือกระดาษ');
      if (!DUEL.stakes.includes(a.stake)) return fail(`เดิมพันได้ ${DUEL.stakes.join(' / ')} เหรียญ`);
      if ((s.duels ?? []).some(d => d.id === a.id)) return fail('ดวลนี้บันทึกแล้ว');
      if (pendingQuiz(s, f.id)) return fail('ตอบคำถามโบนัสของดวลที่แล้วก่อนนะ 🎓');
      const me = duelStatus(s, f.id, a.at), them = duelStatus(s, t.id, a.at);
      if (me.left <= 0) return fail(`วันนี้ท้าครบ ${DUEL.perDay} ครั้งแล้ว พรุ่งนี้มาใหม่นะ`);
      if (me.targets.includes(t.id)) return fail(`วันนี้ท้า ${t.gameName} ไปแล้ว เลือกคนอื่นนะ`);
      if (them.incoming >= DUEL.incomingPerDay) return fail(`${t.gameName} ถูกท้าครบ ${DUEL.incomingPerDay} ครั้งแล้ววันนี้`);
      if (coinsOf(s, f.id) < a.stake) return fail('เหรียญของคุณไม่พอสำหรับเดิมพันนี้');
      if (coinsOf(s, t.id) < a.stake) return fail(`${t.gameName} มีเหรียญไม่พอสำหรับเดิมพันนี้ ลองเดิมพันน้อยลง`);
      const d = handOf(s, t.id, a.at), shield = them.shield > 0;
      const r = resolveDuel(a.hand, d, a.stake, shield);
      const duel: Duel = { id: a.id, at: a.at, from: f.id, to: t.id, stake: a.stake, a: a.hand, d, shield, ...r, ...(r.result === 'win' ? { q: true } : {}) };
      const vs = `${HAND_INFO[a.hand].emoji} vs ${HAND_INFO[d].emoji}`;
      const ledger = r.coins ? [...s.ledger,
        { userId: f.id, deptId: f.deptId, coins: r.coins, bricks: 0, duel: true, reason: `⚔️ ท้าดวล ${t.gameName} ${vs}${r.result === 'reflect' ? ' (เจอโล่)' : ''}`, at: a.at },
        { userId: t.id, deptId: t.deptId, coins: -r.coins, bricks: 0, duel: true, reason: `⚔️ ถูก ${f.gameName} ท้าดวล ${vs}${shield ? ' (โล่)' : ''}`, at: a.at }] : s.ledger;
      return ok({ ledger, duels: [...(s.duels ?? []), duel].slice(-DUEL.keep), ...(shield ? { shields: { ...(s.shields ?? {}), [t.id]: them.shield - 1 } } : {}) });
    }
    case 'answerDuelQuiz': {
      const u = userById(s, a.userId); if (!u) return fail('ไม่พบผู้ใช้');
      const d = (s.duels ?? []).find(x => x.id === a.duelId);
      if (!d || d.from !== u.id || !d.q) return fail('ไม่มีคำถามโบนัสนี้'); if (d.quiz) return fail('ตอบคำถามนี้แล้ว');
      const loser = userById(s, d.to); const q = duelQuiz(d.id, loser?.deptId ?? u.deptId);
      const late = Date.parse(a.at) - Date.parse(d.at) > (DUEL.quizSec + DUEL.quizGraceSec) * 1000;
      const right = !late && q.answer === a.choice;
      const back = right ? 0 : DUEL.quizCoins; // Dew 2026-12-19: always the full 10, coins may go below zero
      const coins = right ? DUEL.quizCoins : -back;
      const ledger = [...s.ledger];
      if (right) ledger.push({ userId: u.id, deptId: u.deptId, coins, bricks: 0, duel: true, reason: '🎓 คำถามโบนัสหลังดวล: ตอบถูก', at: a.at });
      else if (back) {
        ledger.push({ userId: u.id, deptId: u.deptId, coins: -back, bricks: 0, duel: true, reason: `🎓 คำถามโบนัสหลังดวล: ${late ? 'หมดเวลา' : 'ตอบผิด'} คืน ${loser?.gameName ?? 'คู่ดวล'}`, at: a.at });
        if (loser) ledger.push({ userId: loser.id, deptId: loser.deptId, coins: back, bricks: 0, duel: true, reason: `🎓 ${u.gameName} ตอบคำถามโบนัสไม่ถูก ได้เหรียญคืน`, at: a.at });
      }
      return ok({ ledger, duels: (s.duels ?? []).map(x => x.id === d.id ? { ...x, quiz: { ok: right, coins, choice: a.choice, at: a.at } } : x) });
    }
    // ---------- v0.32.0 mailboxes at the Manager HQ ----------
    case 'sendLetter': { // anonymous: the action carries no user id, the letter stores no sender
      const c = cleanLetter(a.title, a.detail); if (c.error) return fail(c.error);
      if ((s.letters ?? []).some(l => l.id === a.id)) return fail('ส่งจดหมายนี้แล้ว');
      return ok({ letters: [...(s.letters ?? []), { id: a.id, title: c.title, detail: c.detail, at: a.at }].slice(-FEEDBACK.keepLetters) });
    }
    case 'markLetter': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if (!(s.letters ?? []).some(l => l.id === a.letterId)) return fail('ไม่พบจดหมาย');
      return ok({ letters: (s.letters ?? []).map(l => l.id === a.letterId ? { ...l, ...(a.read !== undefined ? { read: a.read } : {}), ...(a.kept !== undefined ? { kept: a.kept, read: true } : {}) } : l) });
    }
    case 'deleteLetter':
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      return ok({ letters: (s.letters ?? []).filter(l => l.id !== a.letterId) });
    case 'sendReport': {
      const u = userById(s, a.userId); if (!u || u.status !== 'approved') return fail('ไม่ได้รับอนุญาต');
      if (a.kind !== 'bug' && a.kind !== 'idea') return fail('เลือกประเภทก่อนนะ');
      const c = cleanLetter(a.title, a.detail); if (c.error) return fail(c.error);
      if ((s.reports ?? []).some(r => r.id === a.id)) return fail('ส่งรายการนี้แล้ว');
      return ok({ reports: [...(s.reports ?? []), { id: a.id, userId: u.id, kind: a.kind, title: c.title, detail: c.detail, at: a.at, status: 'new' as const }].slice(-FEEDBACK.keepReports) });
    }
    case 'decideReport': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const r = (s.reports ?? []).find(x => x.id === a.reportId); if (!r) return fail('ไม่พบรายการ');
      if (r.status !== 'new') return fail('ตัดสินรายการนี้ไปแล้ว');
      const note = a.note?.trim() || undefined;
      if (!a.accept) {
        if (!note) return fail('ใส่เหตุผลที่ไม่รับก่อนนะ');
        return ok({ reports: (s.reports ?? []).map(x => x.id === r.id ? { ...x, status: 'rejected' as const, note, decidedAt: a.at } : x) });
      }
      if (isObserver(s, r.userId)) // v0.33 (Dew 2026-12-25): an observer's suggestion gets thanks and a status, never coins
        return ok({ reports: (s.reports ?? []).map(x => x.id === r.id ? { ...x, status: 'accepted' as const, note, decidedAt: a.at } : x) });
      const tier = a.tier && REWARD_TIERS[a.tier] ? a.tier : undefined; if (!tier) return fail('เลือกระดับรางวัลก่อนนะ');
      const coins = REWARD_TIERS[tier].coins; const u = userById(s, r.userId);
      const ledger = u ? [...s.ledger, { userId: u.id, deptId: u.deptId, coins, bricks: 0, fb: true, reason: `📮 รางวัลแจ้ง${r.kind === 'bug' ? ' Bug' : 'ข้อเสนอแนะ'}: ${r.title}`, at: a.at }] : s.ledger;
      return ok({ ledger, reports: (s.reports ?? []).map(x => x.id === r.id ? { ...x, status: 'accepted' as const, tier, coins, note, decidedAt: a.at } : x) });
    }
    case 'fixReport': {
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      const r = (s.reports ?? []).find(x => x.id === a.reportId); if (!r) return fail('ไม่พบรายการ');
      if (r.status !== 'accepted') return fail('ต้องรับเรื่องก่อน จึงจะแจ้งว่าแก้ไขแล้วได้');
      return ok({ reports: (s.reports ?? []).map(x => x.id === r.id ? { ...x, status: 'fixed' as const, fixedAt: a.at, fixNote: a.note?.trim() || undefined } : x) });
    }
    case 'setActuals':
      if (!isManager(s, a.by)) return fail('เฉพาะ Manager');
      if ([a.profit, ...Object.values(a.wig ?? {})].some(v => v != null && !Number.isFinite(v))) return fail('ใส่ได้เฉพาะตัวเลข');
      return ok({ profitActual: a.profit === undefined ? s.profitActual : a.profit, wigActual: { ...s.wigActual, ...(a.wig ?? {}) } });
  }
}

export const ALL_LMS = LMS;

// ---------- daily list ----------
/** v0.27: pets a player owns — bought ones plus the pet picked before v0.27 (kept free). */
export const petsOwned = (u: User): string[] => [...new Set([...(u.pets ?? []), ...(u.pet ? [u.pet] : [])])];
export const dailyOf = (s: GameState, userId: string, day: string): DailyRec => s.daily?.[userId]?.[day] ?? {};
const setDaily = (s: GameState, userId: string, day: string, patch: DailyRec) =>
  ({ ...(s.daily ?? {}), [userId]: { ...(s.daily?.[userId] ?? {}), [day]: { ...dailyOf(s, userId, day), ...patch } } });
export const monthKey = (now: Date) => bkkDateKey(now).slice(0, 7);
export const specialOf = (s: GameState, now: Date) => (s.specials ?? []).find(x => x.month === monthKey(now));

// ---------- levels ----------
/**
 * EXP is earned from the daily list, so it is fair whatever LMs or team size:
 * LMs give 200 EXP per perfect week split across the player's LMs, + board 5, daily question 10/5, 15 min in game 10,
 * meeting 20/15/5, monthly special 30, monthly award 50. Max character level is 30 (v0.27).
 */
export const XP = {
  lmWeek: 200, eventEach: 5, eventCapDay: 10, board: 5, quizRight: 10, quizWrong: 5, play: 10,
  meeting: { early: 20, on_time: 15, late: 5, shift: 15 } as Record<MeetingStatus, number>, special: 30, award: 50,
  weekRank: [60, 40, 25, 10], meetFull: 40, meetAllOnTime: 10, meetMost: 20, meetHalf: 5,
};
const curve = (max: number, levels: number, pow: number) => Array.from({ length: levels }, (_, i) => (i === 0 ? 0 : Math.round((max * Math.pow(i / (levels - 1), pow)) / 10) * 10));
/** v0.19 Lv1–15 unchanged (doing every daily task, ~340 EXP/week, reaches Lv15 in ~16 weeks);
 *  v0.27 (Dew 2026-12-18) adds Lv16–30 at a flat 500 EXP each → Lv30 = 12,900 EXP, ~38 weeks of full effort (late Aug 2027). */
export const PLAYER_XP_STEP_V27 = 500;
export const PLAYER_MAX_LEVEL = 30;
const LEVELS_V19 = curve(5400, 15, 1.35);
export const PLAYER_LEVELS = [...LEVELS_V19, ...Array.from({ length: PLAYER_MAX_LEVEL - 15 }, (_, i) => LEVELS_V19[14] + PLAYER_XP_STEP_V27 * (i + 1))];
export const TEAM_LEVELS = curve(13500, 10, 1.3);    // cumulative team EXP needed for Lv1..10
export function levelFromTable(xp: number, table: number[]) {
  let level = 1; while (level < table.length && xp >= table[level]) level++;
  const max = level === table.length; const base = table[level - 1]; const next = max ? base : table[level];
  return { level, into: xp - base, need: max ? 0 : next - base, xp, max };
}

const cache = new WeakMap<GameState, Map<string, any>>();
function memo<T>(s: GameState, k: string, f: () => T): T {
  let m = cache.get(s); if (!m) { m = new Map(); cache.set(s, m); }
  if (!m.has(k)) m.set(k, f()); return m.get(k);
}

export function playerXp(s: GameState, userId: string) {
  return memo(s, 'pxp|' + userId, () => {
    const u = userById(s, userId); const act = (u?.activeLmIds ?? []).map(lmById).filter(Boolean) as NonNullable<ReturnType<typeof lmById>>[];
    const D = act.filter(l => l.frequency === 'daily').length, W = act.filter(l => l.frequency === 'weekly').length, N = D + W;
    const byDay = new Map<string, Set<string>>(); const weekly = new Set<string>(); const events = new Map<string, number>();
    for (const l of s.logs) {
      if (l.userId !== userId) continue; const f = lmById(l.lmId)?.frequency;
      if (f === 'daily') { if (!byDay.has(l.dateKey)) byDay.set(l.dateKey, new Set()); byDay.get(l.dateKey)!.add(l.lmId); }
      else if (f === 'weekly') weekly.add(`${l.occ}|${l.lmId}`);
      else events.set(l.dateKey, (events.get(l.dateKey) ?? 0) + 1);
    }
    let lm = 0, perfectDays = 0;
    if (N) {
      for (const [day, set] of byDay) { const frac = D ? Math.min(1, set.size / D) : 0; lm += ((XP.lmWeek * D) / N / workdaysPerWeek(day)) * frac; if (frac >= 1) perfectDays++; }
      lm += weekly.size * (XP.lmWeek / N);
    }
    for (const n of events.values()) lm += Math.min(XP.eventCapDay, n * XP.eventEach);
    let daily = 0;
    for (const rec of Object.values(s.daily?.[userId] ?? {})) daily += (rec.board ? XP.board : 0) + (rec.quiz === 'right' ? XP.quizRight : rec.quiz === 'wrong' ? XP.quizWrong : 0) + ((rec.minutes ?? 0) >= REWARD.playMinutes ? XP.play : 0);
    let meeting = 0; for (const att of Object.values(s.attendance)) { const st = att[userId]; if (st) meeting += XP.meeting[st]; }
    const special = (s.specials ?? []).filter(x => x.done[userId] != null).length * XP.special;
    const awards = (s.announcements ?? []).filter(a => a.winners.some(w => (w.kind === 'user' && w.id === userId) || (w.kind === 'dept' && w.id === u?.deptId))).length * XP.award;
    const bonus = s.bonusXp?.[userId] ?? 0;
    const total = Math.round(lm + daily + meeting + special + awards) + bonus;
    return { lm: Math.round(lm), daily, meeting, special, awards, perfectDays, bonus, total };
  });
}
export const playerLevel = (s: GameState, userId: string) => memo(s, 'plv|' + userId, () => ({ ...levelFromTable(playerXp(s, userId).total, PLAYER_LEVELS), ...playerXp(s, userId) }));

/** Team EXP = average member EXP (fair for any team size) + central-board bonuses (weekly rank, whole-team meeting turnout). */
export function teamXp(s: GameState, deptId: DeptId, now: Date) {
  const current = isoWeekKey(now);
  return memo(s, `txp|${deptId}|${current}`, () => {
    const members = s.users.filter(u => u.deptId === deptId && u.status === 'approved' && u.role === 'player');
    const avgXp = members.length ? Math.round(members.reduce((a, m) => a + playerXp(s, m.id).total - playerXp(s, m.id).bonus, 0) / members.length) : 0;
    const weeks = [...new Set(s.ledger.map(e => isoWeekKey(new Date(e.at))))].filter(w => w < current && w >= isoWeekKey(new Date(SEASON_START + 'T05:00:00Z')));
    let rankXp = 0, firsts = 0;
    for (const w of weeks) {
      const f = (e: LedgerEntry) => isoWeekKey(new Date(e.at)) === w;
      const order = deptRankByPct(s, now, weekPeriod(w), f);
      const r = order.findIndex(o => o.d.id === deptId); rankXp += XP.weekRank[r] ?? 0; if (r === 0) firsts++;
    }
    let meetXp = 0, fullMeetings = 0;
    for (const att of Object.values(s.attendance)) {
      if (!members.length) break;
      const came = members.filter(m => att[m.id]); const pct = came.length / members.length;
      if (pct >= 1) { meetXp += XP.meetFull; fullMeetings++; if (came.every(m => att[m.id] !== 'late')) meetXp += XP.meetAllOnTime; }
      else if (pct >= 0.8) meetXp += XP.meetMost; else if (pct >= 0.5) meetXp += XP.meetHalf;
    }
    return { avgXp, rankXp, firsts, meetXp, fullMeetings, members: members.length, total: avgXp + rankXp + meetXp };
  });
}
/** Team level 1–80 (v0.27; 1–50 in v0.19) is bought from the team fund by the dept head; `now` kept for call-site compatibility. */
export const teamLevel = (s: GameState, deptId: DeptId, _now?: Date) => {
  const level = Math.min(TEAM_MAX_LEVEL, Math.max(1, s.teamLv?.[deptId] ?? 1)); const max = level >= TEAM_MAX_LEVEL;
  const fund = Math.floor(fundOf(s, deptId)); const need = max ? 0 : teamLevelCost(level);
  return { level, max, fund, need, into: Math.min(fund, need), stage: teamStage(level) };
};

/** Daily list helpers. */
export function pendingDailyLms(s: GameState, userId: string, day: string) {
  const u = userById(s, userId); if (!u) return [];
  return u.activeLmIds.filter(id => lmById(id)?.frequency === 'daily' && !s.logs.some(l => l.userId === userId && l.lmId === id && l.dateKey === day));
}
export const nudgesFor = (s: GameState, userId: string, day: string) => (s.nudges ?? []).filter(n => n.to === userId && bkkDateKey(new Date(n.at)) === day);

/** Team stages (every 5 team levels): what the whole team unlocks together. */
export const TEAM_PERKS = [
  { level: 1, titleTh: 'ทีมเริ่มต้น', perkTh: 'Lv1–5 · บ้านทีม 1 ชั้น ของแต่งพื้นฐาน' },
  { level: 2, titleTh: 'ทีมตั้งใจ', perkTh: 'Lv6–10 · เสาไฟ ธงทีม กองพาเลท ซุ้มกาแฟ' },
  { level: 3, titleTh: 'ทีมสามัคคี', perkTh: 'Lv11–15 · ชั้นวางสินค้า โฟล์คลิฟท์ ซุ้มดอกไม้' },
  { level: 4, titleTh: 'ทีมพร้อมเพรียง', perkTh: 'Lv16–20 · ธงทีมบนหอกำไร โรงเรือน น้ำพุ ป้ายนีออน' },
  { level: 5, titleTh: 'ทีมมุ่งมั่น', perkTh: 'Lv21–25 · ขยายโซน 11×11 จุดชาร์จ EV โซลาร์ ศาลา' },
  { level: 6, titleTh: 'ทีมแกร่ง', perkTh: 'Lv26–30 · ตู้คอนเทนเนอร์ Dock ลานโดรน รถบรรทุก' },
  { level: 7, titleTh: 'ทีมดาวรุ่ง', perkTh: 'Lv31–35 · อาคารปีกที่ 2 ป้าย LED รูปปั้น กังหันลม' },
  { level: 8, titleTh: 'ทีมเหนือชั้น', perkTh: 'Lv36–40 · วงแสงรอบโซน สายพาน บอลลูน ถ้วยทอง' },
  { level: 9, titleTh: 'ทีมแชมป์', perkTh: 'Lv41–45 · ขยายโซน 13×13 หอเก็บน้ำ AGV ชิงช้าสวรรค์ จรวด' },
  { level: 10, titleTh: 'ทีมตำนาน', perkTh: 'Lv46–50 · มงกุฎทองเหนือโซน ลานเฮลิคอปเตอร์ อนุสาวรีย์ WIG 80M' },
  // v0.27 (Dew 2026-12-18): team levels 51–80
  { level: 11, titleTh: 'ทีมระดับประเทศ', perkTh: 'Lv51–55 · รั้วดอกไม้รอบโซน คลังสินค้า AS/RS รถบรรทุก EV สนามฟุตซอล' },
  { level: 12, titleTh: 'ทีมระดับภูมิภาค', perkTh: 'Lv56–60 · ซุ้มประตูทองหน้าโซน หอนาฬิกา หอควบคุม ต้นจามจุรียักษ์' },
  { level: 13, titleTh: 'ทีมระดับเอเชีย', perkTh: 'Lv61–65 · ขยายโซน 15×15 ขอบโซนเรืองแสง ประภาคาร สระว่ายน้ำ หัวรถจักร' },
  { level: 14, titleTh: 'ทีมระดับโลก', perkTh: 'Lv66–70 · ไฟสปอตไลต์ส่องฟ้า ท่าเรือ สวนญี่ปุ่น ฟาร์มโซลาร์' },
  { level: 15, titleTh: 'ทีมแห่งศตวรรษ', perkTh: 'Lv71–75 · วงแหวนโฮโลแกรม เครื่องบินขนส่ง มาสคอตยักษ์ ศาลาไทย' },
  { level: 16, titleTh: 'ทีมในตำนาน DDP', perkTh: 'Lv76–80 · มงกุฎเพชรเหนือโซน หอออโรร่า น้ำพุทองคำ รูปปั้นทองทีมตำนาน' },
];
export const teamTitle = (level: number) => TEAM_PERKS[teamStage(level) - 1].titleTh;

/** Dew 2026-12-12: launch gift — staff who entered the game before 14 Dec 2026 and log in on 14 Dec 08:00–18:00 (BKK) get +5 player Lv and 400 coins; each team gets 400 bricks once. */
export const LAUNCH_GIFT = { id: 'launch-2026-12-14', day: '2026-12-14', fromH: 8, toH: 18, levels: 5, coins: 400, teamBricks: 400 };
const bkkHour = (at: string) => new Date(Date.parse(at) + 7 * 3600000).getUTCHours();
export function giftOpen(at: string) { const d = bkkDateKey(new Date(at)); const h = bkkHour(at); return d === LAUNCH_GIFT.day && h >= LAUNCH_GIFT.fromH && h < LAUNCH_GIFT.toH; }
/** "Signed up and entered the game before the gift day": any in-game day, LM log or reward dated before it. */
export function giftEligible(s: GameState, userId: string) {
  const u = userById(s, userId); if (!u || u.role !== 'player' || u.status !== 'approved') return false;
  const before = (at: string) => bkkDateKey(new Date(at)) < LAUNCH_GIFT.day;
  return Object.keys(s.daily?.[userId] ?? {}).some(d => d < LAUNCH_GIFT.day) || s.logs.some(l => l.userId === userId && l.dateKey < LAUNCH_GIFT.day) || s.ledger.some(e => e.userId === userId && before(e.at));
}
export const giftClaimed = (s: GameState, userId: string) => !!s.gifts?.[LAUNCH_GIFT.id]?.users[userId];

/** Everything on the plaza news board: monthly award announcements, this month's special activity, Manager notices. */
export interface NewsItem { id: string; kind: 'award' | 'special' | 'notice' | 'event' | 'patch'; cat: NewsCat; title: string; at: string; by: string; until?: string }
function allNews(s: GameState, now: Date, events: GameEvent[] = EVENTS): (NewsItem & { live: boolean })[] {
  const t = now.getTime(); const started = (at: string) => Date.parse(at) <= t + 60000;
  const out: (NewsItem & { live: boolean })[] = [];
  for (const a of s.announcements ?? []) if (started(a.at)) out.push({ id: `ann-${a.id}`, kind: 'award', cat: 'award', title: a.title, at: a.at, by: a.by, live: t - Date.parse(a.at) < 40 * 86400000 });
  const sp = specialOf(s, now); if (sp) out.push({ id: `sp-${sp.month}`, kind: 'special', cat: 'special', title: sp.kind === 'hunt' ? 'กิจกรรมพิเศษ: หาน้องพาเลททอง' : 'กิจกรรมพิเศษ: ตอบคำถาม DDP 5 ข้อ', at: sp.at, by: sp.by, live: true });
  const today = bkkDateKey(now); // v0.26.5: coded events (by อีวี่) show from their start day to their end day
  for (const e of events) if (e.start <= today) out.push({ id: `ev-${e.id}`, kind: 'event', cat: 'special', title: e.title, at: eventStartIso(e), by: 'อีวี่', until: eventEndIso(e), live: eventLive(e, today) });
  for (const p of PATCH_NOTES) if (started(p.at)) out.push({ id: `pt-${p.id}`, kind: 'patch', cat: 'update', title: p.title, at: p.at, by: 'อีวี่', until: p.until, live: Date.parse(p.until) > t }); // v0.29.0: update patches by อีวี่
  for (const n of s.notices ?? []) if (started(n.at)) {
    const until = n.until ?? new Date(Date.parse(n.at) + 30 * 86400000).toISOString();
    out.push({ id: `nt-${n.id}`, kind: 'notice', cat: n.cat ?? (n.id.startsWith('lm-') ? 'update' : 'dept'), title: n.title, at: n.at, by: n.by, until, live: Date.parse(until) > t });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
/** Live items on the plaza news board (each must be read daily for the bonus). */
export function newsItems(s: GameState, now: Date, events: GameEvent[] = EVENTS): NewsItem[] { return allNews(s, now, events).filter(i => i.live).slice(0, 12); }
/** Expired notices and old award announcements, newest first, for the "ประกาศเก่า" tab. */
export function oldNews(s: GameState, now: Date): NewsItem[] { return allNews(s, now).filter(i => !i.live).slice(0, 60); }
export const unreadNews = (s: GameState, userId: string, now: Date) => { const read = dailyOf(s, userId, bkkDateKey(now)).news ?? []; return newsItems(s, now).filter(n => !read.includes(n.id)); };

/** Engagement for the Manager dashboard: a staff member is "active" on a day if they opened the game (any daily record) or logged an LM. */
export function activeOn(s: GameState, userId: string, day: string) { return !!s.daily?.[userId]?.[day] || s.logs.some(l => l.userId === userId && l.dateKey === day); }
export function engagement(s: GameState, now: Date, days = 14) {
  const staff = s.users.filter(u => u.role === 'player' && u.status === 'approved');
  const today = bkkDateKey(now); const out: { day: string; active: number; total: number; pct: number; play15: number; lmAll: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = bkkDateKey(new Date(now.getTime() - i * 86400000));
    const total = staff.length; const act = staff.filter(u => activeOn(s, u.id, day));
    const play15 = staff.filter(u => (s.daily?.[u.id]?.[day]?.minutes ?? 0) >= REWARD.playMinutes).length;
    const lmAll = staff.filter(u => { const d = u.activeLmIds.map(lmById).filter(l => l && l.frequency === 'daily'); return d.length > 0 && d.every(l => s.logs.some(x => x.userId === u.id && x.lmId === l!.id && x.dateKey === day)); }).length;
    out.push({ day, active: act.length, total, pct: total ? Math.round((act.length / total) * 100) : 0, play15, lmAll });
  }
  const avg = (xs: typeof out) => (xs.length ? Math.round(xs.reduce((a, x) => a + x.pct, 0) / xs.length) : 0);
  const last7 = out.slice(-7), prev7 = out.slice(-14, -7);
  return { days: out, today: out.find(d => d.day === today)!, avg7: avg(last7), prev7: avg(prev7), staff };
}

/** v0.20: attendance status relative to when the meeting was opened: first 5 minutes = early, up to 10 = on time, after that = late. */
export function joinStatus(openedAt: string, now: Date): 'early' | 'on_time' | 'late' {
  const m = (now.getTime() - Date.parse(openedAt)) / 60000; return m <= 5 ? 'early' : m <= 10 ? 'on_time' : 'late';
}
/** Start of the current round: the last closed meeting, or the season start. */
export const roundStart = (s: GameState) => { const r = s.rounds ?? []; return r.length ? r[r.length - 1].closedAt : SEASON_START + 'T00:00:00+07:00'; };
/** Weekly ranking across ALL departments for the running round. Unique places: total → main → who finished their last LM first → id. */
export function roundRanking(s: GameState, now: Date, from = roundStart(s)): RoundScore[] {
  const fromMs = Date.parse(from); const inRound = (at: string) => { const t = Date.parse(at); return t > fromMs && t <= now.getTime(); };
  const startDay = (() => { const d = bkkDateKey(new Date(fromMs)); return (s.rounds ?? []).length ? addDays(d, 1) : d; })();
  const period: Period = { key: 'r' + from, from: startDay, to: bkkDateKey(now) };
  let workdays = 0; for (let k = startDay < SEASON_START ? SEASON_START : startDay; k <= period.to; k = addDays(k, 1)) { if (isWorkday(k)) workdays++; }
  return s.users.filter(u => u.status === 'approved' && u.role === 'player').map(u => {
    const lmPct = lmPctOf(s, [u], now, period).pct;
    let att = 0;
    for (const [day, rec] of Object.entries(s.attendance)) { if (day < startDay || day > period.to) continue; const st = rec[u.id]; if (!st) continue; att = Math.max(att, st === 'late' ? ROUND_W.attLate : ROUND_W.att); }
    for (const [day, rec] of Object.entries(s.shifts ?? {})) if (day >= startDay && day <= period.to && rec[u.id]) att = ROUND_W.att;
    const logs = s.logs.filter(l => l.userId === u.id && inRound(l.at));
    const morning = logs.filter(l => { const h = new Date(Date.parse(l.at) + 7 * 3600000).getUTCHours(); return h < 12; }).length;
    const speed = logs.length ? Math.round((morning / logs.length) * ROUND_W.speed * 10) / 10 : 0;
    let playDays = 0; for (const [day, rec] of Object.entries(s.daily?.[u.id] ?? {})) if (day >= startDay && day <= period.to && (rec.minutes ?? 0) >= REWARD.playMinutes) playDays++;
    const play = workdays ? Math.round(Math.min(1, playDays / workdays) * ROUND_W.play * 10) / 10 : 0;
    const given = s.ledger.filter(e => e.userId === u.id && e.fund !== undefined && inRound(e.at)).reduce((a, e) => a - e.coins, 0);
    const donate = Math.round(Math.min(1, given / ROUND_W.donateFull) * ROUND_W.donate * 10) / 10;
    const main = Math.round((lmPct / 100) * ROUND_W.lm * 10) / 10 + att;
    const bonus = Math.round((speed + play + donate) * 10) / 10;
    const lastAt = logs.reduce((m, l) => (l.at > m ? l.at : m), '');
    return { userId: u.id, lmPct, att, main, speed, play, donate, bonus, total: Math.round((main + bonus) * 10) / 10, lastAt: lastAt || '9999' };
  }).sort((a, b) => b.total - a.total || b.main - a.main || a.lastAt.localeCompare(b.lastAt) || a.userId.localeCompare(b.userId));
}
/** Employee of the month: places in closed rounds of that BKK month, 1st = 3, 2nd = 2, 3rd = 1 (tie → more 1st places). */
export function monthStars(s: GameState, month: string) {
  const t: Record<string, { userId: string; pts: number; firsts: number; podiums: number }> = {};
  for (const r of s.rounds ?? []) { if (bkkDateKey(new Date(r.closedAt)).slice(0, 7) !== month) continue;
    r.top.forEach((x, i) => { const o = (t[x.userId] ??= { userId: x.userId, pts: 0, firsts: 0, podiums: 0 }); o.pts += 3 - i; o.podiums++; if (!i) o.firsts++; }); }
  return Object.values(t).sort((a, b) => b.pts - a.pts || b.firsts - a.firsts || b.podiums - a.podiums);
}
