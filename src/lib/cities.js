/*
 * City designs: which pictures stand on the main tabs and page islands. Recoloured
 * sets share the shape of the first one, so every tap spot fits them all. `garden`
 * has its own city and spots, and keeps the first set on the other pages.
 */
const V51 = '/assets/ui/v51';
const BASE = {
  city: { src: '/assets/ui/v42/city.webp', width: 1110, height: 1025 },
  vault: { src: '/assets/ui/v43/vault.webp', width: 1000, height: 880 },
  goal: { src: '/assets/ui/v45/goal.webp', width: 1000, height: 1017 },
  ai: { src: '/assets/ui/v43/ai.webp', width: 1000, height: 871 },
  plinth: { src: '/assets/ui/v41/plinth.webp' },
};
const recolour = (id) => Object.fromEntries(Object.entries(BASE).map(([k, a]) => [k, { ...a, src: `${V51}/${id}-${k}.webp` }]));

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

const plain = { bank: BANK, towers: TOWERS };
export const CITIES = [
  { id: 'base', name: 'มหานครฟ้า', note: 'ขาว แสงฟ้า', art: BASE, ...plain },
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
export const cityThumb = (id) => `${V51}/thumb-${id}.webp`;
