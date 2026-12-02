const TOKEN_KEY = 'pf.appToken';

const capacitor = () => window.Capacitor;
export const isDesktop = () => window.pratofeitoDesktop?.isDesktop === true;
export const isNative = () => !!capacitor()?.isNativePlatform?.() || isDesktop();
export const plugin = (name) => capacitor()?.Plugins?.[name] ?? null;

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export function paintStatusBar(theme) {
  const bar = plugin('StatusBar');
  if (!bar) return;
  bar.setBackgroundColor?.({ color: theme === 'dark' ? '#16224a' : '#2348c9' }).catch(() => {});
  bar.setStyle?.({ style: 'DARK' }).catch(() => {});
}

function filenameFrom(res, fallback) {
  const match = /filename="?([^";]+)"?/i.exec(res.headers.get('content-disposition') ?? '');
  return (match?.[1] ?? fallback).replace(/[^\w.-]/g, '_');
}

async function toBase64(blob) {
  const buffer = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < buffer.length; i += 0x8000) binary += String.fromCharCode(...buffer.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function downloadInApp(url, fetchFile) {
  const res = await fetchFile(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const name = filenameFrom(res, 'pratofeito.txt');
  if (isDesktop()) {
    const href = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 60_000);
    return;
  }
  const data = await toBase64(await res.blob());
  const fs = plugin('Filesystem');
  const share = plugin('Share');
  if (!fs || !share) throw new Error('PLUGINS_MISSING');
  const saved = await fs.writeFile({ path: name, data, directory: 'CACHE' });
  await share.share({ title: name, files: [saved.uri] });
}
