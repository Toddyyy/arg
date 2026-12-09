import { stages, legacyStageIds } from './stages.mjs';
import { dashboard } from './dashboard.mjs';
const allowedStages = new Set([...stages.map(([id]) => id), ...legacyStageIds]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (data, status = 200, extra = {}) => Response.json(data, { status, headers: { ...headers, ...extra } });
async function authenticated(request, secret) {
  if (!secret) return false;
  const provided = request.headers.get('Authorization') || '';
  if (provided.length > 256) return false;
  const digest = text => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const [a, b] = await Promise.all([digest(provided), digest('Bearer ' + secret)]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/' && request.method === 'GET') {
      return new Response(dashboard, { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
        'Referrer-Policy': 'no-referrer' } });
    }
    if (url.pathname === '/api/stats' && request.method === 'GET') {
      if (!await authenticated(request, env.ADMIN_TOKEN)) return json({ error: '查看口令不正确' }, 401);
      try {
        const [total, counts, active] = await Promise.all([
          env.DB.prepare('SELECT COUNT(*) AS count FROM player_activity').first(),
          env.DB.prepare('SELECT stage, COUNT(*) AS count FROM milestones GROUP BY stage').all(),
          env.DB.prepare('SELECT COUNT(CASE WHEN last_seen >= unixepoch() - 3600 THEN 1 END) AS hour, COUNT(CASE WHEN last_seen >= unixepoch() - 86400 THEN 1 END) AS day, COUNT(*) AS week FROM player_activity WHERE last_seen >= unixepoch() - 604800').first()
        ]);
        const map = new Map(counts.results.map(row => [row.stage, row.count]));
        return json({ total: total.count, active, updatedAt: new Date().toISOString(),
          stages: stages.map(([id, label, kind]) => ({ id, label, kind, count: map.get(id) || 0 })) });
      } catch { return json({ error: '暂时无法读取数据，请稍后重试' }, 503); }
    }
    if (url.pathname !== '/collect') return json({ error: 'Not found' }, 404);
    if (request.headers.get('Origin') !== env.GAME_ORIGIN) return json({ error: 'Origin not allowed' }, 403);
    const cors = { 'Access-Control-Allow-Origin': env.GAME_ORIGIN, 'Vary': 'Origin' };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors,
      'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' } });
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, cors);
    try {
      // Limit the actual streamed body, not only the caller-supplied Content-Length.
      const reader = request.body?.getReader();
      if (!reader) return json({ error: 'Invalid body' }, 400, cors);
      const chunks = []; let length = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > 2048) { await reader.cancel(); return json({ error: 'Too large' }, 413, cors); }
        chunks.push(value);
      }
      const body = new Uint8Array(length); let offset = 0;
      for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.length; }
      const data = JSON.parse(new TextDecoder().decode(body));
      if (!data || !uuid.test(data.player) || !Array.isArray(data.stages) ||
          data.stages.length > allowedStages.size || data.stages.some(stage => !allowedStages.has(stage))) {
        return json({ error: 'Invalid event' }, 400, cors);
      }
      await env.DB.batch([env.DB.prepare('INSERT INTO player_activity (player, last_seen) VALUES (?, unixepoch()) ON CONFLICT(player) DO UPDATE SET last_seen = excluded.last_seen').bind(data.player), ...[...new Set(data.stages)].map(stage => env.DB.prepare(
        'INSERT OR IGNORE INTO milestones (player, stage) VALUES (?, ?)').bind(data.player, stage))]);
      return new Response(null, { status: 204, headers: { ...headers, ...cors } });
    } catch { return json({ error: 'Unable to save' }, 503, cors); }
  }
};
