import { CityArt } from './TabArt';
import LevelBar from './LevelBar';
import LivingScene from './LivingScene';
import { LivingIslandOverlay } from './LivingIsland';
import LivingIslandEffects from './LivingIslandEffects';

/** The overview's centrepiece: this month's money as a city, with today's figure under it. */
export default function CityHero({ amount, total, hide, data, go, effects = true }) {
  const blur = `v17-blur ${hide ? 'is-hidden' : ''}`;
  return (
    <div className="city">
      <LevelBar track="city" />
      <LivingScene
        imageSrc="/assets/ui/v51/gold-city.webp"
        videoSrc="/assets/ui/city/city-loop.webm"
        videoSrcMp4="/assets/ui/city/city-loop.mp4"
        poster="/assets/ui/city/city-poster.webp"
        alt="OS EMPIRE Living Island"
        className="w-full"
      >
        {effects && <LivingIslandEffects imageSrc="/assets/ui/v51/gold-city.webp" />}
        <div className="absolute inset-0 z-[1]">
          <LivingIslandOverlay data={data} go={go} city />
        </div>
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
