import { useEffect, useRef, useState } from 'react';
import { useSceneInput } from '../lib/sceneData';

// Behind a page or a sheet nothing needs to move.
const covered = (el) => !el.closest('.sheet, .legacy-overlay') && (document.documentElement.style.overflow === 'hidden' || Boolean(document.querySelector('.legacy-overlay')));

/**
 * A live 3D scene built from the person's data. `hint` shows until something is tapped.
 * Tapped items carry { label, text } for the read-out.
 */
export default function Stage3D({ variant, hint = 'ลากเพื่อหมุน · แตะเพื่อดูตัวเลข', busy = false }) {
  const { data, hide } = useSceneInput(variant);
  const canvas = useRef(null);
  const scene = useRef(null);
  const tag = useRef(null);
  const [picked, setPicked] = useState(null);
  const [state, setState] = useState('loading');
  // Rebuild only when what is drawn changes.
  const signature = JSON.stringify(data);

  useEffect(() => {
    let off = false;
    const el = canvas.current;
    setPicked(null);
    import('../lib/scene3d')
      .then(({ mountScene }) => {
        if (off) return;
        const onAnchor = (x, y) => {
          const t = tag.current;
          if (!t) return;
          const half = t.offsetWidth / 2;
          const left = Math.max(6, Math.min(el.clientWidth - half * 2 - 6, x - half));
          t.style.transform = `translate(${left}px, 10px)`;
          // The leader line runs from the card down to the object.
          t.style.setProperty('--x', `${Math.max(12, Math.min(half * 2 - 12, x - left))}px`);
          t.style.setProperty('--len', `${Math.max(0, y - 10 - t.offsetHeight)}px`);
        };
        scene.current = mountScene(el, { variant, data: JSON.parse(signature), onPick: setPicked, onAnchor, stopped: () => covered(el) });
        setState('ready');
      })
      .catch(() => !off && setState('failed'));
    return () => {
      off = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [variant, signature]);

  useEffect(() => scene.current?.setBusy(busy), [busy, state]);

  if (state === 'failed') return null;
  return (
    <div className={`s3d s3d--${variant} is-${state}`}>
      <div className="s3d-view">
        <canvas ref={canvas} role="img" aria-label={hint} />
        <div className={`s3d-tag ${picked ? 'is-on' : ''}`} ref={tag} aria-live="polite">
          {picked && (
            <>
              <span>{picked.label}</span>
              <b className="num">{hide ? '••••' : picked.text}</b>
              {picked.share > 0 && <i style={{ '--share': `${Math.round(picked.share * 100)}%` }}><em>{Math.round(picked.share * 100)}%</em></i>}
            </>
          )}
        </div>
      </div>
      <p className="s3d-read">{hint}</p>
    </div>
  );
}
