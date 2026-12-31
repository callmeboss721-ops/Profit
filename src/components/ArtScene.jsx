import { useState } from 'react';

/**
 * A rendered picture with live figures pinned to it. Each spot is { x, y, box, info }:
 * where its label points and the area that answers a tap, as % of the picture.
 * info is { label, text, share? }.
 */
export default function ArtScene({ art, spots, start = 0, hide = false, hint, lift = false, busy = false }) {
  const [picked, setPicked] = useState(null);
  const at = spots[picked ?? start] || spots[0];
  const left = at.x >= 50;
  return (
    <div className="city">
      <div className={`cart ${lift ? 'cart--lift' : ''} ${busy ? 'is-busy' : ''}`}>
        <img src={art.src} alt="" width={art.width} height={art.height} draggable={false} />
        {spots.map((s, i) => (
          <button
            key={s.info.label}
            type="button"
            className="cart-hit"
            aria-label={s.info.label}
            aria-pressed={s === at}
            style={{ left: `${s.box[0]}%`, top: `${s.box[1]}%`, width: `${s.box[2]}%`, height: `${s.box[3]}%`, zIndex: i ? 1 : 2 }}
            onClick={() => setPicked(i)}
          />
        ))}
        {busy && <span className="cart-glow" style={{ left: `${spots[0].box[0]}%`, top: `${spots[0].box[1]}%`, width: `${spots[0].box[2]}%`, height: `${spots[0].box[3]}%` }} />}
        <span className="cart-dot" key={at.info.label} style={{ left: `${at.x}%`, top: `${at.y}%` }} />
        <div className={`cart-tag ${left ? '' : 'is-right'}`} aria-live="polite">
          <span>{at.info.label}</span>
          <b className="num">{hide ? '••••' : at.info.text}</b>
          {at.info.share > 0 && <em>{Math.round(at.info.share * 100)}% ของรายจ่าย</em>}
        </div>
        <svg className="cart-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1={left ? 28 : 72} y1={lift ? 0 : 13} x2={at.x} y2={at.y} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <p className="cart-hint">{hint}</p>
    </div>
  );
}
