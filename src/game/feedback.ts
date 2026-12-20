/**
 * v0.32.0 (Dew 2026-12-20): two mailboxes beside the Manager HQ (left: anonymous, right: named).
 *  1. 💌 Anonymous letter box: a letter (subject + detail) to the Manager. No name is stored anywhere; only the Manager can read it.
 *     No reply, no limit, no category. The Manager can keep letters in a folder or delete them.
 *  2. 🐞 Game report box (with name): bug reports and game suggestions. The Manager accepts (and picks a reward tier) or
 *     rejects with a reason, then marks accepted items as fixed. Every report can be rewarded, duplicates too (the Manager decides).
 *     Everyone can see the list (to avoid double reports) and the reporter sees status changes.
 *  Reward coins are personal only: never counted in rankings, LM or team points (like duel coins).
 */
export interface Letter { id: string; title: string; detail: string; at: string; read?: boolean; kept?: boolean }
export type ReportKind = 'bug' | 'idea';
export type ReportStatus = 'new' | 'accepted' | 'rejected' | 'fixed';
export type RewardTier = 'bugS' | 'bugL' | 'idea';
export interface Report {
  id: string; userId: string; kind: ReportKind; title: string; detail: string; at: string; status: ReportStatus;
  tier?: RewardTier; coins?: number; note?: string; decidedAt?: string; fixedAt?: string; fixNote?: string;
}

export const FEEDBACK = { titleMax: 80, detailMax: 1000, keepLetters: 300, keepReports: 300 };
export const REWARD_TIERS: Record<RewardTier, { th: string; coins: number }> = {
  bugS: { th: '🐞 Bug เล็ก', coins: 20 },
  bugL: { th: '🐛 Bug ใหญ่', coins: 50 },
  idea: { th: '💡 ข้อเสนอแนะที่นำไปใช้', coins: 30 },
};
export const KIND_TH: Record<ReportKind, string> = { bug: '🐞 แจ้ง Bug', idea: '💡 ข้อเสนอแนะ' };
export const STATUS_TH: Record<ReportStatus, string> = { new: '📥 ได้รับแล้ว', accepted: '✅ รับเรื่อง', rejected: '❌ ไม่รับ', fixed: '🛠️ แก้ไขแล้ว' };

/** Trim, collapse runs of blank lines and check the length limits. Returns an error message or the cleaned text. */
export function cleanLetter(title: string, detail: string): { error?: string; title: string; detail: string } {
  const t = title.replace(/\s+/g, ' ').trim(); const d = detail.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if (!t) return { error: 'ใส่หัวเรื่องก่อนนะ', title: t, detail: d };
  if (!d) return { error: 'ใส่รายละเอียดก่อนนะ', title: t, detail: d };
  if ([...t].length > FEEDBACK.titleMax) return { error: `หัวเรื่องยาวได้ไม่เกิน ${FEEDBACK.titleMax} ตัวอักษร`, title: t, detail: d };
  if ([...d].length > FEEDBACK.detailMax) return { error: `รายละเอียดยาวได้ไม่เกิน ${FEEDBACK.detailMax} ตัวอักษร`, title: t, detail: d };
  return { title: t, detail: d };
}

/** Reports whose status changed after the reporter last looked (red dot for the reporter). */
export const reportUpdates = (reports: Report[] | undefined, userId: string, seen: string) =>
  (reports ?? []).filter(r => r.userId === userId && ((r.decidedAt ?? '') > seen || (r.fixedAt ?? '') > seen));
/** Manager badge: unread letters + reports still waiting for a decision. */
export const managerInbox = (letters: Letter[] | undefined, reports: Report[] | undefined) =>
  ({ letters: (letters ?? []).filter(l => !l.read).length, reports: (reports ?? []).filter(r => r.status === 'new').length });
