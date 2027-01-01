// Inlined into index.html: select themed artwork and track actual startup progress.
(() => {
  const boot = document.getElementById('boot');
  if (!boot) return;
  boot.dataset.startedAt = String(performance.now());
  const screen = boot.querySelector('.empire-loading');
  const bar = boot.querySelector('[role="progressbar"]');
  const fill = boot.querySelector('.empire-loading__fill');
  const images = Array.from(boot.querySelectorAll('img'));
  const settled = new Set();
  let mounted = false;
  let ready = false;
  let previous = 0;
  const update = () => {
    previous = ready ? 100 : Math.max(previous, (mounted ? 20 : 0) + Math.round(60 * settled.size / Math.max(1, images.length)));
    bar.setAttribute('aria-valuenow', String(previous));
    fill.style.width = previous + '%';
  };
  const setTheme = (theme) => {
    theme = theme === 'day' ? 'day' : 'night';
    screen.dataset.loadingTheme = theme;
    document.documentElement.dataset.bootTheme = theme;
    images.forEach((img) => {
      const next = img.getAttribute(theme === 'day' ? 'data-day' : 'data-night');
      if (next && img.getAttribute('src') !== next) img.setAttribute('src', next);
    });
  };
  images.forEach((img, index) => {
    const finish = () => { settled.add(index); update(); };
    img.addEventListener('load', finish);
    img.addEventListener('error', finish);
  });
  setTheme(document.documentElement.dataset.bootTheme);
  images.forEach((img, index) => {
    if (img.complete && img.currentSrc) settled.add(index);
  });
  boot.addEventListener('empire-loading', (event) => {
    mounted = true;
    ready = ready || Boolean(event.detail && event.detail.ready);
    if (event.detail && event.detail.theme && event.detail.theme !== screen.dataset.loadingTheme) {
      setTheme(event.detail.theme);
    }
    update();
  });
  update();
})();
