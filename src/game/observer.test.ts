import { describe, expect, it } from 'vitest';
import { applyAction, bricksOf, GameState, Action } from './economy';
import { seedState } from '../data/seed';
import { personSummary, rangeOf } from './summary';

const run = (s: GameState, ...acts: Action[]) => acts.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const obs = (id: string, role: any = 'observer'): Action => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: 'ผู้', lastName: 'บริหาร', gameName: id, deptId: 'admin', role, avatar: { body: 'm', hair: 0, skin: '#e8b996' } } });

describe('observer role (Dew 2026-12-07: executives / DDP team)', () => {
  it('signs up as observer and waits for Manager approval like everyone else', () => {
    const s = run(seedState(new Date()), obs('exec1'));
    const u = s.users.find(u => u.id === 'exec1')!;
    expect(u.role).toBe('observer'); expect(u.status).toBe('pending');
    expect(run(s, { type: 'approveUser', by: 'dew', userId: 'exec1' }).users.find(u => u.id === 'exec1')!.status).toBe('approved');
  });
  it('nobody can sign themselves up as a second manager', () => {
    const s = run(seedState(new Date()), obs('sneaky', 'manager'));
    const u = s.users.find(u => u.id === 'sneaky')!;
    expect(u.role).toBe('player'); expect(u.status).toBe('pending');
  });
  it('can join the meeting but never logs LMs, spends bricks or counts toward a department', () => {
    const now = new Date();
    let s = run(seedState(now), obs('exec1'), { type: 'approveUser', by: 'dew', userId: 'exec1' });
    const bricks = bricksOf(s, 'admin');
    expect(applyAction(s, { type: 'logLm', userId: 'exec1', lmId: 'adm-1', at: now.toISOString() }).error).toContain('ผู้สังเกตการณ์');
    expect(applyAction(s, { type: 'setActiveLms', userId: 'exec1', lmIds: ['adm-1'] }).error).toBeTruthy();
    expect(applyAction(s, { type: 'buyFireworks', userId: 'exec1', at: now.toISOString(), id: 'f1' }).error).toBeTruthy();
    s = run(s, { type: 'openMeeting', by: 'dew', at: now.toISOString() } as Action, { type: 'joinMeeting', userId: 'exec1', at: now.toISOString() });
    expect(s.inMeeting).toContain('exec1');
    expect(bricksOf(s, 'admin')).toBe(bricks);
    expect(personSummary(s, 'exec1', rangeOf('season', now), now).lmExp).toBe(0);
  });
});
