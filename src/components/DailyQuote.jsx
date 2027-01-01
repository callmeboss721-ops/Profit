import { useState } from 'react';
import { QUOTES, QUOTE_CATEGORIES } from '../lib/growthQuotes';

const LAST_KEY = 'os-empire:last-quote';

/** Random quote index for this visit, never the same as the last one shown. */
function pickStart() {
  let last = -1;
  try { last = Number(localStorage.getItem(LAST_KEY) ?? -1); } catch { /* storage blocked */ }
  let idx = Math.floor(Math.random() * QUOTES.length);
  if (QUOTES.length > 1 && idx === last) idx = (idx + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length;
  return idx;
}

function remember(idx) {
  try { localStorage.setItem(LAST_KEY, String(idx)); } catch { /* storage blocked */ }
}

/**
 * A quote on self-improvement, discipline, finance or business, spoken by the elephant in the header above it. A new line on every visit.
 * Tapping the line expands or collapses the full quote, the original words and the source; the round button shows another line.
 */
export default function DailyQuote() {
  const [start] = useState(() => { const i = pickStart(); remember(i); return i; });
  const [extra, setExtra] = useState(0);
  const [open, setOpen] = useState(false);
  const idx = (start + extra) % QUOTES.length;
  const { th, original, author, source, category, note } = QUOTES[idx];
  const next = () => { setOpen(false); setExtra((n) => { remember((start + n + 1) % QUOTES.length); return n + 1; }); };
  return (
    <section className="say" aria-label="กำลังใจวันนี้" data-layer="card/daily-quote">
      <div key={idx} className="say-bubble" aria-live="polite">
        <button type="button" className="say-line" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="say-th">{th}</span>
          {open && <span className="say-original" lang="en">“{original}”</span>}
          <span className="say-by"><b>{author}</b> · {QUOTE_CATEGORIES[category]}</span>
          {open && (source || note) && <span className="say-source">{[source, note].filter(Boolean).join(' · ')}</span>}
        </button>
        <button type="button" className="say-next" aria-label="อีกคำคม" onClick={next}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 3v4.5h-4.5" /></svg>
        </button>
      </div>
    </section>
  );
}
