import { useState } from 'react';
import { QUOTES } from '../lib/movieQuotes';

/** Today's film line. It changes at local midnight; the button shows another one. */
export default function DailyQuote() {
  const [extra, setExtra] = useState(0);
  const now = new Date();
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  const [th, original, who, film, year] = QUOTES[(day + extra) % QUOTES.length];
  return (
    <section className="v17-card quote-card" aria-label="กำลังใจวันนี้" data-layer="card/daily-quote">
      <div className="v17-card-head">
        <h2 className="v17-h">กำลังใจวันนี้</h2>
        <button type="button" className="v17-link" onClick={() => setExtra((n) => n + 1)}>อีกคำคม</button>
      </div>
      <figure key={day + extra} className="quote-body" aria-live="polite">
        <blockquote>
          <p>{th}</p>
          <p className="quote-original" lang="en">“{original}”</p>
        </blockquote>
        <figcaption><b>{who}</b> · {film} ({year})</figcaption>
      </figure>
    </section>
  );
}
