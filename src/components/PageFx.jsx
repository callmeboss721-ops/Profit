import { useMemo } from 'react';

// One effect per page: [kind, colour, how many pieces].
const FX = {
  transactions: ['slips', '190, 240, 255', 10],
  appointments: ['petals', '255, 120, 150', 16],
  reportsTab: ['bars', '110, 155, 255', 14],
  reports: ['grid', '130, 170, 255', 7],
  recurring: ['orbits', '70, 225, 165', 4],
  goalsFull: ['stars', '255, 190, 80', 16],
  life: ['bubbles', '140, 215, 255', 14],
  summary: ['embers', '255, 150, 80', 18],
  walletsPage: ['coins', '255, 206, 92', 9],
  categories: ['confetti', '240, 180, 80', 18],
  account: ['aurora', '100, 140, 255', 4],
  security: ['radar', '160, 130, 255', 4],
  trash: ['dust', '170, 185, 205', 20],
  bot: ['planes', '80, 195, 250', 7],
  batch: ['scan', '60, 225, 200', 2],
  vault: ['dials', '255, 206, 92', 4],
};

// The still drawing behind a page, in the same colour as its moving pieces.
const WALL = { transactions: 'lines', appointments: 'dots', reportsTab: 'grid', reports: 'grid', recurring: 'rings', goalsFull: 'waves', life: 'waves', summary: 'lines', walletsPage: 'rings', categories: 'dots', account: 'waves', security: 'rings', trash: 'lines', bot: 'dots', batch: 'grid', vault: 'rings' };

// Fixed scatter, so pieces do not jump on every render.
const rand = (i, k) => (((i + 1) * k * 0.6180339887) % 1);

/** A still layer of moving pieces behind one page. Transform and opacity only; taps pass through. */
export default function PageFx({ page, paused = false }) {
  const spec = FX[page];
  const pieces = useMemo(
    () => Array.from({ length: spec?.[2] || 0 }, (_, i) => ({
      '--i': i,
      '--x': rand(i, 1).toFixed(3),
      '--y': rand(i, 7).toFixed(3),
      '--r': rand(i, 13).toFixed(3),
      '--s': rand(i, 29).toFixed(3),
    })),
    [spec],
  );
  if (!spec) return null;
  return (
    <>
    <span key={`wall-${page}`} className={`pw pw-${WALL[page] || 'dots'}`} style={{ '--c': spec[1] }} aria-hidden="true" />
    <span key={page} className={`fx fx-${spec[0]} ${paused ? 'is-paused' : ''}`} style={{ '--c': spec[1] }} aria-hidden="true">
      {pieces.map((style, i) => <i key={i} style={style} />)}
    </span>
    </>
  );
}
