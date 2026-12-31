import { useMemo } from 'react';
import { useStore } from '../lib/store';
import { periodTotals, scopeBalance } from '../lib/calc';
import { splitAppointments, timeText, ymd } from '../lib/appointments';
import { TH_MONTHS_SHORT, fmtTHB } from '../lib/format';
import PageFx from './PageFx';
import { SCENES } from './PageScenes';

// Pages shown as one of the marble pieces, which carry their own plinth.
const PIECES = { wallets: 'bank', summary: 'bank', goalsFull: 'compass', security: 'safe', account: 'desk' };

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

/** What each scene draws, read from the person's own data. */
function useSceneData(page) {
  const s = useStore();
  return useMemo(() => {
    const now = new Date();
    const catOf = (id) => s.categories.find((c) => c.id === id);
    switch (page) {
      case 'transactions': {
        const last = [...s.activeTx].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4);
        return {
          last: last.map((t) => ({
            id: t.id,
            name: t.note || catOf(t.categoryId)?.name || (t.type === 'transfer' ? 'โอนเงิน' : 'รายการ'),
            amount: s.settings?.hideBalance ? '•••' : `${t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}${Math.round(Number(t.amount) || 0).toLocaleString('en-US')}`,
          })),
        };
      }
      case 'appointments': {
        const g = splitAppointments(s.activeLifeTasks);
        const next = [...g.overdue, ...g.today, ...g.tomorrow, ...g.later][0];
        const [, m, day] = (next?.dueDate || ymd()).slice(0, 10).split('-').map(Number);
        const min = now.getMinutes();
        return { day, month: TH_MONTHS_SHORT[m - 1], minute: min * 6, hour: (now.getHours() % 12) * 30 + min / 2 };
      }
      case 'reportsTab': {
        const list = Array.from({ length: 6 }, (_, i) => {
          const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
          const t = periodTotals(s.activeTx, 'month', d, s.fxMap);
          return { key: i, label: TH_MONTHS_SHORT[d.getMonth()], income: t.income, expense: t.expense };
        });
        const top = Math.max(1, ...list.flatMap((m) => [m.income, m.expense]));
        // Square root keeps small months visible beside a big one.
        const h = (v) => (v > 0 ? 0.08 + 0.92 * Math.sqrt(v / top) : 0.04);
        return { months: list.map((m) => ({ ...m, income: h(m.income), expense: h(m.expense) })) };
      }
      case 'recurring': {
        const cats = s.activeRecurring.filter((r) => r.active).slice(0, 5).map((r) => catOf(r.categoryId)).filter(Boolean);
        return { cats: cats.length ? cats : s.categories.filter((c) => !c.deletedAt).slice(0, 3) };
      }
      case 'goalsFull': return { pct: goalProgress(s.activeLifeGoals) };
      case 'life': {
        const h = now.getHours() + now.getMinutes() / 60;
        const night = h < 6 || h >= 18;
        const f = night ? ((h + 6) % 24) / 12 : (h - 6) / 12; // 0 at rise, 1 at set
        return { night, sunX: Math.round(-72 + 144 * f), sunY: Math.round(-58 * Math.sin(Math.PI * f)) };
      }
      case 'categories': return { cats: s.categories.filter((c) => !c.deletedAt).slice(0, 8) };
      default: return {};
    }
  }, [page, s]);
}

/** Share of all money goals already saved, 0 to 1, or null when there are none. */
export function goalProgress(goals) {
  const list = (goals || []).filter((g) => !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim()));
  const goal = list.reduce((a, g) => a + (Number(g.targetValue) || 0), 0);
  if (!goal) return null;
  return Math.max(0, Math.min(1, list.reduce((a, g) => a + (Number(g.currentValue) || 0), 0) / goal));
}

/** The band for the opened vault: the door stays here, because this page is the vault. */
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

/** Top of every full page: its own colour, its own scene, and the one line that matters. */
export default function PageHero({ page }) {
  const line = useHeroLine(page);
  const data = useSceneData(page);
  const Scene = SCENES[page];
  if (page === 'vault') return <PageFx page="vault" />;
  if (!line || !Scene) return null;
  return (
    <>
    <PageFx page={page === 'wallets' ? 'walletsPage' : page} />
    <section className={`pg-hero ${PIECES[page] ? 'is-piece' : ''}`} data-page={page}>
      {PIECES[page] ? (
        <img className="pg-piece" src={`/assets/ui/v39/${PIECES[page]}.webp`} alt="" draggable={false} />
      ) : (
        <>
          {page !== 'life' && <img className="pg-isle" src="/assets/ui/v39/island.webp" alt="" draggable={false} />}
          <div className="pg-scene" aria-hidden="true"><Scene d={data} /></div>
        </>
      )}
      {/* The page's one line, set into the front of its island. */}
      <div className="emp-plaque">
        <span className="emp-plaque-label">{line[0]}</span>
        <span className="emp-figure" style={{ '--n': Math.max(7, String(line[1]).length) }}>
          <b className="num">{line[1]}</b>
        </span>
      </div>
    </section>
    </>
  );
}
