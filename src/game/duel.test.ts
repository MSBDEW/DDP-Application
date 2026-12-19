import { Action, applyAction, coinsOf, emptyState, GameState, ranking } from './economy';
import { beats, defaultHand, DUEL, duelStatus, handOf, pendingQuiz } from './duel';
import { duelQuiz } from './quiz';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const err = (s: GameState, a: Action) => applyAction(s, a).error;
const reg = (id: string, deptId: string, role?: 'manager' | 'observer') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const ok = (id: string) => ({ type: 'approveUser', by: 'm', userId: id } as Action);
const MON = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 14, h - 7, m)).toISOString(); // Monday 14 Dec, Bangkok hour h
const SUN = new Date(Date.UTC(2026, 11, 20, 3)).toISOString();
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'solution'), reg('a2', 'solution'), reg('o', 'solution', 'observer'),
  reg('b', 'admin'), reg('c', 'admin'), reg('d', 'asset'), reg('e', 'inventory'), ...['a', 'a2', 'o', 'b', 'c', 'd', 'e'].map(ok),
  { type: 'grantCoinsAll', by: 'm', id: 'seed', coins: 200, reason: 'seed', at: MON(8) } as Action);
const hand = (userId: string, h: 'rock' | 'paper' | 'scissors'): Action => ({ type: 'setHand', userId, hand: h, at: MON(8) });
const duel = (from: string, to: string, h: 'rock' | 'paper' | 'scissors', stake = 20, at = MON(9), id = from + to + at): Action => ({ type: 'duel', id, from, to, hand: h, stake, at });

describe('RPS duel', () => {
  test('rock beats scissors beats paper beats rock', () => {
    expect(beats('rock', 'scissors')).toBe(true); expect(beats('scissors', 'paper')).toBe(true); expect(beats('paper', 'rock')).toBe(true);
    expect(beats('scissors', 'rock')).toBe(false); expect(beats('rock', 'rock')).toBe(false);
  });
  test('a player without a set hand gets the same hand on every device, a set hand wins over it', () => {
    const s = base(); expect(defaultHand('b', '2026-12-14')).toBe(defaultHand('b', '2026-12-14'));
    expect(handOf(s, 'b', MON(9))).toBe(defaultHand('b', '2026-12-14'));
    expect(handOf(run(s, hand('b', 'paper')), 'b', MON(9))).toBe('paper');
  });
  test('win takes the stake, loss pays the same stake, draw changes nothing', () => {
    let s = run(base(), hand('b', 'scissors'), hand('c', 'paper'), hand('d', 'rock'));
    s = run(s, duel('a', 'b', 'rock', 40, MON(9), 'w1')); expect(coinsOf(s, 'a')).toBe(240); expect(coinsOf(s, 'b')).toBe(160);
    s = run(s, { type: 'answerDuelQuiz', userId: 'a', duelId: 'w1', choice: duelQuiz('w1', 'admin').answer, at: MON(9) }); // +10 bonus
    s = run(s, duel('a', 'c', 'rock', 30, MON(10))); expect(coinsOf(s, 'a')).toBe(220); expect(coinsOf(s, 'c')).toBe(230);
    s = run(s, duel('a', 'd', 'rock', 10, MON(11))); expect(coinsOf(s, 'a')).toBe(220); expect(coinsOf(s, 'd')).toBe(200);
    expect(s.duels!.map(x => x.result)).toEqual(['win', 'lose', 'draw']);
    expect(s.duels![0]).toMatchObject({ from: 'a', to: 'b', a: 'rock', d: 'scissors', stake: 40, coins: 40, shield: false });
  });
  test('3 challenges a day, never the same person twice a day, again tomorrow', () => {
    let s = run(base(), duel('a', 'b', 'rock', 10, MON(9)));
    expect(err(s, duel('a', 'b', 'paper', 10, MON(10)))).toMatch('วันนี้');
    s = run(s, duel('a', 'c', 'rock', 10, MON(10)), duel('a', 'd', 'rock', 10, MON(11)));
    expect(err(s, duel('a', 'e', 'rock', 10, MON(12)))).toMatch(String(DUEL.perDay));
    const tue = new Date(Date.UTC(2026, 11, 15, 3)).toISOString();
    expect(err(s, duel('a', 'b', 'rock', 10, tue))).toBeUndefined();
  });
  test('a person can be challenged at most 3 times a day', () => {
    const s = run(base(), reg('f', 'asset'), ok('f'), { type: 'grantCoinsAll', by: 'm', id: 'f', coins: 100, reason: 'x', at: MON(8) } as Action,
      duel('b', 'a', 'rock', 10, MON(9)), duel('c', 'a', 'rock', 10, MON(9, 1)), duel('d', 'a', 'rock', 10, MON(9, 2)));
    expect(err(s, duel('e', 'a', 'rock', 10, MON(9, 3)))).toMatch('ถูกท้า');
    expect(duelStatus(s, 'a', MON(10)).incoming).toBe(3);
  });
  test('only players of other teams, allowed stakes, enough coins on both sides, closed on Sunday', () => {
    const s = base();
    expect(err(s, duel('a', 'a2', 'rock'))).toMatch('ทีมอื่น');
    expect(err(s, duel('a', 'o', 'rock'))).toBeTruthy(); expect(err(s, duel('o', 'b', 'rock'))).toBeTruthy();
    expect(err(s, duel('m', 'b', 'rock'))).toBeTruthy(); expect(err(s, duel('a', 'b', 'rock', 15))).toBeTruthy();
    const poor = run(s, { type: 'donate', userId: 'b', coins: 185, at: MON(8) } as Action);
    expect(err(poor, duel('a', 'b', 'rock', 20))).toMatch('เหรียญ');
    expect(err(s, duel('a', 'b', 'rock', 20, SUN))).toBeTruthy();
    expect(err(s, { type: 'setHand', userId: 'a', hand: 'paper', at: SUN })).toBeUndefined();
  });
  test('shield costs 40, blocks 2 challenges whatever the result, flips a win into a loss paying half the stake', () => {
    let s = run(base(), hand('b', 'scissors'), { type: 'buyShield', userId: 'b', at: MON(8) });
    expect(coinsOf(s, 'b')).toBe(160); expect(s.shields?.b).toBe(DUEL.shieldCharges);
    s = run(s, duel('a', 'b', 'rock', 40)); // a would win → reflect: a pays 20 to b
    expect(coinsOf(s, 'a')).toBe(180); expect(coinsOf(s, 'b')).toBe(180); expect(s.duels![s.duels!.length - 1]).toMatchObject({ result: 'reflect', coins: -20, shield: true });
    s = run(s, duel('e', 'b', 'scissors', 20, MON(10))); // draw still uses a charge
    expect(s.shields?.b).toBe(0); expect(coinsOf(s, 'b')).toBe(180);
    s = run(s, duel('d', 'b', 'rock', 20, MON(11))); // no shield left: normal win
    expect(coinsOf(s, 'b')).toBe(160); expect(s.duels![s.duels!.length - 1].result).toBe('win');
  });
  test('shielded defender who wins gets the full stake', () => {
    const s = run(base(), hand('b', 'paper'), { type: 'buyShield', userId: 'b', at: MON(8) }, duel('a', 'b', 'rock', 30));
    expect(coinsOf(s, 'a')).toBe(170); expect(coinsOf(s, 'b')).toBe(190); expect(s.shields?.b).toBe(1);
  });
  test('cannot hold two shields at once, needs 40 coins', () => {
    const s = run(base(), { type: 'buyShield', userId: 'b', at: MON(8) });
    expect(err(s, { type: 'buyShield', userId: 'b', at: MON(8) })).toBeTruthy();
    expect(err(base(), { type: 'buyShield', userId: 'o', at: MON(8) })).toBeTruthy();
  });
  test('duel coins never count toward rankings', () => {
    const s = run(base(), hand('b', 'scissors'), duel('a', 'b', 'rock', 40));
    expect(ranking(s, () => true).find(r => r.user.id === 'a')!.points).toBe(0);
  });
});

describe('v0.30 bonus question after a won duel', () => {
  const won = () => run(base(), hand('b', 'scissors'), duel('a', 'b', 'rock', 20, MON(9), 'd1'));
  const q = (s: GameState) => duelQuiz('d1', 'admin');
  test('only a win by the attacker owes a question, and the next duel waits for it', () => {
    const s = won(); expect(pendingQuiz(s, 'a')?.id).toBe('d1'); expect(pendingQuiz(s, 'b')).toBeUndefined();
    expect(err(s, duel('a', 'd', 'rock', 10, MON(10)))).toMatch('คำถามโบนัส');
    const lost = run(base(), hand('b', 'paper'), duel('a', 'b', 'rock', 20));
    expect(pendingQuiz(lost, 'a')).toBeUndefined();
  });
  test('right answer within 30 s: +10 from the system', () => {
    const s0 = won(); const s = run(s0, { type: 'answerDuelQuiz', userId: 'a', duelId: 'd1', choice: q(s0).answer, at: MON(9, 0) });
    expect(coinsOf(s, 'a')).toBe(230); expect(coinsOf(s, 'b')).toBe(180); expect(pendingQuiz(s, 'a')).toBeUndefined();
    expect(err(s, { type: 'answerDuelQuiz', userId: 'a', duelId: 'd1', choice: 0, at: MON(9, 0) })).toBeTruthy();
    expect(err(s, duel('a', 'd', 'rock', 10, MON(10)))).toBeUndefined();
  });
  test('wrong answer gives 10 back to the beaten player', () => {
    const s0 = won(); const s = run(s0, { type: 'answerDuelQuiz', userId: 'a', duelId: 'd1', choice: (q(s0).answer + 1) % 4, at: MON(9, 0) });
    expect(coinsOf(s, 'a')).toBe(210); expect(coinsOf(s, 'b')).toBe(190);
  });
  test('answering after the time limit counts as wrong, even with the right choice', () => {
    const s0 = won(); const s = run(s0, { type: 'answerDuelQuiz', userId: 'a', duelId: 'd1', choice: q(s0).answer, at: MON(9, 1) });
    expect(coinsOf(s, 'a')).toBe(210); expect(s.duels![0].quiz?.ok).toBe(false);
  });
  test('a wrong answer may take coins below zero', () => {
    const s0 = run(won(), { type: 'donate', userId: 'a', coins: 215, at: MON(9) } as Action);
    const s = run(s0, { type: 'answerDuelQuiz', userId: 'a', duelId: 'd1', choice: (q(s0).answer + 1) % 4, at: MON(9, 0) });
    expect(coinsOf(s, 'a')).toBe(-5); expect(coinsOf(s, 'b')).toBe(190);
  });
  test('the bonus question has 4 choices and one right answer', () => {
    const qq = duelQuiz('x1', 'asset'); expect(qq.choices).toHaveLength(4); expect(qq.choices[qq.answer]).toBeTruthy();
  });
});
