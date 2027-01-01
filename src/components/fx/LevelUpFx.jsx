import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../lib/store';
import { levelOf } from '../../lib/levels';
import { getSoundFxState } from '../../lib/soundFx';
import { emitEmpireFx } from './empireFxBus';
import { v4Asset } from './EmpireParallaxIsland';
import './LevelUpFx.css';

// Own key: LevelBar already writes os_level_city on mount, which would hide the increase.
const SEEN_KEY = 'os_empire_fx_city_level_seen';
const BURST_MS = 2200;
const LEVELUP_FRAMES = [1, 2, 3, 4, 5];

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
      emitEmpireFx('levelup');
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
    <div className="levelup-fx levelup-fx--v4" aria-hidden="true" data-levelup="">
      <LevelUpFrames key={burst} />
      <span className="levelup-fx__text">เลเวลอัป! Lv.{level}</span>
    </div>
  );
}

/** v4 level-up frames (5 frames at 10 fps), held on the last frame until the effect ends. */
function LevelUpFrames() {
  const [frame, setFrame] = useState(1);
  useEffect(() => {
    const t = window.setInterval(() => setFrame((f) => (f < 5 ? f + 1 : 5)), 100);
    return () => window.clearInterval(t);
  }, []);
  return (
    <img
      className="levelup-fx__frames"
      src={v4Asset(`fx/level-up/frame-0${frame}.webp`)}
      alt=""
      draggable={false}
      decoding="async"
      data-frame={frame}
    />
  );
}
