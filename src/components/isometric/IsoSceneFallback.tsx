import type { CSSProperties } from 'react';
import { ISO_COLORS } from './theme';

export type IsoSceneFallbackProps = {
  /** Poster image path (e.g. a still of the old video loop). Optional. */
  poster?: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
};

/** Static fallback shown when WebGL is unavailable or the device opts out. */
export default function IsoSceneFallback({ poster, alt, className, style }: IsoSceneFallbackProps) {
  const box: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    background: `radial-gradient(circle at 50% 45%, #0e2440 0%, ${ISO_COLORS.navy} 70%)`,
    overflow: 'hidden',
    ...style,
  };
  return (
    <div className={className} style={box} role="img" aria-label={alt}>
      {poster ? (
        <img src={poster} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            color: ISO_COLORS.gold,
            fontSize: 13,
            letterSpacing: 2,
            opacity: 0.8,
          }}
        >
          {alt}
        </div>
      )}
    </div>
  );
}
