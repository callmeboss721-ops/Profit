// Runs in <head> before the prerendered loading screen, using the app's saved theme.
(() => {
  const parse = (key) => {
    try { return JSON.parse(window.localStorage.getItem(key) || 'null'); }
    catch { return null; }
  };
  let theme;
  try {
    let telegramId;
    try {
      let init = new URLSearchParams(window.location.hash.slice(1)).get('tgWebAppData');
      if (!init) {
        const params = JSON.parse(window.sessionStorage.getItem('__telegram__initParams') || 'null');
        if (params && typeof params.tgWebAppData === 'string') init = params.tgWebAppData;
      }
      if (init) {
        const user = JSON.parse(new URLSearchParams(init).get('user') || 'null');
        telegramId = user && user.id;
      }
    } catch { /* Not opened from Telegram. */ }

    const cached = window.localStorage.getItem('os_empire_loading_theme');
    const local = parse('ce_money_tracker_standalone_v4');
    const telegram = telegramId ? parse('ce_money_tracker_tg_' + telegramId + '_v4') : null;

    if (telegram && telegram.settings && telegram.settings.theme) theme = telegram.settings.theme;
    else if (cached === 'daylight' || cached === 'slate') theme = cached;
    else if (local && local.settings && local.settings.theme) theme = local.settings.theme;
    else {
      const mirrors = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && (key.startsWith('ce_settings_mirror_') || /^ce_money_tracker_tg_.*_v4$/.test(key))) {
          const value = parse(key);
          const candidate = key.startsWith('ce_settings_mirror_') ? value && value.theme : value && value.settings && value.settings.theme;
          if (candidate) mirrors.push(candidate);
        }
      }
      if (mirrors.length === 1) theme = mirrors[0];
    }
  } catch { /* Default to night when storage is unavailable. */ }
  document.documentElement.dataset.bootTheme = theme === 'daylight' ? 'day' : 'night';
})();
