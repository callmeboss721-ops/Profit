import { useMemo } from 'react';
import { useStore } from '../lib/store';
import { periodTotals, scopeBalance } from '../lib/calc';
import { splitAppointments, timeText, ymd } from '../lib/appointments';
import { TH_MONTHS_SHORT, fmtTHB } from '../lib/format';

const ART = {
  transactions: '/assets/ui/v22/icons/empty-transactions.webp',
  appointments: '/assets/ui/v22/icons/act-calendar-bills.webp',
  reportsTab: '/assets/ui/v22/icons/stat-cashflow-bars.webp',
  account: '/assets/ui/v22/icons/act-settings.webp',
  life: '/assets/ui/png/menu26/menu-life.png',
  summary: '/assets/ui/v22/icons/empty-wallets.webp',
  goalsFull: '/assets/ui/v22/icons/badge-goal-diamond.webp',
  wallets: '/assets/ui/v22/icons/empty-wallets.webp',
  categories: '/assets/ui/v28/cat/boxes.webp',
  recurring: '/assets/ui/v28/cat/refund.webp',
  reports: '/assets/ui/v28/cat/tax.webp',
  security: '/assets/ui/png/menu26/menu-security.png',
  trash: '/assets/ui/empty-states/empty-no-transactions.webp',
  bot: '/assets/ui/empty-states/empty-ai-cfo-welcome.webp',
  batch: '/assets/ui/v22/icons/act-scan-slip.webp',
};

const shortDay = (d) => {
  if (!d) return '';
  if (d === ymd()) return 'วันนี้';
  const [, m, day] = d.slice(0, 10).split('-').map(Number);
  return `${day} ${TH_MONTHS_SHORT[m - 1]}`;
};

/** The vault door on its own: frame, turning gear and bars. `children` sits in the core. */
export function VaultDoor({ size = 240, open = false, children }) {
  return (
    <span className={`v29-door ${open ? 'is-open' : ''}`} style={{ width: size, height: size }} aria-hidden="true">
      <i className="v29-door-frame" />
      <i className="v29-door-gear" />
      <i className="v29-door-bars" />
      <span className="v29-door-core">{children}</span>
    </span>
  );
}

/** One line that matters for each page, read from the person's own data. */
function useHeroLine(page) {
  const s = useStore();
  return useMemo(() => {
    const now = new Date();
    const money = (n) => (s.settings?.hideBalance ? '฿ •••••' : fmtTHB(n));
    const month = () => periodTotals(s.activeTx, 'month', now, s.fxMap);
    switch (page) {
      case 'transactions':
        return ['ใช้ไปเดือนนี้', money(month().expense)];
      case 'reportsTab':
      case 'reports': {
        const t = month();
        return ['เหลือสุทธิเดือนนี้', money(t.income - t.expense)];
      }
      case 'appointments': {
        const g = splitAppointments(s.activeLifeTasks);
        const next = [...g.overdue, ...g.today, ...g.tomorrow, ...g.later][0];
        if (!next) return ['นัดถัดไป', 'ยังไม่มีนัด'];
        return [`${g.overdue.includes(next) ? 'เลยกำหนด' : 'นัดถัดไป'} ${shortDay(next.dueDate)} ${timeText(next) || ''}`.trim(), next.title];
      }
      case 'life': {
        const left = s.activeLifeTasks.filter((t) => t.status !== 'done').length;
        return ['งานที่ยังไม่เสร็จ', `${left} งาน`];
      }
      case 'summary':
      case 'wallets':
        return ['เงินทุกกระเป๋ารวมกัน', money(scopeBalance(s.activeWallets, s.activeTx, null, s.fxMap))];
      case 'goalsFull': {
        const list = s.activeLifeGoals.filter((g) => !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim()));
        const saved = list.reduce((a, g) => a + (Number(g.currentValue) || 0), 0);
        const goal = list.reduce((a, g) => a + (Number(g.targetValue) || 0), 0);
        return list.length ? ['ขาดอีกถึงเป้าทั้งหมด', money(Math.max(0, goal - saved))] : ['เป้าหมายออม', 'ยังไม่ได้ตั้ง'];
      }
      case 'categories':
        return ['หมวดหมู่ที่ใช้ได้', `${s.categories.filter((c) => !c.deletedAt).length} หมวด`];
      case 'recurring': {
        const on = s.activeRecurring.filter((r) => r.active);
        const next = on.map((r) => r.nextRunDate).filter(Boolean).sort()[0];
        return [next ? `ตัดรอบถัดไป ${shortDay(next)}` : 'ระบบบันทึกให้เอง', `${on.length} รายการ`];
      }
      case 'account':
        return ['บันทึกไว้ทั้งหมด', `${s.activeTx.length.toLocaleString('en-US')} รายการ`];
      case 'security':
        return ['ล็อกแอปด้วย PIN', s.hasPin ? 'เปิดอยู่' : 'ยังไม่ได้ตั้ง'];
      case 'trash':
        return ['กู้คืนของที่ลบได้', `${s.transactions.filter((t) => t.deletedAt).length} รายการในถัง`];
      case 'bot':
        return ['บอท Telegram', s.botConfigured ? 'เชื่อมต่อแล้ว' : 'ยังไม่เชื่อมต่อ'];
      case 'batch':
        return ['เลือกจากอัลบั้มทีเดียว', 'รวมสลิปให้ทั้งหมด'];
      default:
        return null;
    }
  }, [page, s]);
}

/** The band itself: a label, the line that matters, and a picture in the door. */
export function HeroBand({ label, value, art }) {
  return (
    <section className="v29-hero">
      <div className="v29-hero-text">
        <span>{label}</span>
        <strong className="num">{value}</strong>
      </div>
      <VaultDoor size={236}>
        <img src={art} alt="" draggable={false} />
      </VaultDoor>
    </section>
  );
}

/** Top of every full page: the same gold door as the main tabs, with the page's own picture in its core. */
export default function PageHero({ page }) {
  const line = useHeroLine(page);
  return line ? <HeroBand label={line[0]} value={line[1]} art={ART[page]} /> : null;
}
