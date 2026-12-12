import { lazy, Suspense, useState } from 'react';
import { BROWS, COSMETICS, CosmeticSlot, deptById, EYES, FACE_SHAPES, FACIAL, HAIR_COLORS, HAIR_STYLES, MOUTHS, NOSES, PET_CHANGE_COST, PET_LEVEL, PETS } from '../game/catalog';
import { Avatar, coinsOf, playerLevel, User } from '../game/economy';
import { fmt, nowIso, useGame, useStore } from './hooks';

const AvatarPreview = lazy(() => import('./AvatarPreview').then(m => ({ default: m.AvatarPreview })));
export const SKINS = ['#fbe3cf', '#f5d0b5', '#e8b996', '#d39b72', '#b97a52', '#8d5a3b', '#6b4226'];
const BODIES: [string, string][] = [['m', 'แบบชาย'], ['f', 'แบบหญิง'], ['n', 'กลางๆ']];
const TABS = ['ตัว', 'ผม', 'ตา/คิ้ว', 'จมูก/ปาก', 'หนวด', 'หมวก', 'หน้า', 'หลัง/ชุด', 'ถือ', 'สัตว์เลี้ยง'] as const;

/** Avatar editor with live auto-rotating preview, free basics and a coin shop for special costumes. */
export function AvatarEditor({ user, value, onChange, toast }: { user: User; value: Avatar; onChange: (a: Avatar) => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const dept = deptById(user.deptId);
  const [tab, setTab] = useState<(typeof TABS)[number]>('ตัว');
  const me = s.users.find(u => u.id === user.id) ?? user; const coins = coinsOf(s, user.id);
  const isMgr = me.role === 'manager'; const lvl = playerLevel(s, user.id).level;
  const set = (p: Partial<Avatar>) => onChange({ ...value, ...p });
  const opt = (labels: string[], cur: number | undefined, key: keyof Avatar) => (
    <div className="chips opts">{labels.map((t, i) => <button key={t} className={(cur ?? 0) === i ? 'on' : ''} onClick={() => set({ [key]: i } as any)}>{t}</button>)}</div>
  );
  const items = (slots: CosmeticSlot[]) => (
    <div className="shop-grid">
      {slots.length === 1 && <button className={'shop ' + (!value[slots[0]] ? 'on' : '')} onClick={() => set({ [slots[0]]: undefined } as any)}><span className="emo">🚫</span>ไม่ใส่<b> </b></button>}
      {slots.includes('back') && <button className={'shop ' + (!value.back && !value.suit ? 'on' : '')} onClick={() => set({ back: undefined, suit: undefined })}><span className="emo">🚫</span>ไม่ใส่<b> </b></button>}
      {COSMETICS.filter(c => slots.includes(c.slot)).map(c => {
        const locked = !isMgr && lvl < c.minLevel;
        const owned = isMgr || (!locked && (c.price === 0 || me.owned.includes(c.id))); const on = value[c.slot] === c.id;
        return <button key={c.id} className={'shop ' + (on ? 'on ' : '') + (c.price ? 'rare ' : '') + (locked ? 'locked' : '')} onClick={() => {
          if (locked) return toast(`ปลดล็อกเมื่อตัวละครถึง Lv${c.minLevel} (ตอนนี้ Lv${lvl})`);
          if (owned) return set({ [c.slot]: on ? undefined : c.id } as any);
          const e = store.dispatch({ type: 'buyCosmetic', userId: user.id, itemId: c.id });
          if (e) return toast(e === 'เหรียญไม่พอ' ? `ต้องใช้ 🪙${c.price} (มี ${fmt(coins)})` : e);
          toast(`ได้ ${c.nameTh} แล้ว! 🎉`, true); set({ [c.slot]: c.id } as any);
        }}><span className="emo">{c.emoji}</span>{c.nameTh}<b>{locked ? `🔒 Lv${c.minLevel}` : owned ? (on ? 'ใส่อยู่' : 'ใส่') : `🪙${c.price}`}</b></button>;
      })}
    </div>
  );
  return (
    <div className="editor">
      <div className="avatar-box"><Suspense fallback={null}><AvatarPreview avatar={value} color={dept.color} pet={me.pet} /></Suspense><span className="coins-tag">🪙 {fmt(coins)}</span></div>
      <div className="cat-tabs">{TABS.map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div className="opt-title">เลือก{tab === 'ตัว' ? 'รูปร่างและสีผิว' : tab}</div>
      {tab === 'ตัว' && <>
        <div className="chips opts">{BODIES.map(([k, t]) => <button key={k} className={value.body === k ? 'on' : ''} onClick={() => set({ body: k })}>{t}</button>)}</div>
        {opt(FACE_SHAPES, value.shape, 'shape')}
        <div className="chips opts">{SKINS.map(c => <button key={c} className={'swatch ' + (value.skin === c ? 'on' : '')} style={{ background: c }} onClick={() => set({ skin: c })} aria-label="สีผิว" />)}</div>
      </>}
      {tab === 'ผม' && <>{opt(HAIR_STYLES, value.hair, 'hair')}
        <div className="chips opts">{HAIR_COLORS.map((c, i) => <button key={c} className={'swatch ' + ((value.hairColor ?? 0) === i ? 'on' : '')} style={{ background: c }} onClick={() => set({ hairColor: i })} aria-label="สีผม" />)}</div></>}
      {tab === 'ตา/คิ้ว' && <>{opt(EYES, value.eyes, 'eyes')}<div className="opt-title">คิ้ว</div>{opt(BROWS, value.brows, 'brows')}</>}
      {tab === 'จมูก/ปาก' && <>{opt(NOSES, value.nose, 'nose')}<div className="opt-title">ปาก</div>{opt(MOUTHS, value.mouth, 'mouth')}</>}
      {tab === 'หนวด' && opt(FACIAL, value.facial, 'facial')}
      {tab === 'หมวก' && items(['hat'])}
      {tab === 'หน้า' && items(['face'])}
      {tab === 'หลัง/ชุด' && items(['back', 'suit'])}
      {tab === 'ถือ' && items(['hand'])}
      {tab === 'สัตว์เลี้ยง' && <div className="shop-grid">{PETS.map(p => {
        const locked = !isMgr && lvl < PET_LEVEL; const on = me.pet === p.id; const cost = me.pet && !on && !isMgr ? PET_CHANGE_COST : 0;
        return <button key={p.id} className={'shop ' + (on ? 'on ' : '') + (locked ? 'locked' : '')} onClick={() => {
          if (locked) return toast(`สัตว์เลี้ยงปลดล็อกเมื่อตัวละครถึง Lv${PET_LEVEL} (ตอนนี้ Lv${lvl})`);
          if (on) return;
          const e = store.dispatch({ type: 'setPet', userId: user.id, pet: p.id, at: nowIso() }); e ? toast(e) : toast(`${p.emoji} ${p.nameTh} จะเดินตามคุณทุกที่แล้ว!`, true);
        }}><span className="emo">{p.emoji}</span>{p.nameTh}<b>{locked ? `🔒 Lv${PET_LEVEL}` : on ? 'ตัวของฉัน' : cost ? `เปลี่ยน 🪙${cost}` : 'เลือกฟรี'}</b></button>; })}</div>}
      <p className="hint">{isMgr ? '👑 Manager ใช้ชุดได้ทุกแบบ' : `ตัวละคร Lv${lvl}/15 · ชุดพิเศษปลดล็อกตามเลเวล แล้วแลกด้วยเหรียญ 🪙 จากภารกิจประจำวัน`}</p>
    </div>
  );
}
