import http from 'node:http';

const family = {
  id: 'ui-family',
  name: 'Киноклуб',
  inviteCode: 'UITEST',
  ownerId: 'ui-user',
  role: 'owner',
  joinedAt: '2026-01-01',
};
const events = new Map();
const server = http.createServer(async (request, response) => {
  response.setHeader('Content-Type', 'application/json');
  response.setHeader('Cache-Control', 'no-store');
  const url = new URL(request.url, 'http://localhost');
  const cookie = request.headers.cookie ?? '';
  const scenario = /ui-scenario=([^;]+)/.exec(cookie)?.[1] ?? 'default';
  const session = /ui-session=([^;]+)/.exec(cookie)?.[1];
  const send = (body, status = 200) => {
    response.statusCode = status;
    response.end(JSON.stringify(body));
  };
  if (url.pathname === '/healthz') return send({ status: 'ok' });
  if (!session) return send({ error: 'Не авторизован' }, 401);
  if (url.pathname.endsWith('/users/me'))
    return send({
      id: 'ui-user',
      email: 'ui@example.com',
      displayName: 'Киноман',
      emailVerified: true,
    });
  if (url.pathname === '/api/v1/families') return send([family]);
  if (url.pathname.endsWith('/series'))
    return send(
      scenario === 'empty'
        ? []
        : [
            {
              id: 'ui-series',
              familyId: family.id,
              title: 'Тестовый фильм',
              genres: ['Фантастика', 'Драма', 'Приключения'],
              year: 2026,
              imageUrl: '/icons/android-chrome-192x192.png',
              mediaType: 'movie',
              status: 'to-watch',
            },
          ],
    );
  if (url.pathname.endsWith('/stats'))
    return send({
      totalHoursWatched: 0,
      totalWatchedSeries: 0,
      byMonth: [],
      topGenres: [],
    });
  if (url.pathname.endsWith('/members'))
    return send([
      {
        userId: 'ui-user',
        email: 'ui@example.com',
        displayName: 'Киноман',
        role: 'owner',
        joinedAt: '2026-01-01',
      },
    ]);
  if (url.pathname === '/api/v1/series/ui-series')
    return send({
      id: 'ui-series',
      familyId: family.id,
      title: 'Тестовый фильм',
      genres: [],
      year: 2026,
      mediaType: 'movie',
      status: 'to-watch',
    });
  if (url.pathname.endsWith('/2fa/status'))
    return send({ enabled: false, backupCodesRemaining: 0 });
  if (url.pathname.endsWith('/notification-preferences'))
    return send({ preferences: [] });
  if (url.pathname.endsWith('/sessions')) return send({ sessions: [] });
  if (url.pathname.endsWith('/events')) {
    if (request.method === 'POST') {
      let body = '';
      for await (const chunk of request) body += chunk;
      const input = JSON.parse(body);
      events.set(session, [
        ...(events.get(session) ?? []),
        { ...input, id: 'ui-event', createdBy: 'ui-user', rsvps: [] },
      ]);
      return send({ success: true });
    }
    return send(events.get(session) ?? []);
  }
  if (url.pathname.endsWith('/activity') || url.pathname.endsWith('/history'))
    return send({ entries: [], hasMore: false });
  if (url.pathname.endsWith('/achievements'))
    return send({
      totalWatchedCount: 1,
      totalHoursWatched: 2,
      currentStreakWeeks: 0,
      achievements: [],
    });
  if (url.pathname.includes('/export/data')) return send({ series: [] });
  send([]);
});
server.listen(Number(process.env.UI_API_PORT ?? 18481), '127.0.0.1');
