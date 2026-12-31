import { useSceneInput } from '../lib/sceneData';
import ArtScene from './ArtScene';
import LevelBar from './LevelBar';

const CITY = { src: '/assets/ui/v42/city.webp', width: 1110, height: 1025 };
const VAULT = { src: '/assets/ui/v43/vault.webp', width: 1000, height: 880 };
const GOAL = { src: '/assets/ui/v43/goal.webp', width: 1000, height: 1017 };
const AI = { src: '/assets/ui/v43/ai.webp', width: 1000, height: 871 };

/*
 * Where each building stands in the picture, as % of its width and height: the top of
 * the roof (where the label points) and the box that answers a tap. Tallest first, so
 * the biggest spending category gets the tallest tower.
 */
const TOWERS = [
  { x: 54.3, y: 9, box: [47, 9, 15, 38] },
  { x: 72.2, y: 23.5, box: [66.5, 23, 12, 36] },
  { x: 36.8, y: 23, box: [31, 22, 14, 29] },
  { x: 27, y: 33, box: [20, 33, 14, 25] },
  { x: 81.8, y: 40.5, box: [76, 40, 12, 26] },
  { x: 17.5, y: 47, box: [12, 47, 12, 22] },
];
const BANK = { x: 53.7, y: 36, box: [41, 36, 28, 37] };

// The three coin stacks, tallest first, so the richest wallet gets the tallest one.
const STACKS = [
  { x: 44.1, y: 40.3, box: [38, 40, 13, 12] },
  { x: 51.2, y: 52.3, box: [45, 52, 13, 19] },
  { x: 35.3, y: 52.6, box: [29, 52, 13, 19] },
];

/** Wallets: the open vault is everything, each coin stack one of the largest wallets. */
export function VaultArt({ game = false }) {
  const { data, hide } = useSceneInput('vault');
  const spots = [{ x: 57, y: 8.1, box: [26, 2, 57, 38], info: data.core }, ...data.wallets.slice(0, STACKS.length).map((w, i) => ({ ...STACKS[i], info: w }))];
  return (
    <>
      {game && <LevelBar track="vault" />}
      <ArtScene art={VAULT} spots={spots} hide={hide} lift fx="vault" hint="แตะกองเหรียญเพื่อดูแต่ละกระเป๋า" />
    </>
  );
}

/** Goals: the jar holds what is saved, the flag is what it has to reach. */
export function GoalArt({ game = false }) {
  const { data, hide } = useSceneInput('crystal');
  const spots = [
    { x: 73.9, y: 15.7, box: [57, 15, 33, 48], info: data.core },
    { x: 41.2, y: 1.8, box: [38, 0, 21, 22], info: data.target },
  ];
  return (
    <>
      {game && <LevelBar track="summit" />}
      <ArtScene art={GOAL} spots={spots} hide={hide} lift fx="goal" hint="แตะโหลหรือธงเพื่อดูยอด" />
    </>
  );
}

/** AI CFO: the sphere and what it reads. */
export function AiArt({ busy = false, game = false }) {
  const { data, hide } = useSceneInput('orb');
  const spots = [
    { x: 49.8, y: 1, box: [30, 0, 39, 45], info: data.core },
    { x: 13, y: 58, box: [7, 57, 12, 16], info: data.wallets },
    { x: 86.5, y: 57.6, box: [80, 56, 12, 16], info: data.goals },
  ];
  return (
    <>
      {game && <LevelBar track="core" />}
      <ArtScene art={AI} spots={spots} hide={hide} lift busy={busy} fx="ai" hint={busy ? 'กำลังคิด...' : 'แตะลูกแก้วหรือกล่องข้อมูล'} />
    </>
  );
}

/** Overview and account: the bank is today's figure, each tower a spending category. */
export function CityArt() {
  const { data, hide } = useSceneInput('city');
  const towers = (data.towers || []).slice(0, TOWERS.length);
  const spots = [{ ...BANK, info: data.core }, ...towers.map((info, i) => ({ ...TOWERS[i], info }))];
  return <ArtScene art={CITY} spots={spots} start={towers.length ? 1 : 0} hide={hide} fx="city" hint="แตะตึกเพื่อดูรายจ่ายแต่ละหมวด" />;
}
