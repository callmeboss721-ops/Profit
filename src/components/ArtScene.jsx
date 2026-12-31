import { useLayoutEffect, useRef, useState } from 'react';

/**
 * A rendered picture with live figures pinned to it. Each spot is { x, y, box, info }:
 * where its label points and the area that answers a tap, as % of the picture.
 * info is { label, text, share? }.
 */
export default function ArtScene({ art, spots, start = 0, hide = false, hint, lift = false, busy = false, fx }) {
  const [picked, setPicked] = useState(null);
  const at = spots[picked ?? start] || spots[0];
  const left = at.x >= 50;
  const box = useRef(null);
  const tag = useRef(null);
  const [line, setLine] = useState(null);

  // The leader line runs between where the label and the spot really are on this screen.
  useLayoutEffect(() => {
    const draw = () => {
      const c = box.current;
      const t = tag.current;
      if (!c || !t || !c.clientWidth) return;
      const x = (at.x / 100) * c.clientWidth;
      const y = (at.y / 100) * c.clientHeight;
      const bottom = t.offsetTop + t.offsetHeight;
      const from = Math.max(t.offsetLeft + 14, Math.min(t.offsetLeft + t.offsetWidth - 14, x));
      // Spots level with the label are reached from its side, lower ones from under it.
      setLine(y > bottom + 8 ? `${from},${bottom} ${from},${bottom + 8} ${x},${y}` : `${left ? t.offsetLeft + t.offsetWidth : t.offsetLeft},${t.offsetTop + t.offsetHeight / 2} ${x},${y}`);
    };
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(box.current);
    watch.observe(tag.current);
    return () => watch.disconnect();
  }, [at.x, at.y, left, at.info.text, at.info.label, hide]);
  return (
    <div className="city">
      <div ref={box} className={`cart ${lift ? 'cart--lift' : ''} ${busy ? 'is-busy' : ''}`}>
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
            onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(i)}
          />
        ))}
        {busy && <span className="cart-glow" style={{ left: `${spots[0].box[0]}%`, top: `${spots[0].box[1]}%`, width: `${spots[0].box[2]}%`, height: `${spots[0].box[3]}%` }} />}
        {fx && (
          <span className={`cart-fx cart-fx--${fx}`} aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--i': i }} />)}
          </span>
        )}
        {spots.map((s) => s !== at && <span key={s.info.label} className="cart-pin" style={{ left: `${s.x}%`, top: `${s.y}%` }} />)}
        <span className="cart-dot" key={at.info.label} style={{ left: `${at.x}%`, top: `${at.y}%` }} />
        <div ref={tag} className={`cart-tag ${left ? '' : 'is-right'}`} aria-live="polite">
          <span>{at.info.label}</span>
          <b className="num">{hide ? '••••' : at.info.text}</b>
          {at.info.share > 0 && <em>{Math.round(at.info.share * 100)}% ของรายจ่าย</em>}
        </div>
        <svg className="cart-line" aria-hidden="true">{line && <polyline points={line} />}</svg>
      </div>
      <p className="cart-hint">{hint}</p>
    </div>
  );
}
