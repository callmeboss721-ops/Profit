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
        scene.current = mountScene(el, { variant, data: JSON.parse(signature), onPick: setPicked, stopped: () => covered(el) });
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
      <canvas ref={canvas} role="img" aria-label={hint} />
      <p className={`s3d-read ${picked ? 'is-picked' : ''}`} aria-live="polite">
        {picked ? (
          <>
            <span>{picked.label}</span>
            <b className="num">{hide ? '••••' : picked.text}</b>
          </>
        ) : hint}
      </p>
    </div>
  );
}
