import { useState, useSyncExternalStore } from 'react';
import { twMerge } from 'tailwind-merge';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

export default function LivingScene({ imageSrc, videoSrc, videoSrcMp4, poster, alt = '', className = '', children, baseLayer, day, islandLevel }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const reducedMotion = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => true);
  const mediaKey = videoSrcMp4 ? JSON.stringify([videoSrc, videoSrcMp4]) : videoSrc;
  const showVideo = Boolean(videoSrc || videoSrcMp4) && failedSrc !== mediaKey && !reducedMotion;
  const mediaClass = 'w-full h-full object-cover';
  const onError = () => setFailedSrc(mediaKey);

  return (
    <div
      className={twMerge('relative bg-[#07111E] h-[280px] md:h-[340px] rounded-2xl overflow-hidden', className)}
      data-day={day}
      data-island-level={islandLevel}
    >
      {baseLayer ? (
        baseLayer
      ) : showVideo ? (
        <video key={mediaKey} autoPlay loop muted playsInline poster={poster} aria-label={alt || undefined} className={mediaClass} onError={(e) => {
          if (videoSrcMp4 && e.target.tagName === 'SOURCE' && e.target.getAttribute('src') !== videoSrcMp4) return;
          onError();
        }}>
          {videoSrcMp4 ? (
            <>
              {videoSrc && <source src={videoSrc} type="video/webm" />}
              <source src={videoSrcMp4} type="video/mp4" onError={onError} />
            </>
          ) : (
            <source src={videoSrc} onError={onError} />
          )}
        </video>
      ) : (
        <img src={imageSrc || poster} alt={alt} className={mediaClass} />
      )}
      {children != null && <div className="absolute inset-0">{children}</div>}
    </div>
  );
}
