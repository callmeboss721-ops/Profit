import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { dayKey, fullDate, timeLabel } from '../lib/format';
import { PngIcon } from './ui';

/** Save (and delete) bar that stays at the bottom of a form sheet, so saving never needs a scroll. */
export function FormActions({ onDelete, children }) {
  return (
    <div className="form-actions">
      {onDelete && (
        <button type="button" className="btn-danger" onClick={onDelete}>
          <PngIcon name="trash" size={17} /> ลบ
        </button>
      )}
      {children}
    </div>
  );
}

/** Optional fields folded behind one row. The row says what is already filled in. */
export function MoreFields({ title = 'รายละเอียดเพิ่มเติม', summary, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    // Wait for the fold to finish opening, or there is nothing to scroll to yet.
    const t = setTimeout(() => ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 240);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <div ref={ref} className={`form-more ${open ? 'open' : ''}`}>
      <button type="button" className="form-more-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>{title}</span>
        <small className="truncate">{summary}</small>
        <PngIcon name="chevron-right" size={16} />
      </button>
      {/* React 18 passes inert through as a plain attribute */}
      <div className="form-more-fold" inert={open ? undefined : ''}>
        <div className="form-more-body">{children}</div>
      </div>
    </div>
  );
}

function dayText(value, yearFormat) {
  const key = dayKey(value);
  const now = new Date();
  if (key === dayKey(now)) return 'วันนี้';
  now.setDate(now.getDate() - 1);
  return key === dayKey(now) ? 'เมื่อวาน' : fullDate(value, yearFormat);
}

/** Date and time as one short button; the native picker sits on top of it, invisible. */
export function DateTimeButton({ id, value, onChange, yearFormat }) {
  return (
    <label className="pick-btn form-date">
      <PngIcon name="calendar-clock" size={20} />
      <span className="col grow">
        <span className="truncate">{value ? dayText(value, yearFormat) : 'เลือกวันที่'}</span>
        <span className="label-xs num">{value ? timeLabel(value) : '—'}</span>
      </span>
      <input
        id={id}
        type="datetime-local"
        aria-label="วันที่และเวลา"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.();
          } catch {
            /* the browser opens its own picker */
          }
        }}
      />
    </label>
  );
}

/** Live categories of one type, the most used first. Counted once, so tiles don't move while a form is open. */
export function useCategoriesByUse(type) {
  const { categories, activeTx } = useStore();
  const [uses] = useState(() => {
    const n = {};
    for (const t of activeTx || []) n[t.categoryId] = (n[t.categoryId] || 0) + 1;
    return n;
  });
  return useMemo(() => {
    const ids = new Set();
    const names = new Set();
    const out = [];
    for (const c of categories || []) {
      if (c.deletedAt || c.type !== type) continue;
      const name = String(c.name || '').trim().toLowerCase();
      if (ids.has(c.id) || (name && names.has(name))) continue;
      ids.add(c.id);
      if (name) names.add(name);
      out.push(c);
    }
    return out.sort((a, b) => (uses[b.id] || 0) - (uses[a.id] || 0));
  }, [categories, type, uses]);
}

/** Slides a sideways row until its chosen item shows. Moves only the row, never the page. */
export function useChosenInView(value) {
  const ref = useRef(null);
  useEffect(() => {
    const row = ref.current;
    const on = row?.querySelector('.on');
    if (!on || row.scrollWidth <= row.clientWidth) return;
    const a = on.getBoundingClientRect();
    const b = row.getBoundingClientRect();
    if (a.left < b.left || a.right > b.right) {
      row.scrollBy({ left: a.left - b.left - (b.width - a.width) / 2, behavior: 'smooth' });
    }
  }, [value]);
  return ref;
}
