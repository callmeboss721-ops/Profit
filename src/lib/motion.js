// Shared motion timings. Only transform and opacity move, so scrolling stays smooth.
export const SPRING = { type: 'spring', stiffness: 360, damping: 36, mass: 0.8 };
export const TAB_SPRING = { type: 'spring', stiffness: 340, damping: 28 };
export const PAGE_IN = { initial: { x: '100%' }, animate: { x: 0 }, transition: SPRING };
// The way out is short so the page underneath answers the next tap at once.
export const PAGE_OUT = { x: '100%', pointerEvents: 'none', transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } };
