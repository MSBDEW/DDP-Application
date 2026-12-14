import { useState } from 'react';
import { minLmsFor } from '../game/catalog';
import type { Avatar, User } from '../game/economy';
import { useGame, useStore } from './hooks';
import { AvatarEditor, ownedOnly } from './AvatarEditor';
import { LmPicker } from './LmPicker';

export function SetupScreen({ user }: { user: User }) {
  const store = useStore(); const gs = useGame();
  const [av, setAv] = useState<Avatar>(user.avatar);
  const [lms, setLms] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const save = () => {
    const e = store.dispatch({ type: 'setAvatar', userId: user.id, avatar: ownedOnly(av, user)[0] }) || store.dispatch({ type: 'setActiveLms', userId: user.id, lmIds: lms });
    if (e) setErr(e);
  };
  return (
    <div className="screen setup">
      <h2>สร้างตัวละครของคุณ</h2>
      <AvatarEditor user={user} value={av} onChange={setAv} toast={t => setErr(t)} />
      <h2>เลือกภารกิจ (LM) ของคุณ</h2>
      <LmPicker user={user} value={lms} onChange={setLms} />
      {err && <div className="err">{err}</div>}
      <button className="primary big" disabled={lms.length < minLmsFor(user.deptId, gs.deptMinLms?.[user.deptId])} onClick={save}>เข้าเมือง 🏙️</button>
    </div>
  );
}
