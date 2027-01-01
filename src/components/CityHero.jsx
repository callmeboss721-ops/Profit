import { useState } from 'react';
import { CityArt } from './TabArt';
import { useStore } from '../lib/store';
import { skinFor } from '../lib/skins';
import EmpireBaseIsland, { empireBaseImage } from './EmpireBaseIsland';
import LevelBar from './LevelBar';
import LivingScene from './LivingScene';
import { LivingIslandOverlay } from './LivingIsland';
import LivingIslandEffects from './LivingIslandEffects';
import ZoneLabels from './fx/ZoneLabels';
import LevelUpFx from './fx/LevelUpFx';
import TiltCard from './fx/TiltCard';

/** The overview's centrepiece: this month's money as a city, with today's figure under it. */
export default function CityHero({ amount, total, hide, data, go, effects = true }) {
  const { activeTx, settings } = useStore();
  const day = skinFor(settings).theme === 'daylight';
  const island = empireBaseImage(activeTx.length, day);
  const [failedSrc, setFailedSrc] = useState(null);
  const useEmpireBase = failedSrc !== island.src;
  const blur = `v17-blur ${hide ? 'is-hidden' : ''}`;
  return (
    <div className="city">
      <TiltCard className="fx-tilt--level">
        <LevelBar track="city" />
      </TiltCard>
      <LivingScene
        imageSrc="/assets/ui/v51/gold-city.webp"
        videoSrc="/assets/ui/city/city-loop.webm"
        videoSrcMp4="/assets/ui/city/city-loop.mp4"
        poster="/assets/ui/city/city-poster.webp"
        alt="OS EMPIRE Living Island"
        className={useEmpireBase ? 'w-full empire-base-scene' : 'w-full'}
        day={useEmpireBase ? day : undefined}
        islandLevel={useEmpireBase ? island.level : undefined}
        baseLayer={useEmpireBase ? (
          <EmpireBaseIsland
            src={island.src}
            alt={`OS EMPIRE Living Island · Lv.${island.level}`}
            onInitialError={(src) => { if (src === island.src) setFailedSrc(src); }}
          />
        ) : undefined}
      >
        {effects && <LivingIslandEffects imageSrc={useEmpireBase ? island.src : '/assets/ui/v51/gold-city.webp'} />}
        <div className="absolute inset-0 z-[1]">
          <LivingIslandOverlay data={data} go={go} city empireBase={useEmpireBase} />
        </div>
        {useEmpireBase && <ZoneLabels go={go} />}
        {useEmpireBase && <LevelUpFx />}
      </LivingScene>
      <TiltCard className="fx-tilt--plaque">
      <div className="emp-plaque">
        <span className="emp-plaque-label">ใช้ได้วันนี้</span>
        <span className={`emp-figure ${blur}`} style={{ '--n': Math.max(7, amount.length) }} aria-hidden={hide || undefined}>
          <b>{amount}</b>
        </span>
        <span className="emp-plaque-sub">
          จาก <span className={blur} aria-hidden={hide || undefined}>{total}</span>
        </span>
      </div>
      </TiltCard>
    </div>
  );
}
