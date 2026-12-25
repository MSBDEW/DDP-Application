import { lazy, Suspense, useState } from 'react';
import { BROWS, COSMETICS, CosmeticSlot, deptById, EYES, FACE_SHAPES, FACIAL, HAIR_COLORS, HAIR_STYLES, MOUTHS, NOSES, PET_LEVEL, PETS } from '../game/catalog';
import { Avatar, coinsOf, petsOwned, PLAYER_MAX_LEVEL, playerLevel, User } from '../game/economy';
import { fmt, nowIso, useGame, useStore } from './hooks';

const AvatarPreview = lazy(() => import('./AvatarPreview').then(m => ({ default: m.AvatarPreview })));
export const SKINS = ['#fbe3cf', '#f5d0b5', '#e8b996', '#d39b72', '#b97a52', '#8d5a3b', '#6b4226'];
const BODIES: [string, string][] = [['m', 'แบบชาย'], ['f', 'แบบหญิง'], ['n', 'กลางๆ']];
const TABS = ['ตัว', 'ผม', 'ตา/คิ้ว', 'จมูก/ปาก', 'หนวด', 'หมวก', 'หน้า', 'หลัง/ชุด', 'ถือ', 'สัตว์เลี้ยง'] as const;

/** v0.23: remove costumes the player is only trying on (not bought) before saving. Returns the clean avatar and whether anything was removed. */
export function ownedOnly(av: Avatar, u: User): [Avatar, boolean] {
  if (u.role === 'manager') return [av, false];
  const out: any = { ...av }; let cut = false;
  for (const slot of ['hat', 'face', 'back', 'suit', 'hand'] as const) {
    const c = COSMETICS.find(x => x.id === out[slot]); if (c && c.price > 0 && !u.owned.includes(c.id)) { delete out[slot]; cut = true; }
  }
  return [out, cut];
}
/** Avatar editor with live auto-rotating preview, free basics and a coin shop for special costumes. */
export function AvatarEditor({ user, value, onChange, toast }: { user: User; value: Avatar; onChange: (a: Avatar) => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const dept = deptById(user.deptId);
  const [tab, setTab] = useState<(typeof TABS)[number]>('ตัว');
  const me = s.users.find(u => u.id === user.id) ?? user; const coins = coinsOf(s, user.id);
  const isMgr = me.role === 'manager'; const isObs = me.role === 'observer'; const lvl = playerLevel(s, user.id).level; // v0.33: observers wear free items and what they already own
  const set = (p: Partial<Avatar>) => onChange({ ...value, ...p });
  // v0.23 (Dew): try a costume on before buying; bought costumes can be sold back at the same price
  const [trial, setTrial] = useState<{ id: string; prev: Avatar } | null>(null);
  const [focus, setFocus] = useState<string | null>(null); const [sure, setSure] = useState(false);
  const trialDef = trial && COSMETICS.find(c => c.id === trial.id); const focusDef = focus && COSMETICS.find(c => c.id === focus);
  const cancelTrial = () => { if (trial) onChange(trial.prev); setTrial(null); };
  const buyTrial = () => {
    if (!trialDef) return;
    const e = store.dispatch({ type: 'buyCosmetic', userId: user.id, itemId: trialDef.id });
    if (e) return toast(e === 'เหรียญไม่พอ' ? `ต้องใช้ 🪙${trialDef.price} (มี ${fmt(coins)})` : e);
    toast(`ได้ ${trialDef.nameTh} แล้ว! 🎉 อย่าลืมกดบันทึกลุค`, true); setTrial(null);
  };
  const sell = () => {
    if (!focusDef) return; if (!sure) return setSure(true);
    const e = store.dispatch({ type: 'sellCosmetic', userId: user.id, itemId: focusDef.id, at: nowIso() }); setSure(false);
    if (e) return toast(e);
    if ((value as any)[focusDef.slot] === focusDef.id) set({ [focusDef.slot]: undefined } as any);
    toast(`💰 ขายคืน ${focusDef.nameTh} ได้ 🪙${focusDef.price}`, true); setFocus(null);
  };
  const opt = (labels: string[], cur: number | undefined, key: keyof Avatar) => (
    <div className="chips opts">{labels.map((t, i) => <button key={t} className={(cur ?? 0) === i ? 'on' : ''} onClick={() => set({ [key]: i } as any)}>{t}</button>)}</div>
  );
  const items = (slots: CosmeticSlot[]) => (
    <div className="shop-grid">
      {slots.length === 1 && <button className={'shop ' + (!value[slots[0]] ? 'on' : '')} onClick={() => set({ [slots[0]]: undefined } as any)}><span className="emo">🚫</span>ไม่ใส่<b> </b></button>}
      {slots.includes('back') && <button className={'shop ' + (!value.back && !value.suit ? 'on' : '')} onClick={() => set({ back: undefined, suit: undefined })}><span className="emo">🚫</span>ไม่ใส่<b> </b></button>}
      {COSMETICS.filter(c => slots.includes(c.slot) && (!isObs || me.owned.includes(c.id) || (c.price === 0 && lvl >= c.minLevel))).map(c => {
        const locked = !isMgr && lvl < c.minLevel;
        const owned = isMgr || (!locked && (c.price === 0 || me.owned.includes(c.id))); const on = value[c.slot] === c.id;
        const trying = trial?.id === c.id;
        return <button key={c.id} className={'shop ' + (on ? 'on ' : '') + (c.price ? 'rare ' : '') + (locked ? 'locked' : '')} onClick={() => {
          setSure(false);
          if (owned) { const base = trial ? trial.prev : value; setTrial(null); setFocus(c.price > 0 && !isMgr && !isObs ? c.id : null); return onChange({ ...base, [c.slot]: on && !trying ? undefined : c.id } as any); }
          const base = trial ? trial.prev : value; setFocus(null);
          setTrial({ id: c.id, prev: base }); onChange({ ...base, [c.slot]: c.id } as any); // try it on first
        }}><span className="emo">{c.emoji}</span>{c.nameTh}<b>{trying ? '👀 กำลังลอง' : locked ? `🔒 Lv${c.minLevel} · ลองได้` : owned ? (on ? 'ใส่อยู่' : 'ใส่') : `👀 ลอง · 🪙${c.price}`}</b></button>;
      })}
    </div>
  );
  return (
    <div className="editor">
      <div className="avatar-box"><Suspense fallback={null}><AvatarPreview avatar={value} color={dept.color} pet={me.pet} /></Suspense>{!isObs && <span className="coins-tag">🪙 {fmt(coins)}</span>}</div>
      <div className="cat-tabs">{TABS.filter(t => !isObs || t !== 'สัตว์เลี้ยง').map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div className="opt-title">เลือก{tab === 'ตัว' ? 'รูปร่างและสีผิว' : tab}</div>
      {trialDef && <div className="try-bar"><span>👀 ลองใส่ <b>{trialDef.emoji} {trialDef.nameTh}</b></span>
        {!isMgr && lvl < trialDef.minLevel ? <small>🔒 ซื้อได้เมื่อถึง Lv{trialDef.minLevel}</small> : <button className="primary sm" onClick={buyTrial}>✅ ซื้อ 🪙{trialDef.price}</button>}
        <button className="sm" onClick={cancelTrial}>ถอดออก</button></div>}
      {!trialDef && focusDef && me.owned.includes(focusDef.id) && <div className="try-bar"><span>{focusDef.emoji} {focusDef.nameTh}</span>
        <button className={'sm ' + (sure ? 'danger' : '')} onClick={sell}>{sure ? `ยืนยันขาย 🪙${focusDef.price}?` : `💰 ขายคืน 🪙${focusDef.price}`}</button></div>}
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
        const need = Math.max(PET_LEVEL, p.minLevel); const has = isMgr || petsOwned(me).includes(p.id);
        const locked = !has && lvl < need; const on = me.pet === p.id;
        return <button key={p.id} className={'shop ' + (on ? 'on ' : '') + (locked ? 'locked' : '')} onClick={() => {
          if (locked) return toast(`${p.nameTh} ปลดล็อกเมื่อตัวละครถึง Lv${need} (ตอนนี้ Lv${lvl})`);
          if (on) { const e = store.dispatch({ type: 'setPet', userId: user.id, pet: '', at: nowIso() }); return e ? toast(e) : toast(`${p.emoji} พักสัตว์เลี้ยงไว้ที่บ้านแล้ว`); }
          if (!has && coins < p.price) return toast(`ต้องใช้ 🪙${p.price} (มี ${fmt(coins)})`);
          const e = store.dispatch({ type: 'setPet', userId: user.id, pet: p.id, at: nowIso() }); e ? toast(e) : toast(`${p.emoji} ${p.nameTh} จะเดินตามคุณทุกที่แล้ว!`, true);
        }}><span className="emo">{p.emoji}</span>{p.nameTh}<b>{locked ? `🔒 Lv${need}` : on ? 'ตัวของฉัน' : has ? 'สลับฟรี' : `ซื้อ 🪙${p.price}`}</b></button>; })}</div>}
      <p className="hint">{isMgr ? '👑 Manager ใช้ชุดได้ทุกแบบ' : isObs ? '👁 ผู้สังเกตการณ์แต่งตัวด้วยของฟรีได้ทุกอย่าง' : `ตัวละคร Lv${lvl}/${PLAYER_MAX_LEVEL} · ชุดพิเศษลองใส่ได้ก่อนซื้อ ปลดล็อกตามเลเวล แลกด้วยเหรียญ 🪙 และขายคืนได้ราคาเดิม`}</p>
    </div>
  );
}
