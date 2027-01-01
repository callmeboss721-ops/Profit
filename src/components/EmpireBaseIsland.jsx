import { useEffect, useRef, useState } from 'react';
import { levelOf } from '../lib/levels';
import './EmpireBaseIsland.css';

const version = __EMPIRE_BASE_ASSET_VERSION__;

// CityHero's existing LevelBar has nine levels; levels 4 and above use the final island.
export function empireBaseImage(transactionCount, day) {
  const level = Math.min(4, levelOf('city', transactionCount).level);
  return {
    level,
    src: `/assets/ui/empire-base/lv${level}-${day ? 'day' : 'night'}.webp?v=${version}`,
  };
}

export default function EmpireBaseIsland({ src, alt, onInitialError }) {
  const [layers, setLayers] = useState([{ src, id: 0 }]);
  const errorRef = useRef(onInitialError);
  errorRef.current = onInitialError;

  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      setLayers((prev) => {
        const current = prev[prev.length - 1];
        if (current.src === src) return prev;
        return [current, { src, id: current.id + 1 }];
      });
    };
    image.onerror = () => {
      if (!cancelled) errorRef.current?.(src);
    };
    image.src = src;
    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);

  useEffect(() => {
    if (layers.length < 2) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setLayers((prev) => prev.slice(-1)), reduced ? 0 : 450);
    return () => window.clearTimeout(timer);
  }, [layers]);

  return (
    <div className="empire-base-island">
      {layers.map((layer, index) => {
        const current = index === layers.length - 1;
        return (
          <img
            key={layer.id}
            src={layer.src}
            alt={current ? alt : ''}
            aria-hidden={current ? undefined : true}
            width="780"
            height="780"
            draggable={false}
            decoding="async"
            className={current && layer.id > 0 ? 'empire-base-island__enter' : undefined}
            onError={() => onInitialError?.(layer.src)}
          />
        );
      })}
    </div>
  );
}
