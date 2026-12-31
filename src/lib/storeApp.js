/** True in the build that goes to Google Play and the App Store (vite build --mode store). */
export const IS_STORE_APP = import.meta.env?.MODE === 'store';

/** Email links must open the website: the phone app has no public address of its own. */
export const WEB_ORIGIN = 'https://profit-gamma.vercel.app';

const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(',')[1]);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });

/** A phone web view cannot download a file, so save it to the cache and open the system share sheet. */
async function shareFile(href, name) {
  const [{ Filesystem, Directory }, { Share }, blob] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
    fetch(href).then((r) => r.blob()),
  ]);
  const { uri } = await Filesystem.writeFile({ path: name, data: await toBase64(blob), directory: Directory.Cache });
  await Share.share({ files: [uri] }).catch(() => {}); // closing the sheet counts as an error
}

export async function shareText(text) {
  const { Share } = await import('@capacitor/share');
  await Share.share({ text }).catch(() => {});
}

export async function initStoreApp() {
  document.addEventListener(
    'click',
    (e) => {
      const a = e.target?.closest?.('a[download]');
      if (!a || !/^(blob|data):/.test(a.href)) return;
      e.preventDefault();
      shareFile(a.href, a.download || 'os-empire.txt').catch(() =>
        window.dispatchEvent(new CustomEvent('ce:storage-full', { detail: { message: 'บันทึกไฟล์ไม่สำเร็จ กรุณาลองใหม่' } })),
      );
    },
    true,
  );

  // Dark clock and battery icons on light styles, light ones on dark styles.
  const { SystemBars, SystemBarsStyle } = await import('@capacitor/core');
  const matchBars = () => SystemBars.setStyle({ style: document.documentElement.dataset.theme === 'daylight' ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {});
  matchBars();
  new MutationObserver(matchBars).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const { App } = await import('@capacitor/app');
  // Android back button: close what is on top, go back to the first tab, then leave the app.
  App.addListener('backButton', () => {
    const top = [...document.querySelectorAll('.legacy-overlay, [role="dialog"]')]
      .sort((x, y) => (Number(getComputedStyle(x).zIndex) || 0) - (Number(getComputedStyle(y).zIndex) || 0))
      .pop();
    if (top?.matches('.legacy-overlay')) top.querySelector('.legacy-bar button').click();
    else if (top || document.querySelector('.v17-dock--open')) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    else {
      const first = document.getElementById('nav-overview');
      if (first && first.getAttribute('aria-current') !== 'page') first.click();
      else App.minimizeApp();
    }
  });
}
