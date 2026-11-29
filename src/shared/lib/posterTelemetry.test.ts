import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('batches outcomes by provider without sending poster URLs', async () => {
  vi.useFakeTimers();
  const fetch = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', fetch);
  const { reportPosterLoad } = await import('./posterTelemetry');
  reportPosterLoad(
    'https://image.tmdb.org/t/p/w500/private-title.jpg',
    'failed',
  );
  reportPosterLoad(
    'https://image.tmdb.org/t/p/w500/another-title.jpg',
    'loaded',
  );
  reportPosterLoad('https://media.notrecinema.ru/private-family.jpg', 'loaded');
  await vi.advanceTimersByTimeAsync(3000);
  expect(fetch).toHaveBeenCalledTimes(1);
  const body = fetch.mock.calls[0][1].body as string;
  expect(JSON.parse(body)).toEqual([
    { provider: 'tmdb', loaded: 1, failed: 1 },
    { provider: 'storage', loaded: 1, failed: 0 },
  ]);
  expect(body).not.toContain('private');
  expect(body).not.toContain('https://');
});

it('limits reports and tolerates a failed telemetry request', async () => {
  vi.useFakeTimers();
  const fetch = vi.fn().mockRejectedValue(new Error('offline'));
  vi.stubGlobal('fetch', fetch);
  const { reportPosterLoad } = await import('./posterTelemetry');
  for (let index = 0; index < 1000; index++)
    reportPosterLoad('/poster.png', 'failed');
  await vi.advanceTimersByTimeAsync(3000);
  expect(JSON.parse(fetch.mock.calls[0][1].body as string)).toEqual([
    { provider: 'local', loaded: 0, failed: 60 },
  ]);
});
