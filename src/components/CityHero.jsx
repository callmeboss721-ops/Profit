import { useState } from 'react';
import { useSceneInput } from '../lib/sceneData';

/*
 * Where each building stands in the picture, as % of its width and height: the top of
 * the roof (where the label points) and the box that answers a tap. Tallest first, so
 * the biggest spending category gets the tallest tower.
 */
const TOWERS = [
  { x: 54.3, y: 9, box: [47, 9, 15, 38] },
  { x: 72.2, y: 23.5, box: [66.5, 23, 12, 36] },
  { x: 36.8, y: 23, box: [31, 22, 14, 29] },
  { x: 27, y: 33, box: [20, 33, 14, 25] },
  { x: 81.8, y: 40.5, box: [76, 40, 12, 26] },
  { x: 17.5, y: 47, box: [12, 47, 12, 22] },
];
const BANK = { x: 53.7, y: 36, box: [41, 36, 28, 37] };

/** The overview's centrepiece: this month's money as a city, with today's figure under it. */
export default function CityHero({ amount, total, hide }) {
  const { data } = useSceneInput('city');
  const towers = (data.towers || []).slice(0, TOWERS.length);
  const spots = [{ ...BANK, info: data.core }, ...towers.map((t, i) => ({ ...TOWERS[i], info: t }))];
  const [picked, setPicked] = useState(null);
  const at = spots[picked ?? (towers.length ? 1 : 0)] || spots[0];
  const blur = `v17-blur ${hide ? 'is-hidden' : ''}`;
  return (
    <div className="city">
      <div className="cart">
        <img src="/assets/ui/v42/city.webp" alt="" width="1110" height="1025" draggable={false} />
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
        <span className="cart-dot" key={at.info.label} style={{ left: `${at.x}%`, top: `${at.y}%` }} />
        <div className={`cart-tag ${at.x < 50 ? 'is-right' : ''}`} aria-live="polite">
          <span>{at.info.label}</span>
          <b className="num">{hide ? '••••' : at.info.text}</b>
          {at.info.share > 0 && <em>{Math.round(at.info.share * 100)}% ของรายจ่าย</em>}
        </div>
        <svg className="cart-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1={at.x < 50 ? 72 : 28} y1="13" x2={at.x} y2={at.y} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <p className="cart-hint">แตะตึกเพื่อดูรายจ่ายแต่ละหมวด</p>
      <div className="emp-plaque">
        <span className="emp-plaque-label">ใช้ได้วันนี้</span>
        <span className={`emp-figure ${blur}`} style={{ '--n': Math.max(7, amount.length) }} aria-hidden={hide || undefined}>
          <b>{amount}</b>
        </span>
        <span className="emp-plaque-sub">
          จาก <span className={blur} aria-hidden={hide || undefined}>{total}</span>
        </span>
      </div>
    </div>
  );
}
