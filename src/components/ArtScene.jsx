import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import IsleSync, { useIsleSync } from './IsleSync';

/**
 * The picture's looping film, cut to its outline by the still. It shows only once it really
 * plays, so where the phone blocks playback (low power mode) the still stays.
 */
function LiveArt({ art, fast }) {
  const film = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const v = film.current;
    v.defaultMuted = true;
    v.muted = true;
    const play = () => {
      if (v.paused && !document.hidden) v.play().catch(() => {});
    };
    play();
    // A touch lifts the block, and a phone may pause the film while the app is away.
    window.addEventListener('pointerup', play);
    document.addEventListener('visibilitychange', play);
    return () => {
      window.removeEventListener('pointerup', play);
      document.removeEventListener('visibilitychange', play);
    };
  }, []);
  // The world hurries for a moment when something was just recorded.
  useEffect(() => {
    if (film.current) film.current.playbackRate = fast ? 2 : 1;
  }, [fast]);
  return <video ref={film} className={`cart-live ${on ? 'is-on' : ''}`} src={art.live} style={{ '--cut': `url("${art.src}")` }} muted loop playsInline preload="auto" disablePictureInPicture disableRemotePlayback tabIndex={-1} aria-hidden="true" onPlaying={() => setOn(true)} />;
}

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * A rendered picture with live figures pinned to it. Each spot is { x, y, box, info }:
 * where its label points and the area that answers a tap, as % of the picture.
 * info is { label, text, share? }.
 */
export default function ArtScene({ art, spots, start = 0, hide = false, hint, lift = false, busy = false, fx, focus = false, onPick, children }) {
  const [picked, setPicked] = useState(null);
  const [synced, setSynced] = useState(false);
  const box = useRef(null);
  const play = useIsleSync(box, spots, fx);
  // An action brings its own building to the label, with the new figure.
  useEffect(() => {
    if (!play) return;
    setPicked(play.at);
    setSynced(true);
  }, [play]);
  const pick = (i) => {
    setPicked(i);
    setSynced(false);
    onPick?.(i);
  };
  const at = spots[picked ?? start] || spots[0];
  const left = at.x >= 50;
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
  // The picture leans a little toward the pointer, at most 6 degrees.
  const tilt = (x, y) => {
    box.current?.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
    box.current?.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
  };
  const follow = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    tilt(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
  };
  // Everything but the tapped building goes soft. The first spot (the bank) clears it.
  const soft = focus && picked > 0 && !synced;
  return (
    <div className="city">
      <div
        ref={box}
        className={`cart ${lift ? 'cart--lift' : ''} ${busy ? 'is-busy' : ''}`}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerUp={(e) => e.pointerType !== 'mouse' && tilt(0, 0)}
        onPointerLeave={() => tilt(0, 0)}
        onPointerCancel={() => tilt(0, 0)}
      >
        <img src={art.src} alt="" width={art.width} height={art.height} draggable={false} />
        {art.live && !calm() && <LiveArt key={art.live} art={art} fast={Boolean(play)} />}
        {focus && <img className={`cart-blur ${soft ? 'is-on' : ''}`} src={art.src} alt="" aria-hidden="true" draggable={false} style={{ '--fx': `${at.box[0] + at.box[2] / 2}%`, '--fy': `${at.box[1] + at.box[3] / 2}%` }} />}
        {children}
        {/* Things that circle the island all the time: drones, coins, clouds or data blocks. */}
        {fx && [0, 1, 2].map((i) => <span key={i} className={`orbit orbit--${fx}`} style={{ '--i': i }} aria-hidden="true"><i /></span>)}
        {spots.map((s, i) => (
          <button
            key={s.info.label}
            type="button"
            className="cart-hit"
            aria-label={s.info.label}
            aria-pressed={s === at}
            style={{ left: `${s.box[0]}%`, top: `${s.box[1]}%`, width: `${s.box[2]}%`, height: `${s.box[3]}%`, zIndex: i ? 1 : 2 }}
            onClick={() => pick(i)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') pick(i); }}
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
        {play && spots[play.at] && <IsleSync key={play.id} play={play} spots={spots} art={art} hide={hide} />}
        <svg className="cart-line" aria-hidden="true">{line && <polyline points={line} />}</svg>
      </div>
      <p className="cart-hint">{hint}</p>
    </div>
  );
}
