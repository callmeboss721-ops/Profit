import { useMemo, useRef, useState } from 'react';
import {
  User,
  Coins,
  Palette,
  Eye,
  Volume2,
  Download,
  Upload,
  Check,
  ShieldCheck,
  Lock,
  CalendarRange,
  Bell,
  Info,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { BASE_CURRENCIES, fmtBase, normalizeBase } from '../../lib/money';
import { useUi } from '../../components/ui';
import OrbIcon from '../../components/orbit/OrbIcon';

const THEMES = [
  { id: 'slate', label: 'Obsidian Dark', hint: 'ธีมมืด ถนอมสายตา' },
  { id: 'daylight', label: 'Daylight', hint: 'ธีมสว่าง อ่านง่าย' },
];

function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`ok-switch ${on ? 'on' : ''}`}
      onClick={() => onChange(!on)}
    />
  );
}

export default function SettingsPage() {
  const {
    settings,
    updateSettings,
    serverUser,
    hasPin,
    lockNow,
    exportBackup,
    importBackup,
    fxMap,
  } = useStore();
  const { toast, confirm } = useUi();

  const base = normalizeBase(settings.baseCurrency);
  const yearFmt = settings.yearFormat;
  const soundPrefs = settings.soundPrefs || {};

  const [displayName, setDisplayName] = useState(settings.profile?.displayName || '');
  const [roleTitle, setRoleTitle] = useState(settings.profile?.roleTitle || '');
  const [targetInput, setTargetInput] = useState(
    Number(settings.monthlySpendTarget) > 0 ? String(settings.monthlySpendTarget) : '',
  );
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const patch = async (p, message) => {
    try {
      await updateSettings(p);
      if (message) toast(message);
    } catch (err) {
      toast(err?.message || 'บันทึกการตั้งค่าไม่สำเร็จ');
    }
  };

  const saveProfile = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await updateSettings({
        profile: {
          ...(settings.profile || {}),
          displayName: displayName.trim().slice(0, 60),
          roleTitle: roleTitle.trim().slice(0, 80),
        },
      });
      toast('บันทึกข้อมูลส่วนตัวแล้ว');
    } catch (err) {
      toast(err?.message || 'บันทึกข้อมูลส่วนตัวไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const saveTarget = async () => {
    const v = Math.max(0, Math.round(parseFloat(String(targetInput).replace(/,/g, '')) || 0));
    await patch({ monthlySpendTarget: v }, v > 0 ? 'บันทึกเป้าหมายการใช้จ่ายแล้ว' : 'ปิดเป้าหมายการใช้จ่ายแล้ว');
  };

  const handleExport = async () => {
    try {
      const blob = await exportBackup();
      if (!blob) throw new Error('ไม่สามารถสร้างไฟล์สำรองได้');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ce-money-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast('ดาวน์โหลดไฟล์สำรองแล้ว');
    } catch (err) {
      toast(err?.message || 'สำรองข้อมูลไม่สำเร็จ');
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ok = await confirm({
      title: 'นำเข้าข้อมูลสำรอง?',
      message: 'ข้อมูลในไฟล์จะถูกผสานเข้ากับบัญชีปัจจุบัน โดยไม่ลบข้อมูลเดิม',
      okText: 'นำเข้าข้อมูล',
    });
    if (!ok) return;
    try {
      const merged = await importBackup(file);
      toast(`นำเข้าข้อมูลสำเร็จ ${merged || 0} รายการ`);
    } catch (err) {
      toast(err?.message || 'นำเข้าข้อมูลไม่สำเร็จ');
    }
  };

  const sampleAmount = fmtBase(12480, { base, fxMap });

  const accountLabel = useMemo(() => {
    if (settings.profile?.displayName) return settings.profile.displayName;
    const name = [serverUser?.firstName, serverUser?.lastName].filter(Boolean).join(' ').trim();
    return name || 'บัญชีส่วนตัว';
  }, [serverUser, settings.profile]);

  return (
    <>
      <section className="ok-hero">
        <div className="ok-hero__top">
          <OrbIcon icon={User} tone="slate" size={64} />
          <div className="ok-hero__main">
            <span className="ok-hero__label">บัญชีที่กำลังใช้งาน</span>
            <span className="ok-hero__value" style={{ fontSize: 24 }}>{accountLabel}</span>
            <span className="ok-hero__alt">
              {serverUser?.authMode === 'local' || !serverUser ? 'โหมดใช้งานบนอุปกรณ์นี้' : 'ซิงก์ผ่าน Telegram'}
            </span>
            <span className="ok-pill ok-pill--gold">
              <Coins size={13} aria-hidden="true" /> แสดงผลเป็น {base}
            </span>
          </div>
        </div>
        <div className="ok-banner" style={{ marginTop: 14 }}>
          <Info size={16} aria-hidden="true" />
          ตัวอย่างการแสดงผล: {sampleAmount} — ตัวเลขจริงจะใช้สกุลเงินนี้ในทุกหน้า
        </div>
      </section>

      <div className="ok-grid--halves">
        <div className="stack" style={{ gap: 14 }}>
          <section className="ok-card">
            <div className="ok-card__head">
              <OrbIcon icon={Coins} tone="gold" size={34} />
              <h2>สกุลเงินเริ่มต้น</h2>
            </div>
            <div className="ok-options">
              {BASE_CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  className={`ok-option ${base === c.code ? 'on' : ''}`}
                  aria-pressed={base === c.code}
                  onClick={() => patch({ baseCurrency: c.code }, `เปลี่ยนสกุลเงินเริ่มต้นเป็น ${c.code} แล้ว`)}
                >
                  <b>{c.symbol}</b>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{c.label}</span>
                  <small>{c.hint}</small>
                </button>
              ))}
            </div>
            <span className="ok-hint">แดชบอร์ดสรุป เป้าหมาย คลังสินทรัพย์ และรายงาน จะแปลงยอดเป็นสกุลเงินนี้</span>
          </section>

          <section className="ok-card">
            <div className="ok-card__head">
              <OrbIcon icon={Palette} tone="violet" size={34} />
              <h2>ธีมของแอป</h2>
            </div>
            <div className="ok-options">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`ok-option ${settings.theme === t.id ? 'on' : ''}`}
                  aria-pressed={settings.theme === t.id}
                  onClick={() => patch({ theme: t.id }, `เปลี่ยนธีมเป็น ${t.label} แล้ว`)}
                >
                  <b>{t.label}</b>
                  <small>{t.hint}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="ok-card">
            <div className="ok-card__head">
              <OrbIcon icon={Eye} tone="cyan" size={34} />
              <h2>การแสดงผลและงบใช้จ่าย</h2>
            </div>
            <div className="ok-rows">
              <div className="ok-row">
                <div className="ok-row__txt">
                  <b>ซ่อนยอดเงิน</b>
                  <small>ปิดตัวเลขทั้งหมดเพื่อความเป็นส่วนตัว</small>
                </div>
                <Toggle
                  on={Boolean(settings.hideBalance)}
                  onChange={(v) => patch({ hideBalance: v })}
                  label="ซ่อนยอดเงิน"
                />
              </div>
              <div className="ok-row">
                <div className="ok-row__txt">
                  <b>รูปแบบปี</b>
                  <small>เลือกปีพุทธศักราชหรือคริสต์ศักราช</small>
                </div>
                <div className="ok-seg" style={{ width: 120, flexShrink: 0 }}>
                  <button type="button" className={yearFmt === 'BE' ? 'on' : ''} onClick={() => patch({ yearFormat: 'BE' })}>
                    พ.ศ.
                  </button>
                  <button type="button" className={yearFmt === 'CE' ? 'on' : ''} onClick={() => patch({ yearFormat: 'CE' })}>
                    ค.ศ.
                  </button>
                </div>
              </div>
              <div className="ok-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 8 }}>
                <div className="ok-row__txt">
                  <b>เป้าหมายการใช้จ่ายรายเดือน (บาท)</b>
                  <small>ใช้แสดงแถบความคืบหน้าในหน้าแดชบอร์ดสรุป</small>
                </div>
                <div className="row" style={{ gap: 8, width: '100%' }}>
                  <input
                    className="ok-input ok-num grow"
                    inputMode="decimal"
                    placeholder="เช่น 15000"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value.replace(/[^\d.,]/g, ''))}
                    aria-label="เป้าหมายการใช้จ่ายรายเดือน"
                  />
                  <button type="button" className="ok-btn ok-btn--ghost ok-btn--sm" onClick={saveTarget}>
                    บันทึก
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="stack" style={{ gap: 14 }}>
          <section className="ok-card">
            <div className="ok-card__head">
              <OrbIcon icon={User} tone="gold" size={34} />
              <h2>ข้อมูลส่วนตัวในระบบ</h2>
            </div>
            <div className="ok-form-grid">
              <div className="ok-field">
                <label htmlFor="set-name">ชื่อที่แสดง</label>
                <input
                  id="set-name"
                  className="ok-input"
                  value={displayName}
                  maxLength={60}
                  placeholder={accountLabel}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="ok-field">
                <label htmlFor="set-role">ตำแหน่ง / คำโปรย</label>
                <input
                  id="set-role"
                  className="ok-input"
                  value={roleTitle}
                  maxLength={80}
                  placeholder="เช่น เจ้าของธุรกิจ"
                  onChange={(e) => setRoleTitle(e.target.value)}
                />
              </div>
            </div>
            <button type="button" className="ok-btn ok-btn--gold ok-btn--block" onClick={saveProfile} disabled={busy}>
              <Check size={16} aria-hidden="true" /> {busy ? 'กำลังบันทึก…' : 'บันทึกข้อมูลส่วนตัว'}
            </button>
            <div className="ok-rows">
              <div className="ok-row">
                <OrbIcon icon={ShieldCheck} tone="emerald" size={30} glow={false} />
                <div className="ok-row__txt">
                  <b>รหัสผู้ใช้ในระบบ</b>
                  <small className="truncate">{serverUser?.id || 'local_owner'}</small>
                </div>
              </div>
              <div className="ok-row">
                <OrbIcon icon={Lock} tone="slate" size={30} glow={false} />
                <div className="ok-row__txt">
                  <b>รหัส PIN ล็อกแอป</b>
                  <small>{hasPin ? 'ตั้งรหัส PIN ไว้แล้ว' : 'ยังไม่ได้ตั้งรหัส PIN'}</small>
                </div>
                {hasPin && (
                  <button type="button" className="ok-btn ok-btn--ghost ok-btn--sm" onClick={lockNow}>
                    ล็อกตอนนี้
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="ok-card">
            <div className="ok-card__head">
              <OrbIcon icon={Volume2} tone="emerald" size={34} />
              <h2>เสียงและการสั่น</h2>
            </div>
            <div className="ok-rows">
              <div className="ok-row">
                <div className="ok-row__txt">
                  <b>เสียงตอบสนอง</b>
                  <small>เสียงแตะและเสียงยืนยันการบันทึก</small>
                </div>
                <Toggle
                  on={soundPrefs.enabled !== false}
                  onChange={(v) => patch({ soundPrefs: { ...soundPrefs, enabled: v } })}
                  label="เสียงตอบสนอง"
                />
              </div>
              <div className="ok-row">
                <div className="ok-row__txt">
                  <b>การสั่นสะเทือน</b>
                  <small>สั่นเบา ๆ เมื่อกดปุ่มสำคัญ</small>
                </div>
                <Toggle
                  on={soundPrefs.haptics !== false}
                  onChange={(v) => patch({ soundPrefs: { ...soundPrefs, haptics: v } })}
                  label="การสั่นสะเทือน"
                />
              </div>
            </div>
          </section>

          <section className="ok-card">
            <div className="ok-card__head">
              <OrbIcon icon={CalendarRange} tone="cobalt" size={34} />
              <h2>ข้อมูลและสำรองข้อมูล</h2>
            </div>
            <div className="ok-banner">
              <Bell size={16} aria-hidden="true" />
              สำรองข้อมูลเป็นไฟล์ JSON เพื่อเก็บไว้หรือย้ายอุปกรณ์ และนำกลับมาใช้ได้ทุกเมื่อ
            </div>
            <div className="ok-btn-row">
              <button type="button" className="ok-btn" onClick={handleExport}>
                <Download size={16} aria-hidden="true" /> สำรองข้อมูล
              </button>
              <button type="button" className="ok-btn" onClick={() => fileRef.current?.click()}>
                <Upload size={16} aria-hidden="true" /> นำเข้าข้อมูล
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              style={{ display: 'none' }}
              aria-hidden="true"
              tabIndex={-1}
            />
          </section>
        </div>
      </div>
    </>
  );
}
