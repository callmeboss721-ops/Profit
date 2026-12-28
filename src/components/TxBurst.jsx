import { useEffect, useState } from 'react';
import { fmtCurrency } from '../lib/format';
import { useStore } from '../lib/store';
import MiniIcon from './MiniIcon';
import { CoinBurst } from './V22Widgets';

/**
 * Floating confirmation that blooms whenever `ce:tx-saved` fires
 * (dispatched by the store after a transaction is persisted).
 */
export default function TxBurst() {
  const { settings } = useStore();
  const [burst, setBurst] = useState(null);

  useEffect(() => {
    let timer = null;
    const onSaved = (event) => {
      const detail = event?.detail || {};
      setBurst({ ...detail, key: Date.now() });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setBurst(null), 2000);
    };
    window.addEventListener('ce:tx-saved', onSaved);
    return () => {
      window.removeEventListener('ce:tx-saved', onSaved);
      window.clearTimeout(timer);
    };
  }, []);

  if (!burst) return null;

  const hidden = Boolean(settings?.hideBalance);
  const isIncome = burst.type === 'income';
  const isTransfer = burst.type === 'transfer';
  const tone = isIncome ? 'inc' : isTransfer ? 'transfer' : 'exp';
  const icon = isIncome ? 'income' : isTransfer ? 'transfer' : 'expense';
  const sign = isIncome ? '+' : isTransfer ? '' : '−';
  const amount = Number(burst.amount) > 0 ? fmtCurrency(burst.amount, burst.currency) : '';

  return (
    <>
    {isIncome && <CoinBurst key={burst.key} />}
    <div className="v18-burst" role="status" aria-live="polite">
      <span className={`v18-burst-ring v18-burst-ring--${tone}`} aria-hidden="true" />
      <span key={burst.key} className={`v18-burst-pill v18-burst-pill--${tone}`}>
        <MiniIcon name={icon} size={16} />
        <span className="v18-burst-text">
          {hidden || !amount ? 'บันทึกรายการแล้ว' : `${sign}${amount}`}
        </span>
        {hidden && <MiniIcon name="check" size={15} />}
      </span>
    </div>
    </>
  );
}
