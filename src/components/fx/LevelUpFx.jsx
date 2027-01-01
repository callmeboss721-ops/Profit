import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../lib/store';
import { levelOf } from '../../lib/levels';
import { getSoundFxState } from '../../lib/soundFx';
import './LevelUpFx.css';

// Own key: LevelBar already writes os_level_city on mount, which would hide the increase.
const SEEN_KEY = 'os_empire_fx_city_level_seen';
const BURST_MS = 1600;

function readSeen() {
  try {
    const v = Number(localStorage.getItem(SEEN_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

function writeSeen(level) {
  try {
    localStorage.setItem(SEEN_KEY, String(level));
  } catch {
    /* ignore */
  }
}

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Short, subtle two-note chime generated with WebAudio (no asset). Honors the app's sound setting. */
function playChime() {
  try {
    if (!getSoundFxState().enabled) return;
    if (localStorage.getItem('ce_empire_sound_muted') === '1') return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const volume = Math.max(0.05, Math.min(1, getSoundFxState().volume || 0.65));
    [[1318.5, 0], [1760, 0.11], [2637, 0.22]].forEach(([freq, at]) => {
      const t0 = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.09 * volume, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 1200);
  } catch {
    /* audio unavailable */
  }
}

const SPARKS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 2) * 0.17;
  const dist = 34 + (i % 3) * 9;
  return {
    dx: `${(Math.cos(angle) * dist).toFixed(1)}%`,
    dy: `${(Math.sin(angle) * dist * 0.8).toFixed(1)}%`,
    delay: `${(i % 4) * 40}ms`,
    size: 4 + (i % 3) * 2,
  };
});

/**
 * Fires a gold sparkle burst + spring scale on the island, a short chime and a light
 * haptic only when the city level really goes up. The last seen level is kept in
 * localStorage so reloads never replay it. Reduced motion disables the effect.
 */
export default function LevelUpFx() {
  const { activeTx } = useStore();
  const level = levelOf('city', activeTx.length).level;
  const [burst, setBurst] = useState(0);
  const mounted = useRef(false);

  useEffect(() => {
    const seen = readSeen();
    const first = !mounted.current;
    mounted.current = true;
    if (seen === null) {
      writeSeen(level);
      return undefined;
    }
    if (level <= seen) {
      if (level < seen) writeSeen(level);
      return undefined;
    }
    if (reducedMotion()) {
      writeSeen(level);
      return undefined;
    }
    // The app mounts behind the startup screen; wait until it is gone so the burst is seen.
    let timer = 0;
    let observer = null;
    const celebrate = () => {
      observer?.disconnect();
      observer = null;
      writeSeen(level);
      setBurst((n) => n + 1);
      playChime();
      try {
        if (getSoundFxState().haptics !== false) navigator.vibrate?.(30);
      } catch {
        /* ignore */
      }
      const root = document.querySelector('.city > .empire-base-scene');
      root?.classList.add('is-level-up');
      timer = window.setTimeout(() => {
        root?.classList.remove('is-level-up');
        setBurst(0);
      }, BURST_MS);
    };
    if (document.getElementById('boot')) {
      observer = new MutationObserver(() => {
        if (!document.getElementById('boot')) celebrate();
      });
      observer.observe(document.body, { childList: true });
    } else {
      celebrate();
    }
    return () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      document.querySelector('.city > .empire-base-scene')?.classList.remove('is-level-up');
    };
  }, [level]);

  if (!burst) return null;
  return (
    <div className="levelup-fx" aria-hidden="true" data-levelup="">
      <span className="levelup-fx__ring" />
      <span className="levelup-fx__flash" />
      {SPARKS.map((s, i) => (
        <i
          key={`${burst}-${i}`}
          className="levelup-fx__spark"
          style={{ '--dx': s.dx, '--dy': s.dy, '--d': s.delay, width: s.size, height: s.size }}
        />
      ))}
      <span className="levelup-fx__text">เลเวลอัป! Lv.{level}</span>
    </div>
  );
}
