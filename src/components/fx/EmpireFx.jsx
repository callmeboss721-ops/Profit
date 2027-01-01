import { useEffect, useRef, useState } from 'react';
import { getSoundFxState } from '../../lib/soundFx';
import { onEmpireFx } from './empireFxBus';
import { v4Asset } from './EmpireParallaxIsland';
import './EmpireFx.css';

/*
 * Action effects from motion-spec-final.json: 5 frames each, plus the mascot B pose.
 * Durations are kept within 1.5-2.5s so the reaction reads but never blocks the screen.
 */
const FX = {
  deposit: { dir: 'coin-deposit', fps: 10, pose: 'coin-deposit', ms: 1800, tone: [1046.5, 1568] },
  withdraw: { dir: 'withdraw', fps: 8, pose: 'thinking', ms: 1800, tone: [659.3, 523.3] },
  goal: { dir: 'goal-reached', fps: 10, pose: 'cheer', ms: 2200, tone: [784, 1046.5, 1318.5] },
  warning: { dir: 'warning', fps: 6, pose: 'warning', ms: 2400, loop: true, tone: [440, 349.2] },
  levelup: { dir: 'level-up', fps: 10, pose: 'level-up', ms: 2200, tone: [1318.5, 1760, 2637] },
};
const FRAMES = [1, 2, 3, 4, 5];
// A transaction that also levels the city up plays both; the level-up reaction wins.
const PRIORITY = { withdraw: 1, deposit: 1, warning: 2, goal: 3, levelup: 4 };

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function muted() {
  try { return localStorage.getItem('ce_empire_sound_muted') === '1'; } catch { return false; }
}

function playTone(notes) {
  try {
    const state = getSoundFxState();
    if (!state.enabled || muted()) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const volume = Math.max(0.05, Math.min(1, state.volume || 0.65));
    notes.forEach((freq, i) => {
      const t0 = ctx.currentTime + i * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.07 * volume, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.4);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 1200);
  } catch { /* audio unavailable */ }
}

function buzz(kind) {
  try {
    if (getSoundFxState().haptics === false) return;
    navigator.vibrate?.(kind === 'warning' ? [20, 40, 20] : 25);
  } catch { /* ignore */ }
}

const frameSrc = (dir, i) => v4Asset(`fx/${dir}/frame-0${i}.webp`);
const poseSrc = (pose) => v4Asset(`mascot/${pose}.webp`);

/**
 * Plays v4 action frames over the island and switches the corner mascot B to the
 * matching pose for 1.5-2.5s. Level-up frames are rendered by LevelUpFx (same art),
 * so this component only changes the mascot for 'levelup'.
 * Reduced motion: no frames, the mascot pose still changes without animation.
 */
export default function EmpireFx() {
  const [fx, setFx] = useState(null); // { kind, id }
  const [pose, setPose] = useState('idle');
  const [frame, setFrame] = useState(1);
  const seq = useRef(0);
  const active = useRef(null); // { kind, until }

  useEffect(() => onEmpireFx(({ kind }) => {
    const spec = FX[kind];
    if (!spec) return;
    const now = Date.now();
    if (active.current && active.current.until > now && PRIORITY[active.current.kind] > PRIORITY[kind]) return;
    active.current = { kind, until: now + spec.ms };
    const id = ++seq.current;
    setPose(spec.pose);
    if (kind !== 'levelup' && !reducedMotion()) {
      setFrame(1);
      setFx({ kind, id });
    }
    if (kind !== 'levelup') {
      // LevelUpFx already plays its own chime and haptic.
      playTone(spec.tone);
      buzz(kind);
    }
    window.setTimeout(() => {
      if (seq.current !== id) return;
      setFx(null);
      setPose('idle');
    }, spec.ms);
  }), []);

  // Step through the frames at the spec fps, holding the last frame (warning loops).
  useEffect(() => {
    if (!fx) return undefined;
    const spec = FX[fx.kind];
    const step = 1000 / spec.fps;
    const timer = window.setInterval(() => {
      setFrame((f) => {
        if (f < 5) return f + 1;
        return spec.loop ? 1 : 5;
      });
    }, step);
    return () => window.clearInterval(timer);
  }, [fx]);

  // Warm the mascot poses once, lazily, after the hero is on screen.
  useEffect(() => {
    const t = window.setTimeout(() => {
      ['idle', 'cheer', 'coin-deposit', 'thinking', 'warning', 'level-up'].forEach((p) => { new Image().src = poseSrc(p); });
    }, 1500);
    return () => window.clearTimeout(t);
  }, []);

  const spec = fx ? FX[fx.kind] : null;
  return (
    <>
      {spec && (
        <div className={`empire-fx empire-fx--${fx.kind}`} aria-hidden="true" data-empire-fx={fx.kind} data-frame={frame}>
          <img src={frameSrc(spec.dir, frame)} alt="" draggable={false} decoding="async" />
        </div>
      )}
      <div className={`empire-mascot${pose !== 'idle' ? ' is-reacting' : ''}`} data-mascot-pose={pose} aria-hidden="true">
        <img key={pose} src={poseSrc(pose)} alt="" width="320" height="320" draggable={false} decoding="async" />
      </div>
    </>
  );
}
