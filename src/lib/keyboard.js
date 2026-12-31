/**
 * iOS lays the keyboard over the page instead of shrinking it, which hides the bottom of a sheet.
 * This publishes the covered height as --kb, and ce-v36-forms.css lifts the sheet by that much.
 * Android resizes the page itself (interactive-widget in index.html), so there --kb stays 0.
 */
export function watchKeyboard() {
  const vv = window.visualViewport;
  if (!vv) return;
  const update = () => {
    const covered = vv.scale > 1.01 ? 0 : window.innerHeight - vv.height - vv.offsetTop;
    // Small differences are browser bars, not a keyboard.
    document.documentElement.style.setProperty('--kb', `${covered > 120 ? Math.round(covered) : 0}px`);
  };
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
}
