/*
 * City designs: which pictures stand on the main tabs and page islands. Recoloured
 * sets share the shape of the first one, so every tap spot fits them all. The others
 * have their own overview picture and spots.
 */
const V51 = '/assets/ui/v51';
// `live` is a looping film of the same picture, laid over the still.
const BASE = {
  city: { src: '/assets/ui/v42/city.webp', live: '/assets/ui/v53/city.mp4', width: 1110, height: 1025 },
  vault: { src: '/assets/ui/v43/vault.webp', width: 1000, height: 880 },
  goal: { src: '/assets/ui/v45/goal.webp', width: 1000, height: 1017 },
  ai: { src: '/assets/ui/v43/ai.webp', width: 1000, height: 871 },
  plinth: { src: '/assets/ui/v41/plinth.webp' },
};
const recolour = (id) => Object.fromEntries(Object.entries(BASE).map(([k, a]) => [k, { ...a, live: undefined, src: `${V51}/${id}-${k}.webp` }]));

/*
 * Where each building stands in the city picture, as % of its width and height: the top
 * of the roof (where the label points) and the box that answers a tap. Tallest first,
 * so the biggest spending category gets the tallest tower.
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
const GARDEN = {
  city: { src: `${V51}/garden-city.webp`, width: 901, height: 654 },
  bank: { x: 72.5, y: 24, box: [60, 23, 25, 33] },
  towers: [
    { x: 25, y: 14, box: [20.5, 14, 9.5, 37] },
    { x: 49.5, y: 3, box: [46, 2, 8, 28] },
    { x: 90, y: 32, box: [86, 31, 8.5, 27] },
    { x: 57.5, y: 12.5, box: [54, 11, 7.5, 21] },
    { x: 42, y: 10, box: [38.5, 9, 7, 25] },
    { x: 10, y: 37, box: [6, 36, 8.5, 23] },
  ],
};

// Whole other worlds. Each has its own overview picture and spots, and borrows the
// recoloured set that suits it on the other tabs.
const V52 = '/assets/ui/v52';
const world = (id, width, height, rest) => ({ ...rest, city: { src: `${V52}/${id}.webp`, width, height } });
const WORLDS = {
  kingdom: {
    bank: { x: 50.2, y: 20, box: [40, 20, 21, 48] },
    towers: [
      { x: 48.7, y: 3, box: [43, 1, 11, 19] },
      { x: 75, y: 17, box: [70, 16, 10, 44] },
      { x: 27, y: 17, box: [22, 16, 10, 44] },
      { x: 18.7, y: 34, box: [14, 32, 10, 38] },
      { x: 83.7, y: 41, box: [79, 40, 10, 31] },
      { x: 34.5, y: 43, box: [30, 41, 8.5, 27] },
    ],
  },
  castle: {
    bank: { x: 50, y: 56, box: [41, 43, 18, 31] },
    towers: [
      { x: 49, y: 7, box: [41.5, 2, 15, 40] },
      { x: 72.7, y: 18, box: [67, 15, 11, 40] },
      { x: 28.5, y: 23, box: [23, 21, 11, 32] },
      { x: 58, y: 30, box: [53, 28, 10.5, 27] },
      { x: 83.3, y: 39, box: [78, 37, 10.5, 31] },
      { x: 16.6, y: 38, box: [11.5, 36, 10.5, 32] },
    ],
  },
  home: {
    bank: { x: 47, y: 21, box: [30, 19, 43, 39] },
    towers: [
      { x: 77, y: 11, box: [68, 1, 19, 33] },
      { x: 21, y: 14, box: [8, 2, 30, 33] },
      { x: 22.5, y: 37, box: [11, 37, 21, 18] },
      { x: 84, y: 37, box: [75, 36, 20, 17] },
      { x: 27.5, y: 54, box: [16.5, 53, 22, 23] },
      { x: 69, y: 61, box: [58, 60, 21, 20] },
    ],
  },
  magic: {
    bank: { x: 50, y: 31.5, box: [36, 31, 28, 29] },
    towers: [
      { x: 49.5, y: 2, box: [43, 0, 13, 30] },
      { x: 75.5, y: 15, box: [69, 13, 13, 42] },
      { x: 24.7, y: 15, box: [19, 13, 12, 42] },
      { x: 82.5, y: 40, box: [77, 38, 11, 32] },
      { x: 16.5, y: 37, box: [11.5, 35, 11, 35] },
      { x: 35, y: 31, box: [31, 30, 6, 25] },
    ],
  },
};

// The golden sky city.
const V53 = '/assets/ui/v53';
const SKY = {
  city: { src: `${V53}/sky.webp`, width: 1110, height: 1013 },
  bank: { x: 58.3, y: 13, box: [46.7, 13, 22.4, 39] },
  towers: [
    { x: 45.9, y: 0.5, box: [41.3, 0, 9.2, 35] },
    { x: 72.4, y: 11, box: [68.1, 11, 8.8, 25] },
    { x: 19.4, y: 17, box: [14.8, 17, 9.5, 29] },
    { x: 33.9, y: 15, box: [30, 15, 11, 27] },
    { x: 83.2, y: 27.6, box: [79, 27.6, 7.6, 24] },
    { x: 62.9, y: 57, box: [56.7, 56, 12.4, 18] },
  ],
};

const plain = { bank: BANK, towers: TOWERS };
export const CITIES = [
  { id: 'base', name: 'มหานครฟ้า', note: 'ขาว แสงฟ้า ขยับได้', art: BASE, ...plain },
  { id: 'sky', name: 'นครทองลอยฟ้า', note: 'น้ำตก รถไฟ กังหันลม', art: { ...recolour('gold'), city: SKY.city }, thumb: `${V53}/thumb-sky.webp`, bank: SKY.bank, towers: SKY.towers },
  { id: 'kingdom', name: 'อาณาจักร', note: 'พระราชวังโดมทอง', art: world('kingdom', 741, 732, recolour('gold')), thumb: `${V52}/thumb-kingdom.webp`, ...WORLDS.kingdom },
  { id: 'castle', name: 'ปราสาท', note: 'หอคอยหิน คูน้ำ', art: world('castle', 739, 729, BASE), thumb: `${V52}/thumb-castle.webp`, ...WORLDS.castle },
  { id: 'home', name: 'บ้าน', note: 'บ้านอบอุ่น กังหันลม บ้านต้นไม้', art: world('home', 751, 709, recolour('jade')), thumb: `${V52}/thumb-home.webp`, ...WORLDS.home },
  { id: 'magic', name: 'สภาเวทมนตร์', note: 'หอคอยม่วง ลูกแก้วคริสตัล', art: world('magic', 737, 728, recolour('neon')), thumb: `${V52}/thumb-magic.webp`, ...WORLDS.magic },
  { id: 'garden', name: 'เมืองสวน', note: 'สวน น้ำพุ รถไฟฟ้า (หน้าแรก)', art: { ...BASE, city: GARDEN.city }, bank: GARDEN.bank, towers: GARDEN.towers },
  { id: 'neon', name: 'เมืองนีออน', note: 'ม่วง แสงชมพู', art: recolour('neon'), ...plain },
  { id: 'gold', name: 'นครดำทอง', note: 'ดำ แสงทอง', art: recolour('gold'), ...plain },
  { id: 'sakura', name: 'เมืองซากุระ', note: 'ชมพูอ่อน', art: recolour('sakura'), ...plain },
  { id: 'jade', name: 'เมืองหยก', note: 'ขาว แสงเขียว', art: recolour('jade'), ...plain },
];

// The city each app style brings along until the person picks one.
const BY_SKIN = { neon: 'neon', royal: 'gold', sakura: 'sakura', candy: 'sakura' };

/** The city in use. No `city` setting means it follows the app style. */
export const cityFor = (settings, skinId = '') => CITIES.find((c) => c.id === (settings?.city || BY_SKIN[skinId])) || CITIES[0];
export const cityThumb = (id) => CITIES.find((c) => c.id === id)?.thumb || `${V51}/thumb-${id}.webp`;
