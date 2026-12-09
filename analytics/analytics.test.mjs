import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import worker from './worker.mjs';
import { stages } from './stages.mjs';

function environment() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  function prepare(sql) {
    let args = [];
    return { bind(...values) { args = values; return this; },
      async run() { return db.prepare(sql).run(...args); },
      async first() { return db.prepare(sql).get(...args); },
      async all() { return { results: db.prepare(sql).all(...args) }; } };
  }
  return { DB: { prepare, batch: queries => Promise.all(queries.map(q => q.run())) },
    ADMIN_TOKEN: 'a'.repeat(48), GAME_ORIGIN: 'https://toddyyy.github.io' };
}
const player = '11111111-1111-4111-8111-111111111111';
function collect(env, body, origin = env.GAME_ORIGIN) {
  return worker.fetch(new Request('https://stats.example/collect', { method: 'POST',
    headers: { Origin: origin }, body: JSON.stringify(body) }), env);
}
function stats(env, token = env.ADMIN_TOKEN) {
  return worker.fetch(new Request('https://stats.example/api/stats', {
    headers: { Authorization: 'Bearer ' + token } }), env);
}
test('distinct players and milestones are counted, retries do not inflate totals', async () => {
  const env = environment();
  for (let i = 0; i < 3; i++) assert.equal((await collect(env, { player, stages: ['opening', 'monitor'] })).status, 204);
  assert.equal((await collect(env, { player: '22222222-2222-4222-8222-222222222222', stages: ['opening'] })).status, 204);
  const result = await (await stats(env)).json();
  assert.equal(result.total, 2);
  assert.equal(result.stages.find(s => s.id === 'monitor').count, 1);
  assert.equal(result.stages.find(s => s.id === 'monitor_recent').count, 0);
  assert.equal(result.stages.length, stages.length);
});
test('dashboard data requires the configured secret', async () => {
  const env = environment();
  assert.equal((await stats({ ...env, ADMIN_TOKEN: 'test-pass' }, 'test-pass')).status, 200);
  assert.equal((await stats(env, '')).status, 401);
  assert.equal((await stats(env, 'incorrect')).status, 401);
  assert.equal((await stats({ ...env, ADMIN_TOKEN: '' })).status, 401);
  assert.equal((await stats(env)).headers.get('Cache-Control'), 'no-store');
});
test('reject foreign origins, unknown stages, SQL strings, oversized payloads', async () => {
  const env = environment();
  assert.equal((await collect(env, { player, stages: ['opening'] }, 'https://evil.example')).status, 403);
  for (const body of [{ player, stages: ['invented'] }, { player: "';DROP TABLE milestones;--", stages: ['opening'] }, { player, stages: null }]) {
    assert.equal((await collect(env, body)).status, 400);
  }
  assert.equal((await collect(env, { player, stages: ['opening'], extra: 'x'.repeat(2500) })).status, 413);
  assert.equal((await (await stats(env)).json()).total, 0);
});
function browser({ origin = 'https://toddyyy.github.io', endpoint = true, storage = new Map(), fail = false } = {}) {
  let code = readFileSync(new URL('../assets/arg-progress.js', import.meta.url), 'utf8');
  code = code.replace(/const endpoint = [^;]+;/, "const endpoint = " + JSON.stringify(endpoint ? "https://stats.example" : "") + ";");
  const timers = new Map(), calls = [], listeners = {};
  let serial = 0;
  const context = { location: { origin, pathname: '/arg/', search: '', hash: '' },
    document: { currentScript: { dataset: { page: 'opening' } }, addEventListener(name, fn) { listeners['document:'+name] = fn; } },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,v) },
    crypto, URLSearchParams, setTimeout: f => { timers.set(++serial, f); return serial; },
    clearTimeout: n => timers.delete(n),
    fetch: async (url, options) => { calls.push(JSON.parse(options.body)); return { ok: !fail }; },
    addEventListener: (name, fn) => { listeners[name] = fn; } };
  context.window = context;
  vm.runInNewContext(code, context);
  return { context, calls, storage, listeners, async tick() { const pending = [...timers.values()]; timers.clear(); for (const f of pending) await f(); } };
}
test('client disables collection before deployment, on local files and for excluded tests', async () => {
  for (const options of [{endpoint:false}, {origin:'null'}, {storage:new Map([['arg.analytics.excluded','1']])}]) {
    const b = browser(options);b.context.argProgress('monitor');await b.tick();assert.equal(b.calls.length, 0);
  }
});
test('client sends only identifiers and stages, deduplicates refresh and preserves player across pages', async () => {
  const b = browser();await b.tick();b.context.argProgress('opening');b.context.argProgress('monitor');await b.tick();
  assert.equal(b.calls.length, 2);assert.deepEqual(Object.keys(b.calls[0]), ['player','stages']);
  const next = browser({storage:b.storage});await next.tick();assert.equal(next.calls.length, 1);assert.deepEqual(next.calls[0].stages, []);
  next.context.argProgress('monitor_recent');await next.tick();assert.equal(next.calls[0].player, b.calls[0].player);
});
test('client retains failed submissions for retry on next page', async () => {
  const b = browser({fail:true});await b.tick();
  const next = browser({storage:b.storage});await next.tick();
  assert.deepEqual(next.calls[0].stages, ['opening']);
});

test('dashboard shows only the requested milestones in order while accepting queued legacy events', async () => {
  const expected = ['opening', 'bands', 'rehearsal', 'notice', 'memorial', 'forum',
    'login_zoey', 'login_xuan', 'monitor_outside', 'egg_naiwa', 'egg_jiaoda',
    'lab_unlocked', 'daw_solved', 'monitor', 'monitor_history', 'monitor_recent',
    'equipment_borrowed', 'lab_correspondence', 'lab_meeting', 'library',
    'false_ending', 'false_photo_refresh', 'true_ending', 'true_true_ending', 'final_thanks'];
  const env = environment();
  assert.equal((await collect(env, { player, stages: ['opening_sms', ...expected] })).status, 204);
  assert.equal((await collect(env, { player, stages: expected })).status, 204);
  const result = await (await stats(env)).json();
  assert.deepEqual(result.stages.map(stage => stage.id), expected);
  assert.equal(result.total, 1);
  assert.ok(result.stages.every(stage => stage.count === 1));
});

 test('recent activity counts returning players once without creating milestones', async () => {
  const env = environment();
  await collect(env, {player, stages:['opening']});
  await env.DB.prepare('UPDATE player_activity SET last_seen = unixepoch() - 7200 WHERE player = ?').bind(player).run();
  let result = await (await stats(env)).json();
  assert.deepEqual(result.active, {hour:0,day:1,week:1});
  await env.DB.prepare('UPDATE player_activity SET last_seen = unixepoch() - 172800 WHERE player = ?').bind(player).run();
  result = await (await stats(env)).json();
  assert.deepEqual(result.active, {hour:0,day:0,week:1});
  await env.DB.prepare('UPDATE player_activity SET last_seen = unixepoch() - 691200 WHERE player = ?').bind(player).run();
  assert.deepEqual((await (await stats(env)).json()).active, {hour:0,day:0,week:0});
  await collect(env, {player, stages:[]});
  await collect(env, {player, stages:[]});
  result = await (await stats(env)).json();
  assert.deepEqual(result.active, {hour:1,day:1,week:1});
  assert.equal(result.total, 1);
  assert.equal(result.stages.find(s=>s.id==='opening').count, 1);
 });

test('activity updates are throttled and hidden pages do not report interactions', async () => {
  const b = browser(); let now = 100000;
  b.context.Date = {now:()=>now};
  await b.tick();
  b.listeners['document:pointerdown'](); await b.tick();
  assert.equal(b.calls.length, 1);
  now += 60001;
  b.context.document.hidden = true;
  b.listeners['document:scroll'](); await b.tick();
  assert.equal(b.calls.length, 1);
  b.context.document.hidden = false;
  b.listeners['document:keydown'](); await b.tick();
  assert.equal(b.calls.length, 2);
  assert.deepEqual(b.calls[1].stages, []);
});
