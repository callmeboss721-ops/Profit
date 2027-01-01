// Inlined into index.html: progress reflects loaded startup images and app readiness.
(() => {
  const boot = document.getElementById('boot');
  if (!boot) return;
  boot.dataset.startedAt = String(performance.now());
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
  images.forEach((img, index) => {
    const finish = () => { settled.add(index); update(); };
    if (img.complete && img.currentSrc) settled.add(index);
    else {
      img.addEventListener('load', finish, { once: true });
      img.addEventListener('error', finish, { once: true });
    }
  });
  boot.addEventListener('empire-loading', (event) => {
    mounted = true;
    ready = ready || Boolean(event.detail && event.detail.ready);
    update();
  });
  update();
})();
