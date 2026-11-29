type Provider = 'storage' | 'kinopoisk' | 'tmdb' | 'omdb' | 'local' | 'other';
type Report = { provider: Provider; loaded: number; failed: number };
const reports = new Map<Provider, Report>();
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

export function posterProvider(source: string): Provider {
  if (source.startsWith('/')) return 'local';
  try {
    const host = new URL(source).hostname;
    if (host === 'media.notrecinema.ru') return 'storage';
    if (host === 'image.tmdb.org') return 'tmdb';
    if (host === 'm.media-amazon.com') return 'omdb';
    if (
      host.endsWith('.svc.cdn.yandex.net') ||
      [
        'image.openmoviedb.com',
        'kinopoiskapiunofficial.tech',
        'st.kp.yandex.net',
      ].includes(host)
    )
      return 'kinopoisk';
  } catch {}
  return 'other';
}

function flush() {
  clearTimeout(timer);
  timer = undefined;
  if (reports.size === 0) return;
  const batch = [...reports.values()];
  reports.clear();
  void fetch('/api/v1/telemetry/posters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(batch),
    keepalive: true,
  }).catch(() => {});
}

export function reportPosterLoad(source: string, result: 'loaded' | 'failed') {
  if (
    typeof globalThis.addEventListener !== 'function' ||
    typeof fetch === 'undefined'
  )
    return;
  const provider = posterProvider(source);
  const report = reports.get(provider) ?? { provider, loaded: 0, failed: 0 };
  if (report.loaded + report.failed < 60) report[result]++;
  reports.set(provider, report);
  if (!listening) {
    globalThis.addEventListener('pagehide', flush);
    listening = true;
  }
  timer ??= setTimeout(flush, 3000);
}
