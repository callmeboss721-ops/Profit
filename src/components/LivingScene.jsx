import { useState, useSyncExternalStore } from 'react';
import { twMerge } from 'tailwind-merge';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

export default function LivingScene({ imageSrc, videoSrc, poster, alt = '', className = '', children }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const reducedMotion = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => true);
  const showVideo = Boolean(videoSrc) && failedSrc !== videoSrc && !reducedMotion;
  const mediaClass = 'w-full h-full object-cover';
  const onError = () => setFailedSrc(videoSrc);

  return (
    <div className={twMerge('relative bg-[#07111E] h-[280px] md:h-[340px] rounded-2xl overflow-hidden', className)}>
      {showVideo ? (
        <video key={videoSrc} autoPlay loop muted playsInline poster={poster} aria-label={alt || undefined} className={mediaClass} onError={onError}>
          <source src={videoSrc} onError={onError} />
        </video>
      ) : (
        <img src={imageSrc || poster} alt={alt} className={mediaClass} />
      )}
      {children != null && <div className="absolute inset-0">{children}</div>}
    </div>
  );
}
