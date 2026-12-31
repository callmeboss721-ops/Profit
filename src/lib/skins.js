/*
 * App styles. Each one sits on a light or dark base theme, so picking a style also
 * sets the theme. `bar` is the browser bar colour; `swatch` draws the preview tile.
 * A style whose base differs from the current theme is not applied, so the plain
 * light/dark switches keep working.
 */
export const SKINS = [
  { id: '', theme: 'slate', name: 'รัตติกาล', note: 'กรมท่า แสงฟ้า', bar: '#061020', swatch: ['#0a1426', '#3fe0ff', '#e9c65a'] },
  { id: 'neon', theme: 'slate', name: 'ไซเบอร์นีออน', note: 'ดำ ชมพู ฟ้า มุมคม', bar: '#07010f', swatch: ['#07010f', '#ff2bd6', '#00f0ff'] },
  { id: 'royal', theme: 'slate', name: 'ทองรอยัล', note: 'หินอ่อนดำ กรอบทอง', bar: '#0d0a05', swatch: ['#0d0a05', '#e9c65a', '#8a6a1f'] },
  { id: 'sakura', theme: 'slate', name: 'ซากุระ', note: 'พลัม ชมพู โค้งมน', bar: '#1e0b1a', swatch: ['#2a0f24', '#ff8fbf', '#ffd1e3'] },
  { id: 'mono', theme: 'slate', name: 'มินิมอลดำ', note: 'ดำสนิท ไม่มีเอฟเฟกต์ ประหยัดแบต', bar: '#000000', swatch: ['#000000', '#f4f4f5', '#71717a'] },
  { id: '', theme: 'daylight', name: 'กระดาษธนบัตร', note: 'สว่าง ฟ้าอ่อน', bar: '#EAF0F6', swatch: ['#eaf0f6', '#0a7c98', '#a87c14'] },
  { id: 'paper', theme: 'daylight', name: 'ขาวคลีน', note: 'ขาว เส้นบาง เรียบ', bar: '#ffffff', swatch: ['#ffffff', '#111827', '#9ca3af'] },
  { id: 'candy', theme: 'daylight', name: 'พาสเทล', note: 'สีลูกกวาด ปุ่มนุ่ม', bar: '#fdeef6', swatch: ['#fdeef6', '#c04fa0', '#4bb8d8'] },
];

export const skinFor = (settings) => {
  const theme = settings?.theme === 'daylight' ? 'daylight' : 'slate';
  return SKINS.find((s) => s.theme === theme && s.id === (settings?.skin || '')) || SKINS.find((s) => s.theme === theme);
};
