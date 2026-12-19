import type { GameState } from './economy';
import { bkkDateKey } from './time';

/** v0.28 RPS duel (Dew 2026-12-18): challenge a player of another team; see docs/superpowers/specs/2026-12-18-rps-duel-design.md */
export type Hand = 'rock' | 'paper' | 'scissors';
export const HANDS: Hand[] = ['rock', 'scissors', 'paper'];
export const HAND_INFO: Record<Hand, { emoji: string; th: string }> = { rock: { emoji: '✊', th: 'ค้อน' }, scissors: { emoji: '✌️', th: 'กรรไกร' }, paper: { emoji: '✋', th: 'กระดาษ' } };
export const DUEL = { perDay: 3, incomingPerDay: 3, stakes: [10, 20, 30, 40], shieldCost: 40, shieldCharges: 2, keep: 1500,
  /** v0.30 bonus question after a win: right +10 from the system, wrong or late gives 10 back to the beaten player. */ quizCoins: 10, quizSec: 30, quizGraceSec: 5 };
export interface Duel { id: string; at: string; from: string; to: string; stake: number; a: Hand; d: Hand; shield: boolean;
  result: 'win' | 'lose' | 'draw' | 'reflect'; /** attacker's coin change; the defender gets the opposite */ coins: number;
  /** v0.30: a bonus question is owed (attacker won) */ q?: boolean;
  /** v0.30: answered — right or wrong, attacker's coin change, when */ quiz?: { ok: boolean; coins: number; choice: number; at: string } }

export const beats = (x: Hand, y: Hand) => (x === 'rock' && y === 'scissors') || (x === 'scissors' && y === 'paper') || (x === 'paper' && y === 'rock');
/** Same pick on every device for a player who never chose a hand: from their id and the day. */
export function defaultHand(userId: string, day: string): Hand {
  let h = 0; for (const ch of userId + '|' + day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return HANDS[h % 3];
}
export const handOf = (s: GameState, userId: string, at: string): Hand => s.rpsHand?.[userId] ?? defaultHand(userId, bkkDateKey(new Date(at)));
export const duelsOn = (s: GameState, day: string) => (s.duels ?? []).filter(d => bkkDateKey(new Date(d.at)) === day);
export function duelStatus(s: GameState, userId: string, at: string) {
  const today = duelsOn(s, bkkDateKey(new Date(at)));
  const mine = today.filter(d => d.from === userId);
  return { left: Math.max(0, DUEL.perDay - mine.length), targets: mine.map(d => d.to), incoming: today.filter(d => d.to === userId).length, shield: s.shields?.[userId] ?? 0 };
}
export function resolveDuel(a: Hand, d: Hand, stake: number, shield: boolean): Pick<Duel, 'result' | 'coins'> {
  if (a === d) return { result: 'draw', coins: 0 };
  if (beats(a, d)) return shield ? { result: 'reflect', coins: -stake / 2 } : { result: 'win', coins: stake };
  return { result: 'lose', coins: -stake };
}
export const duelLog = (s: GameState, userId: string, n = 30) => (s.duels ?? []).filter(d => d.from === userId || d.to === userId).slice(-n).reverse();
/** v0.30: the attacker's won duel whose bonus question is still unanswered. */
export const pendingQuiz = (s: GameState, userId: string) => (s.duels ?? []).find(d => d.from === userId && d.q && !d.quiz);
export const quizLeftSec = (d: Duel, nowMs: number) => Math.max(0, DUEL.quizSec - Math.floor((nowMs - Date.parse(d.at)) / 1000));
