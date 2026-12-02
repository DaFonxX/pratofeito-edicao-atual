import { initI18n, onLocaleChange, setLocale, t } from './core/i18n.js';
import { initTheme, onThemeChange, resolvedTheme } from './core/theme.js';
import { session } from './core/store.js';
import { defineRoutes, refresh, startRouter } from './core/router.js';
import { renderShell } from './components/shell.js';
import { initPwa } from './core/pwa.js';
import { downloadInApp, isNative, paintStatusBar, plugin } from './core/native.js';
import { fetchWithAuth } from './core/api.js';
import { toast } from './core/ui.js';
import { routes } from './routes.js';

const view = (path) => () => import(path);

function initNative() {
  if (!isNative()) return;
  document.documentElement.classList.add('is-app');
  paintStatusBar(resolvedTheme());
  onThemeChange((theme) => paintStatusBar(theme));
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('a[download]');
    const href = link?.getAttribute('href') ?? '';
    if (!href.startsWith('/api/')) return;
    e.preventDefault();
    downloadInApp(href, fetchWithAuth).catch(() => toast(t('errors.loadText'), { type: 'error' }));
  }, true);
  plugin('App')?.addListener?.('backButton', ({ canGoBack }) => {
    if (canGoBack) history.back();
    else plugin('App').exitApp?.();
  });
}

async function boot() {
  initTheme();
  initNative();
  initPwa();
  await initI18n();
  try {
    await session.load();
    let saved = null;
    try { saved = localStorage.getItem('pf.lang'); } catch { saved = null; }
    if (session.user?.locale && !saved) await setLocale(session.user.locale);
  } catch {
    session.meta = null;
  }
  renderShell();
  defineRoutes(routes(view));
  await startRouter();
  onLocaleChange(() => refresh());
}

boot();
