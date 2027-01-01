import { useState } from 'react';
import { QUOTES } from '../lib/movieQuotes';

/**
 * Today's film line, spoken by the elephant in the header above it. It changes at local midnight.
 * Tapping the line shows the original words; the round button shows another line.
 */
export default function DailyQuote() {
  const [extra, setExtra] = useState(0);
  const [open, setOpen] = useState(false);
  const now = new Date();
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  const [th, original, who, film, year] = QUOTES[(day + extra) % QUOTES.length];
  return (
    <section className="say" aria-label="กำลังใจวันนี้" data-layer="card/daily-quote">
      <div key={day + extra} className="say-bubble" aria-live="polite">
        <button type="button" className="say-line" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="say-th">{th}</span>
          {open && <span className="say-original" lang="en">“{original}”</span>}
          <span className="say-by"><b>{who}</b> {film} ({year})</span>
        </button>
        <button type="button" className="say-next" aria-label="อีกคำคม" onClick={() => setExtra((n) => n + 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 3v4.5h-4.5" /></svg>
        </button>
      </div>
    </section>
  );
}
