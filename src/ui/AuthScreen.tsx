import { useState } from 'react';
import { DEPARTMENTS, DeptId } from '../game/catalog';
import { sha256, uid, useGame, useStore } from './hooks';

export function AuthScreen({ onLogin }: { onLogin: (id: string) => void }) {
  const s = useGame(); const store = useStore();
  const noManager = !s.users.some(u => u.role === 'manager');
  const [mode, setMode] = useState<'login' | 'signup'>(noManager ? 'signup' : 'login');
  const [f, setF] = useState({ username: '', password: '', firstName: '', lastName: '', gameName: '', deptId: 'solution' as DeptId, role: 'player' as 'player' | 'observer' });
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (e: any) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    const hash = await sha256(f.password);
    if (mode === 'login') {
      const u = s.users.find(u => u.username.toLowerCase() === f.username.trim().toLowerCase());
      if (!u || u.passHash !== hash) return setErr('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
      return onLogin(u.id);
    }
    if (f.username.trim().length < 3) return setErr('ชื่อผู้ใช้อย่างน้อย 3 ตัวอักษร');
    if (f.password.length < 4) return setErr('รหัสผ่านอย่างน้อย 4 ตัวอักษร');
    if (!f.firstName.trim() || !f.lastName.trim() || !f.gameName.trim()) return setErr('กรอกชื่อ นามสกุล และชื่อในเกมให้ครบ');
    const id = uid();
    const error = store.dispatch({ type: 'register', user: { id, username: f.username.trim(), passHash: hash, firstName: f.firstName.trim(), lastName: f.lastName.trim(), gameName: f.gameName.trim(), deptId: f.deptId, role: noManager ? 'manager' : f.role, avatar: { body: 'n', hair: 0, skin: '#e8b996' } } });
    if (error) return setErr(error);
    onLogin(id);
  }

  return (
    <div className="screen auth">
      <div className="brand">
        <div className="logo">🏙️</div>
        <h1>HAVI Solution<br /><span>DDP City</span></h1>
        <p>ทำ LM ทุกวัน สร้างเมืองของทีม พิชิตเป้า 80 ล้าน</p>
      </div>
      <form className="card" onSubmit={submit}>
        <div className="tabs">
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>เข้าสู่ระบบ</button>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>สมัครสมาชิก</button>
        </div>
        <label>ชื่อผู้ใช้ (Username)<input value={f.username} onChange={set('username')} autoCapitalize="none" /></label>
        <label>รหัสผ่าน<input type="password" value={f.password} onChange={set('password')} /></label>
        {mode === 'signup' && <>
          <div className="row2">
            <label>ชื่อ<input value={f.firstName} onChange={set('firstName')} /></label>
            <label>นามสกุล<input value={f.lastName} onChange={set('lastName')} /></label>
          </div>
          <label>ชื่อในเกม<input value={f.gameName} onChange={set('gameName')} maxLength={16} /></label>
          {noManager ? <div className="err" style={{ background: 'rgba(34,211,238,.12)', color: '#a5f3fc' }}>👑 ระบบเพิ่งเริ่มต้น: บัญชีแรกที่สมัครจะเป็น Manager ทันที (ไม่ต้องรออนุมัติ)</div> : <>
          <label>สมัครเป็น
            <select value={f.role} onChange={set('role')}><option value="player">พนักงาน (ทำ LM ในแผนก)</option><option value="observer">ผู้สังเกตการณ์ (ผู้บริหาร / ทีม DDP)</option></select>
          </label>
          {f.role === 'player' && <label>แผนก
            <select value={f.deptId} onChange={set('deptId')}>{DEPARTMENTS.map(d => <option key={d.id} value={d.id}>{d.nameTh}</option>)}</select>
          </label>}</>}
        </>}
        {err && <div className="err">{err}</div>}
        <button className="primary big">{mode === 'login' ? 'เข้าเมือง 🚀' : noManager ? 'สร้างบัญชี Manager 👑' : 'สมัครและรอ Manager อนุมัติ'}</button>
        {s.users.some(u => u.demo) && <p className="hint">ข้อมูลตัวอย่าง: Manager ใช้ <b>dew / 1234</b> · ผู้เล่นตัวอย่าง เช่น <b>nok / 1234</b></p>}
      </form>
    </div>
  );
}
