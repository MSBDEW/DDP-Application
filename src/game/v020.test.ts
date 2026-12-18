import { Action, applyAction, CHAT_BUBBLE_MS, CHAT_KEEP, chatBubbleOf, emptyState, GameState } from './economy';
import { BIG_DECOS, COSMETICS, DECORATIONS } from './catalog';
import { wrapChat } from '../three/ChatBubble';
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, deptId: string, role?: 'manager' | 'observer') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const ok = (id: string) => ({ type: 'approveUser', by: 'm', userId: id } as Action);
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('s1', 'solution'), reg('o1', 'solution', 'observer'), reg('p1', 'admin'), ok('s1'), ok('o1'));
const t = (sec: number) => new Date(Date.UTC(2026, 11, 14, 3, 0, sec)).toISOString();
const chat = (userId: string, text: string, sec: number, id = userId + sec): Action => ({ type: 'chat', userId, text, at: t(sec), id });

describe('v0.20 catalog', () => {
  test('30 new personal items and 30 new team decorations, spread over every category', () => {
    const c = COSMETICS.filter(x => x.added === '0.20'), d = DECORATIONS.filter(x => x.added === '0.20' && !x.tree);
    expect(c).toHaveLength(30); expect(d).toHaveLength(30);
    expect(new Set(c.map(x => x.slot))).toEqual(new Set(['hat', 'face', 'back', 'suit', 'hand']));
    for (const slot of ['hat', 'face', 'back', 'suit', 'hand']) expect(c.filter(x => x.slot === slot).length).toBeGreaterThanOrEqual(5);
    expect(new Set(d.map(x => x.tier)).size).toBe(4);
    expect(COSMETICS.filter(x => (x.added ?? '') <= '0.20')).toHaveLength(65); expect(DECORATIONS.filter(x => (x.added ?? '') <= '0.20')).toHaveLength(78);
  });
  test('ids are unique, lists are sorted by unlock level, big decorations are known', () => {
    expect(new Set(COSMETICS.map(x => x.id)).size).toBe(COSMETICS.length);
    expect(new Set(DECORATIONS.map(x => x.id)).size).toBe(DECORATIONS.length);
    for (const l of [COSMETICS, DECORATIONS]) l.forEach((x, i) => i && expect(x.minLevel).toBeGreaterThanOrEqual(l[i - 1].minLevel));
    for (const id of ['pond', 'tent', 'foodtruck', 'playground', 'pavilion', 'tram', 'stage', 'aquarium', 'crane', 'airship', 'goldtruck', 'skygarden']) expect(BIG_DECOS.has(id)).toBe(true);
  });
  test('13 tree decorations with different shapes, spread from Lv1 to Lv47', () => {
    const t = DECORATIONS.filter(x => x.tree && x.added === '0.20');
    expect(t).toHaveLength(13); expect(t.every(x => x.id.startsWith('t_') && x.added === '0.20')).toBe(true);
    expect(Math.min(...t.map(x => x.minLevel))).toBe(1); expect(Math.max(...t.map(x => x.minLevel))).toBe(47);
    expect(new Set(t.map(x => x.tier)).size).toBe(4);
  });
  test('new team decorations follow the v0.19 price rule', () => {
    for (const d of DECORATIONS.filter(x => x.added === '0.20')) expect(d.cost).toBe(Math.round(((40 + 20 * d.minLevel) * (BIG_DECOS.has(d.id) ? 1.4 : 1)) / 10) * 10);
  });
});

describe('v0.20 chat', () => {
  test('approved players, observers and the Manager can chat; text is trimmed', () => {
    const s = run(base(), chat('s1', '  สวัสดี   ทุกคน ', 0), chat('o1', 'hi', 1), chat('m', 'ยินดีต้อนรับ', 2));
    expect(s.chats!.map(c => c.text)).toEqual(['สวัสดี ทุกคน', 'hi', 'ยินดีต้อนรับ']);
  });
  test('pending users, empty and over-60-character messages are refused', () => {
    const s = base();
    expect(applyAction(s, chat('p1', 'hi', 0)).error).toBe('ไม่ได้รับอนุญาต');
    expect(applyAction(s, chat('s1', '   ', 0)).error).toBe('พิมพ์ข้อความก่อนส่ง');
    expect(applyAction(s, chat('s1', 'ก'.repeat(61), 0)).error).toContain('60');
    expect(applyAction(s, chat('s1', 'ก'.repeat(60), 0)).error).toBeUndefined();
  });
  test('3-second gap between one person\'s messages; history keeps the last 50', () => {
    let s = run(base(), chat('s1', 'a', 0));
    expect(applyAction(s, chat('s1', 'b', 2)).error).toBe('ส่งถี่ไป รอสักครู่นะ');
    s = run(s, chat('o1', 'b', 1));
    for (let i = 0; i < 60; i++) s = run(s, chat('s1', 'm' + i, 3 + i * 3));
    expect(s.chats).toHaveLength(CHAT_KEEP); expect(s.chats![s.chats!.length - 1].text).toBe('m59');
  });
  test('bubble shows the latest message for 8 seconds only', () => {
    const s = run(base(), chat('s1', 'first', 0), chat('s1', 'second', 4));
    const at = Date.parse(t(4));
    expect(chatBubbleOf(s, 's1', at + 1000)?.text).toBe('second');
    expect(chatBubbleOf(s, 's1', at + CHAT_BUBBLE_MS + 1)).toBeUndefined();
    expect(chatBubbleOf(s, 'o1', at)).toBeUndefined();
  });
  test('only the Manager can delete a message', () => {
    let s = run(base(), chat('s1', 'oops', 0, 'c1'));
    expect(applyAction(s, { type: 'deleteChat', by: 's1', chatId: 'c1' }).error).toBe('เฉพาะ Manager ลบข้อความได้');
    s = run(s, { type: 'deleteChat', by: 'm', chatId: 'c1' });
    expect(s.chats).toHaveLength(0);
  });
  test('long bubbles wrap onto two lines', () => {
    expect(wrapChat('สั้น')).toEqual(['สั้น']);
    expect(wrapChat('ก'.repeat(40))).toHaveLength(2);
  });
});
