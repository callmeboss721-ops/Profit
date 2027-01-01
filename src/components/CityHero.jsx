import { lazy, Suspense } from 'react';
import { CityArt } from './TabArt';
import LevelBar from './LevelBar';
import LivingScene from './LivingScene';
import { LivingIslandOverlay } from './LivingIsland';

const IsoHeroLayer = lazy(() => import('./isometric/IsoHeroLayer'));

/** The overview's centrepiece: this month's money as a city, with today's figure under it. */
export default function CityHero({ amount, total, hide, data, go }) {
  const blur = `v17-blur ${hide ? 'is-hidden' : ''}`;
  return (
    <div className="city">
      <LevelBar track="city" />
      <LivingScene imageSrc="/assets/ui/v51/gold-city.webp" alt="OS EMPIRE Living Island" className="w-full">
        <Suspense fallback={null}>
          <IsoHeroLayer scene="city" zoom={40} />
        </Suspense>
        <LivingIslandOverlay data={data} go={go} city />
      </LivingScene>
      <div className="emp-plaque">
        <span className="emp-plaque-label">ใช้ได้วันนี้</span>
        <span className={`emp-figure ${blur}`} style={{ '--n': Math.max(7, amount.length) }} aria-hidden={hide || undefined}>
          <b>{amount}</b>
        </span>
        <span className="emp-plaque-sub">
          จาก <span className={blur} aria-hidden={hide || undefined}>{total}</span>
        </span>
      </div>
    </div>
  );
}
