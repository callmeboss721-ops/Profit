import { useState } from 'react';
import { useCloud } from '../lib/cloudAccount';
import { Sheet, useUi } from './ui';

export default function CloudAccountSheet({ onClose }) {
  const { user, status, error, lastSyncAt, recovery, linkError, syncNow, signIn, signUp, sendReset, setPassword, signOut, deleteAccount } = useCloud();
  const { toast } = useUi();
  const [mode, setMode] = useState('in'); // in | up
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState(linkError || '');
  const [closing, setClosing] = useState(false);
  const [eraseDevice, setEraseDevice] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      await fn();
    } catch (err) {
      setProblem(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (recovery) {
        await setPassword(pass);
        setPass('');
        toast('ตั้งรหัสผ่านใหม่แล้ว');
      } else if (mode === 'up') {
        const mustConfirm = await signUp(email.trim(), pass);
        setPass('');
        if (mustConfirm) {
          setMode('in');
          setNotice('ส่งลิงก์ยืนยันไปที่อีเมลแล้ว กดลิงก์แล้วกลับมาล็อกอินที่นี่');
        }
      } else {
        await signIn(email.trim(), pass);
        setPass('');
      }
    });
  };

  const forgot = () => {
    if (!email.trim()) {
      setProblem('ใส่อีเมลก่อน แล้วกดลืมรหัสผ่านอีกครั้ง');
      return;
    }
    run(async () => {
      await sendReset(email.trim());
      setNotice('ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว');
    });
  };

  const statusText =
    status === 'syncing' ? 'กำลังซิงก์…'
    : status === 'error' ? error
    : lastSyncAt ? `ซิงก์แล้ว ${lastSyncAt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.`
    : 'รอซิงก์';

  const messages = (
    <>
      {notice && <p className="c-sub" role="status" style={{ margin: 0 }}>{notice}</p>}
      {problem && <p className="c-sub" role="alert" style={{ margin: 0, color: '#ff8a95' }}>{problem}</p>}
    </>
  );

  const removeAccount = (e) => {
    e.preventDefault();
    run(() => deleteAccount(pass, { eraseDevice }));
  };

  return (
    <Sheet title={closing ? 'ลบบัญชี' : 'บัญชีคลาวด์'} onClose={onClose}>
      {user && !recovery && closing ? (
        <form className="stack" style={{ gap: 14 }} onSubmit={removeAccount}>
          <p className="c-sub" style={{ margin: 0 }}>
            บัญชี <b style={{ overflowWrap: 'anywhere' }}>{user.email}</b> รายการทั้งหมดและรูปสลิปบนคลาวด์จะถูกลบถาวร กู้คืนไม่ได้ ถ้าอยากเก็บไว้ ให้สำรองข้อมูลก่อน
          </p>
          <label className="row" style={{ gap: 10, alignItems: 'center' }}>
            <input id="cloud-erase-device" type="checkbox" checked={eraseDevice} onChange={(e) => setEraseDevice(e.target.checked)} style={{ width: 22, height: 22, minHeight: 0, flexShrink: 0 }} />
            <span>ลบข้อมูลในเครื่องนี้ด้วย</span>
          </label>
          <input id="cloud-delete-password" className="c-input" type="password" autoComplete="current-password" required placeholder="ใส่รหัสผ่านเพื่อยืนยัน" aria-label="รหัสผ่านเพื่อยืนยันการลบ" value={pass} onChange={(e) => setPass(e.target.value)} />
          {messages}
          <button id="btn-delete-account" type="submit" className="btn-danger" disabled={busy}>{busy ? 'กำลังลบ…' : 'ลบบัญชีถาวร'}</button>
          <button type="button" className="c-btn c-btn-soft" disabled={busy} onClick={() => { setClosing(false); setPass(''); setProblem(''); }}>ยกเลิก</button>
        </form>
      ) : user && !recovery ? (
        <div className="stack" style={{ gap: 14 }}>
          <div className="c-soft">
            <div className="c-label">ล็อกอินอยู่</div>
            <div style={{ fontWeight: 600, overflowWrap: 'anywhere', marginTop: 4 }}>{user.email}</div>
            <div id="cloud-status" data-status={status} className="c-sub" style={{ marginTop: 6 }}>{statusText}</div>
          </div>
          <p className="c-sub" style={{ margin: 0 }}>รายการและรูปสลิปขึ้นคลาวด์ให้อัตโนมัติ ล็อกอินบัญชีนี้ในเครื่องอื่นก็เห็นข้อมูลเดียวกัน</p>
          {messages}
          <button type="button" className="c-btn c-btn-primary" disabled={status === 'syncing'} onClick={syncNow}>ซิงก์ตอนนี้</button>
          <button type="button" className="c-btn c-btn-soft" disabled={busy} onClick={() => run(signOut)}>ออกจากระบบ (ข้อมูลในเครื่องยังอยู่)</button>
          <button id="btn-open-delete-account" type="button" className="c-link" disabled={busy} onClick={() => { setClosing(true); setProblem(''); }} style={{ alignSelf: 'center', minHeight: 44, color: '#ff8a95' }}>ลบบัญชีและข้อมูล</button>
        </div>
      ) : (
        <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
          <p className="c-sub" style={{ margin: 0 }}>
            {recovery ? 'ตั้งรหัสผ่านใหม่สำหรับบัญชีของคุณ' : 'ตอนนี้ข้อมูลอยู่ในเครื่องนี้เท่านั้น ล็อกอินเพื่อเก็บขึ้นคลาวด์และใช้ได้หลายเครื่อง'}
          </p>
          {!recovery && (
            <input id="cloud-email" className="c-input" type="email" autoComplete="email" required placeholder="อีเมล" aria-label="อีเมล" value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
          <input
            id="cloud-password"
            className="c-input"
            type="password"
            autoComplete={recovery || mode === 'up' ? 'new-password' : 'current-password'}
            required
            minLength={recovery || mode === 'up' ? 8 : undefined}
            placeholder={recovery || mode === 'up' ? 'รหัสผ่านอย่างน้อย 8 ตัว' : 'รหัสผ่าน'}
            aria-label="รหัสผ่าน"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
          {messages}
          <button type="submit" className="c-btn c-btn-primary" disabled={busy}>
            {busy ? 'กำลังดำเนินการ…' : recovery ? 'บันทึกรหัสผ่านใหม่' : mode === 'up' ? 'สมัครบัญชี' : 'ล็อกอิน'}
          </button>
          {!recovery && (
            <>
              <button type="button" className="c-btn c-btn-soft" disabled={busy} onClick={() => { setMode(mode === 'up' ? 'in' : 'up'); setProblem(''); }}>
                {mode === 'up' ? 'มีบัญชีแล้ว ล็อกอิน' : 'ยังไม่มีบัญชี สมัครใหม่'}
              </button>
              {mode === 'in' && <button type="button" className="c-link" disabled={busy} onClick={forgot} style={{ justifySelf: 'center', alignSelf: 'center' }}>ลืมรหัสผ่าน</button>}
            </>
          )}
        </form>
      )}
    </Sheet>
  );
}
