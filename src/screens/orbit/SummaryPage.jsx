import { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
  TrendingUp,
  TrendingDown,
  Eye,
  EyeOff,
  Target,
  Gem,
  Landmark,
  ChevronRight,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { scopeBalance, periodTotals, txTHB, walletBalanceTHB } from '../../lib/calc';
import { monthLabel, round2, TH_MONTHS_SHORT } from '../../lib/format';
import { fmtBase, normalizeBase } from '../../lib/money';
import { appHref } from '../../lib/appRoutes';
import { navigate } from '../../lib/router';
import { TxRow } from '../Transactions';
import OrbIcon from '../../components/orbit/OrbIcon';
import { RingGauge, TrendBars } from '../../components/orbit/Charts';

const TONE_BY_COLOR = (color) => color || '#7A8497';

export default function SummaryPage({ openQuickAdd, openTx }) {
  const {
    activeWallets,
    activeTx,
    categories,
    settings,
    fxMap,
    activeLifeGoals,
    updateSettings,
  } = useStore();

  const base = normalizeBase(settings.baseCurrency);
  const hide = Boolean(settings.hideBalance);
  const yearFmt = settings.yearFormat;
  const fmt = (thb) => fmtBase(thb, { base, fxMap, hide });

  const totalBalance = useMemo(
    () => scopeBalance(activeWallets, activeTx, null, fxMap),
    [activeWallets, activeTx, fxMap],
  );

  const { cur, prev, trend } = useMemo(() => {
    const now = new Date();
    const current = periodTotals(activeTx, 'month', now, fxMap);
    const prevAnchor = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previous = periodTotals(activeTx, 'month', prevAnchor, fxMap);
    const rows = [];
    for (let i = 5; i >= 0; i--) {
      const anchor = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const t = periodTotals(activeTx, 'month', anchor, fxMap);
      rows.push({
        key: `${anchor.getFullYear()}-${anchor.getMonth()}`,
        label: TH_MONTHS_SHORT[anchor.getMonth()],
        fullLabel: monthLabel(anchor.getFullYear(), anchor.getMonth(), yearFmt),
        income: t.income,
        expense: t.expense,
        incomeLabel: fmtBase(t.income, { base, fxMap }),
        expenseLabel: fmtBase(t.expense, { base, fxMap }),
      });
    }
    return { cur: current, prev: previous, trend: rows };
  }, [activeTx, fxMap, yearFmt, base]);

  const netDeltaPct = useMemo(() => {
    if (!prev.net) return null;
    return Math.round(((cur.net - prev.net) / Math.abs(prev.net)) * 100);
  }, [cur.net, prev.net]);

  const topCats = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const map = new Map();
    for (const t of activeTx) {
      if (t.type !== 'expense') continue;
      if (new Date(t.date).getTime() < start) continue;
      map.set(t.categoryId, (map.get(t.categoryId) || 0) + txTHB(t, fxMap));
    }
    return [...map.entries()]
      .map(([id, value]) => {
        const c = categories.find((x) => x.id === id);
        return { id, name: c?.name || 'ไม่ระบุหมวด', color: TONE_BY_COLOR(c?.color), value: round2(value) };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [activeTx, categories, fxMap]);

  const financeGoals = useMemo(
    () =>
      activeLifeGoals
        .filter((g) => g.area === 'finance' || !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim()))
        .slice(0, 3),
    [activeLifeGoals],
  );

  const accounts = useMemo(
    () =>
      activeWallets
        .map((w) => ({ w, thb: walletBalanceTHB(w, activeTx, fxMap) }))
        .sort((a, b) => b.thb - a.thb),
    [activeWallets, activeTx, fxMap],
  );

  const portfolio = useMemo(() => {
    const list = Array.isArray(settings.assetsPortfolio) ? settings.assetsPortfolio : [];
    let value = 0;
    for (const a of list) {
      const qty = Number(a.quantity) || 0;
      const price = Number(a.currentPrice) || 0;
      const curCode = String(a.currency || 'THB').toUpperCase();
      const rate = curCode === 'THB' ? 1 : Number(fxMap[curCode]) || (curCode === 'USD' || curCode === 'USDT' ? 34.5 : 0);
      value += qty * price * rate;
    }
    return { count: list.length, value: round2(value) };
  }, [settings.assetsPortfolio, fxMap]);

  const recentTx = useMemo(
    () => [...activeTx].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5),
    [activeTx],
  );

  const spentPct = cur.income > 0 ? Math.min(100, Math.round((cur.expense / cur.income) * 100)) : null;
  const ringSegments =
    cur.income > 0
      ? [
          { value: Math.min(cur.expense, cur.income), color: 'var(--ok-coral)' },
          { value: Math.max(0, cur.income - cur.expense), color: 'var(--ok-emerald)' },
        ]
      : [{ value: cur.expense > 0 ? 1 : 0, color: 'var(--ok-coral)' }];

  const altCurrency = base === 'THB' ? 'USDT' : 'THB';
  const altText = `≈ ${fmtBase(totalBalance, { base: altCurrency, fxMap })}`;

  const monthlyTarget = Number(settings.monthlySpendTarget) || 0;
  const targetPct = monthlyTarget > 0 ? Math.min(100, Math.round((cur.expense / monthlyTarget) * 100)) : 0;

  const go = (slug) => navigate(appHref(slug));

  return (
    <>
      <section className="ok-hero" aria-label="ภาพรวมยอดเงิน">
        <div className="ok-hero__top">
          <div className="ok-hero__ring">
            <RingGauge segments={ringSegments} size={116} stroke={10} label="สัดส่วนรายจ่ายต่อรายรับเดือนนี้">
              {spentPct != null ? (
                <>
                  <span className="ok-ring__value">{spentPct}%</span>
                  <span className="ok-ring__caption">ใช้จากรายรับ</span>
                </>
              ) : (
                <>
                  <span className="ok-ring__value">—</span>
                  <span className="ok-ring__caption">ยังไม่มีรายรับ</span>
                </>
              )}
            </RingGauge>
          </div>
          <div className="ok-hero__main">
            <span className="ok-hero__label">
              ยอดเงินรวมทุกบัญชี
              <button
                type="button"
                className="ok-iconbtn"
                style={{ width: 28, height: 28, borderRadius: 9 }}
                onClick={() => updateSettings({ hideBalance: !hide })}
                aria-label={hide ? 'แสดงยอดเงิน' : 'ซ่อนยอดเงิน'}
              >
                {hide ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              </button>
            </span>
            <span className={`ok-hero__value ${hide ? 'is-plain' : ''}`}>{fmt(totalBalance)}</span>
            <span className="ok-hero__alt">{altText}</span>
            {netDeltaPct != null ? (
              <span className={`ok-pill ${netDeltaPct >= 0 ? 'ok-pill--up' : 'ok-pill--down'}`}>
                {netDeltaPct >= 0 ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}
                {netDeltaPct >= 0 ? '+' : ''}
                {netDeltaPct}% เทียบเดือนก่อน
              </span>
            ) : (
              <span className="ok-pill">เริ่มบันทึกเพื่อดูแนวโน้ม</span>
            )}
          </div>
        </div>

        <div className="ok-actions">
          <button type="button" className="ok-action" onClick={() => openQuickAdd?.('income')}>
            <OrbIcon icon={ArrowDownLeft} tone="emerald" size={34} />
            <span>เติมเงิน</span>
          </button>
          <button type="button" className="ok-action" onClick={() => openQuickAdd?.('expense')}>
            <OrbIcon icon={ArrowUpRight} tone="coral" size={34} />
            <span>บันทึกรายจ่าย</span>
          </button>
          <button type="button" className="ok-action" onClick={() => go('transactions')}>
            <OrbIcon icon={ReceiptText} tone="cyan" size={34} />
            <span>รายการทั้งหมด</span>
          </button>
        </div>
      </section>

      <div className="ok-stats ok-stats--3">
        <div className="ok-stat">
          <span className="ok-stat__label">รายรับเดือนนี้</span>
          <span className="ok-stat__value is-in">{fmt(cur.income)}</span>
        </div>
        <div className="ok-stat">
          <span className="ok-stat__label">รายจ่ายเดือนนี้</span>
          <span className="ok-stat__value is-out">{fmt(cur.expense)}</span>
        </div>
        <div className="ok-stat">
          <span className="ok-stat__label">คงเหลือสุทธิ</span>
          <span className={`ok-stat__value ${cur.net >= 0 ? 'is-gold' : 'is-out'}`}>{fmt(cur.net)}</span>
        </div>
      </div>

      <div className="ok-grid--halves">
        <section className="ok-card">
          <div className="ok-card__head">
            <OrbIcon icon={TrendingUp} tone="gold" size={34} />
            <h2>แนวโน้มการเงิน 6 เดือน</h2>
            <a className="ok-card__link" href={appHref('analytics-reports')} onClick={(e) => { e.preventDefault(); go('analytics-reports'); }}>
              วิเคราะห์ <ChevronRight size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="ok-legend">
            <span><i style={{ background: 'var(--ok-emerald)' }} /> รายรับ</span>
            <span><i style={{ background: 'var(--ok-coral)' }} /> รายจ่าย</span>
          </div>
          <TrendBars data={trend} />
          {monthlyTarget > 0 && (
            <div className="stack" style={{ gap: 6 }}>
              <div className="between">
                <span className="ok-muted">เป้าหมายใช้จ่ายเดือนนี้</span>
                <span className="ok-muted ok-num">{targetPct}% ของ {fmt(monthlyTarget)}</span>
              </div>
              <div className={`ok-progress ${targetPct > 100 ? 'ok-progress--coral' : ''}`}>
                <span className="ok-progress__fill" style={{ width: `${targetPct}%` }} />
              </div>
            </div>
          )}
        </section>

        <section className="ok-card">
          <div className="ok-card__head">
            <OrbIcon icon={ReceiptText} tone="violet" size={34} />
            <h2>ใช้จ่ายตามหมวด</h2>
            <a className="ok-card__link" href={appHref('categories')} onClick={(e) => { e.preventDefault(); go('categories'); }}>
              หมวดหมู่ <ChevronRight size={14} aria-hidden="true" />
            </a>
          </div>
          {topCats.length === 0 ? (
            <div className="ok-empty" style={{ padding: '16px 10px' }}>
              <span className="ok-empty__title">ยังไม่มีรายจ่ายเดือนนี้</span>
              <span className="ok-empty__text">บันทึกรายจ่ายแล้วภาพสัดส่วนจะปรากฏที่นี่</span>
            </div>
          ) : (
            <div className="ok-rank">
              {topCats.map((c) => {
                const pct = cur.expense > 0 ? Math.round((c.value / cur.expense) * 100) : 0;
                return (
                  <div key={c.id} className="ok-rank__row">
                    <div className="ok-rank__top">
                      <OrbIcon icon={ReceiptText} color={c.color} size={24} glow={false} />
                      <span className="ok-rank__name">{c.name}</span>
                      <span className="ok-rank__val">{fmt(c.value)}</span>
                    </div>
                    <div className="ok-progress">
                      <span className="ok-progress__fill" style={{ width: `${Math.max(4, pct)}%`, background: c.color, boxShadow: `0 0 12px -3px ${c.color}` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="ok-grid">
        <section className="ok-card">
          <div className="ok-card__head">
            <OrbIcon icon={Target} tone="gold" size={34} />
            <h2>เป้าหมายการออม</h2>
            <a className="ok-card__link" href={appHref('goals')} onClick={(e) => { e.preventDefault(); go('goals'); }}>
              ทั้งหมด <ChevronRight size={14} aria-hidden="true" />
            </a>
          </div>
          {financeGoals.length === 0 ? (
            <div className="ok-empty" style={{ padding: '14px 10px' }}>
              <span className="ok-empty__title">ยังไม่มีเป้าหมาย</span>
              <span className="ok-empty__text">ตั้งเป้าหมายแรกเพื่อติดตามการออม</span>
            </div>
          ) : (
            <div className="ok-rank">
              {financeGoals.map((g) => {
                const saved = Number(g.currentValue) || 0;
                const target = Number(g.targetValue) || 0;
                const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
                return (
                  <div key={g.id} className="ok-rank__row">
                    <div className="ok-rank__top">
                      <span className="ok-rank__name truncate">{g.title}</span>
                      <span className="ok-rank__val">{pct}%</span>
                    </div>
                    <div className="ok-progress">
                      <span className="ok-progress__fill" style={{ width: `${Math.max(4, pct)}%`, background: g.color || undefined }} />
                    </div>
                    <span className="ok-rank__sub">{fmt(saved)} จาก {fmt(target)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="ok-card">
          <div className="ok-card__head">
            <OrbIcon icon={Landmark} tone="cobalt" size={34} />
            <h2>บัญชีของฉัน</h2>
            <a className="ok-card__link" href={appHref('accounts-manager')} onClick={(e) => { e.preventDefault(); go('accounts-manager'); }}>
              จัดการ <ChevronRight size={14} aria-hidden="true" />
            </a>
          </div>
          {accounts.length === 0 ? (
            <div className="ok-empty" style={{ padding: '14px 10px' }}>
              <span className="ok-empty__title">ยังไม่มีบัญชี</span>
            </div>
          ) : (
            <div className="ok-rank">
              {accounts.slice(0, 4).map(({ w, thb }) => {
                const share = totalBalance > 0 ? Math.round((thb / totalBalance) * 100) : 0;
                return (
                  <div key={w.id} className="ok-rank__row">
                    <div className="ok-rank__top">
                      <span className="ok-rank__name truncate">{w.name}</span>
                      <span className="ok-rank__val">{fmt(thb)}</span>
                    </div>
                    <div className="ok-progress">
                      <span className="ok-progress__fill" style={{ width: `${Math.max(3, share)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="ok-card" style={{ justifyContent: 'space-between' }}>
          <div className="ok-card__head">
            <OrbIcon icon={Gem} tone="violet" size={34} />
            <h2>คลังสินทรัพย์</h2>
            <a className="ok-card__link" href={appHref('assets-portfolio')} onClick={(e) => { e.preventDefault(); go('assets-portfolio'); }}>
              เปิดคลัง <ChevronRight size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="stack" style={{ gap: 4 }}>
            <span className="ok-muted">มูลค่าพอร์ตลงทุน</span>
            <span className="ok-hero__value" style={{ fontSize: 26 }}>{fmt(portfolio.value)}</span>
            <span className="ok-muted">{portfolio.count} รายการ · ความมั่งคั่งสุทธิ {fmt(totalBalance + portfolio.value)}</span>
          </div>
          <button type="button" className="ok-btn ok-btn--ghost ok-btn--sm" onClick={() => go('assets-portfolio')}>
            เพิ่มหรือแก้ไขสินทรัพย์
          </button>
        </section>
      </div>

      <section className="ok-card">
        <div className="ok-card__head">
          <OrbIcon icon={ReceiptText} tone="cyan" size={34} />
          <h2>รายการล่าสุด</h2>
          <a className="ok-card__link" href={appHref('transactions')} onClick={(e) => { e.preventDefault(); go('transactions'); }}>
            ดูทั้งหมด <ChevronRight size={14} aria-hidden="true" />
          </a>
        </div>
        {recentTx.length === 0 ? (
          <div className="ok-empty">
            <span className="ok-empty__title">ยังไม่มีรายการ</span>
            <span className="ok-empty__text">เริ่มบันทึกรายรับรายจ่ายแรกของคุณ</span>
            <button type="button" className="ok-btn ok-btn--gold ok-btn--sm" onClick={() => openQuickAdd?.('expense')}>
              บันทึกรายการแรก
            </button>
          </div>
        ) : (
          <div className="list">
            {recentTx.map((t) => (
              <TxRow key={t.id} tx={t} showDate onClick={() => openTx?.(t)} />
            ))}
          </div>
        )}
      </section>

      <p className="ok-muted" style={{ textAlign: 'center', padding: '0 12px' }}>
        ยอดคงเหลือคำนวณจากทุกบัญชีในแอป · แสดงผลเป็น {base === 'THB' ? 'บาทไทย (THB)' : base === 'USD' ? 'ดอลลาร์ (USD)' : 'USDT'}
      </p>
    </>
  );
}
