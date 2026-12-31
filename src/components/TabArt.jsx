import { useState } from 'react';
import { cityFor } from '../lib/cities.js';
import { useSceneInput } from '../lib/sceneData';
import { skinFor } from '../lib/skins';
import { useStore } from '../lib/store';
import ArtScene from './ArtScene';
import CyberOwl from './CyberOwl';
import LevelBar from './LevelBar';

/** The pictures of the city design in use. */
export function useCity() {
  const { settings } = useStore();
  return cityFor(settings, skinFor(settings).id);
}

// The three coin stacks, tallest first, so the richest wallet gets the tallest one.
const STACKS = [
  { x: 44.1, y: 40.3, box: [38, 40, 13, 12] },
  { x: 51.2, y: 52.3, box: [45, 52, 13, 19] },
  { x: 35.3, y: 52.6, box: [29, 52, 13, 19] },
];

/** Wallets: the open vault is everything, each coin stack one of the largest wallets. */
export function VaultArt({ game = false }) {
  const { data, hide } = useSceneInput('vault');
  const { art } = useCity();
  const spots = [{ x: 57, y: 8.1, box: [26, 2, 57, 38], id: 'core', info: data.core }, ...data.wallets.slice(0, STACKS.length).map((w, i) => ({ ...STACKS[i], id: w.id, info: w }))];
  const [stack, setStack] = useState(0);
  return (
    <>
      {game && <LevelBar track="vault" />}
      <ArtScene art={art.vault} spots={spots} hide={hide} lift fx="vault" hint="แตะกองเหรียญเพื่อดูแต่ละกระเป๋า" onPick={setStack}>
        {hide && (
          <span className="vx-lock" aria-hidden="true">
            <i>🔒</i>
          </span>
        )}
        {spots[stack] && stack > 0 && (
          <img
            key={stack}
            className="vx-bounce"
            src={art.vault.src}
            alt=""
            aria-hidden="true"
            style={{ clipPath: `inset(${spots[stack].box[1]}% ${100 - spots[stack].box[0] - spots[stack].box[2]}% ${100 - spots[stack].box[1] - spots[stack].box[3]}% ${spots[stack].box[0]}% round 40%)` }}
          />
        )}
      </ArtScene>
    </>
  );
}

/** Goals: the jar holds what is saved, the flag is what it has to reach. */
export function GoalArt({ game = false }) {
  const { data, hide } = useSceneInput('crystal');
  const { art } = useCity();
  const spots = [
    { x: 73.9, y: 15.7, box: [57, 15, 33, 48], id: 'core', info: data.core },
    { x: 41.2, y: 1.8, box: [38, 0, 21, 22], id: 'target', info: data.target },
  ];
  return (
    <>
      {game && <LevelBar track="summit" />}
      <ArtScene art={art.goal} spots={spots} hide={hide} lift fx="goal" hint="แตะโหลหรือธงเพื่อดูยอด">
        {/* Gold light in the jar stands as high as the share saved so far. */}
        {!hide && data.pct > 0 && (
          <>
            <span className="gx-jar" aria-hidden="true">
              <i style={{ transform: `scaleY(${Math.max(0.06, data.pct)})` }} />
            </span>
            <span className="gx-level" aria-hidden="true" style={{ top: `${61 - 32 * Math.max(0.06, data.pct)}%` }} />
          </>
        )}
        <img className="gx-flag" src="/assets/ui/v45/flag.webp" alt="" aria-hidden="true" />
      </ArtScene>
    </>
  );
}

/** AI CFO: the sphere and what it reads. */
export function AiArt({ busy = false, game = false }) {
  const { data, hide } = useSceneInput('orb');
  const { art } = useCity();
  const spots = [
    { x: 49.8, y: 1, box: [30, 0, 39, 45], id: 'core', info: data.core },
    { x: 13, y: 58, box: [7, 57, 12, 16], id: 'wallets', info: data.wallets },
    { x: 86.5, y: 57.6, box: [80, 56, 12, 16], id: 'goals', info: data.goals },
  ];
  return (
    <>
      {game && <LevelBar track="core" />}
      <ArtScene art={art.ai} spots={spots} hide={hide} lift busy={busy} fx="ai" hint={busy ? 'กำลังคิด...' : 'แตะลูกแก้วหรือกล่องข้อมูล'}>
        <span className="ax-ring ax-ring--a" aria-hidden="true">
          <i />
        </span>
        <span className="ax-ring ax-ring--b" aria-hidden="true">
          <i />
        </span>
        {busy && (
          <span className="ax-bars" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <i key={i} style={{ '--i': i }} />
            ))}
          </span>
        )}
      </ArtScene>
      <CyberOwl busy={busy} />
    </>
  );
}

/** Overview and account: the bank is today's figure, each tower a spending category. */
export function CityArt() {
  const { data, hide } = useSceneInput('city');
  const { art, bank, towers: places } = useCity();
  const towers = (data.towers || []).slice(0, places.length);
  const spots = [{ ...bank, id: 'core', info: data.core }, ...towers.map((info, i) => ({ ...places[i], id: info.id, info }))];
  return <ArtScene art={art.city} spots={spots} start={towers.length ? 1 : 0} hide={hide} fx="city" focus hint="แตะตึกเพื่อดูรายจ่ายแต่ละหมวด" />;
}
