/* Anonymous milestone counts only. Backend deployed on Cloudflare Workers Free + D1. */
(() => {
  const endpoint = 'https://arg-progress.wangchangheng.workers.dev';
  const script = document.currentScript;
  const page = script?.dataset.page;
  const key = 'arg.analytics.v1';
  const excludedKey = 'arg.analytics.excluded';
  window.argProgress = () => {};
  // Local copies and previews are never counted as players.
  if (location.origin !== 'https://toddyyy.github.io' || !location.pathname.startsWith('/arg/')) return;
  let state;
  try {
    if (new URLSearchParams(location.search).get('arg_test') === '1') localStorage.setItem(excludedKey, '1');
    if (localStorage.getItem(excludedKey) === '1' || !endpoint) return;
    state = JSON.parse(localStorage.getItem(key) || 'null');
    if (!state || !/^[0-9a-f-]{36}$/i.test(state.player) || !Array.isArray(state.sent) || !Array.isArray(state.pending)) {
      state = { player: crypto.randomUUID(), sent: [], pending: [] };
    }
    localStorage.setItem(key, JSON.stringify(state));
  } catch { return; }
  let timer, busy = false, retries = 0, activityPending = true, lastActivity = 0;
  function save() {
    try {
      const other = JSON.parse(localStorage.getItem(key) || 'null');
      if (other?.player === state.player && Array.isArray(other.sent) && Array.isArray(other.pending)) {
        state.sent = [...new Set([...state.sent, ...other.sent])];
        state.pending = [...new Set([...state.pending, ...other.pending])].filter(id => !state.sent.includes(id));
      }
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }
  function excluded() {
    try { return localStorage.getItem(excludedKey) === '1'; } catch { return true; }
  }
  async function flush() {
    if (busy || excluded() || (!state.pending.length && !activityPending)) return;
    busy = true;
    const batch = [...new Set(state.pending)];
    try {
      const response = await fetch(endpoint + '/collect', { method: 'POST', credentials: 'omit',
        headers: { 'Content-Type': 'text/plain' }, keepalive: true,
        body: JSON.stringify({ player: state.player, stages: batch }) });
      if (!response.ok) throw new Error('Not saved');
      state.sent = [...new Set([...state.sent, ...batch])];
      state.pending = state.pending.filter(id => !batch.includes(id));
      retries = 0; activityPending = false; lastActivity = Date.now(); save();
    } catch {
      if (++retries <= 3) timer = setTimeout(flush, [2000, 10000, 30000][retries - 1]);
    } finally { busy = false; }
    if (state.pending.length && retries === 0) timer = setTimeout(flush, 500);
  }
  window.argProgress = id => {
    if (excluded() || state.sent.includes(id) || state.pending.includes(id)) return;
    state.pending.push(id); save(); clearTimeout(timer); timer = setTimeout(flush, 500);
  };
  // Capture phase prevents testing buttons from generating real milestones.
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button');
    if (!button || !/测试|仅供测试/.test(button.textContent)) return;
    try { localStorage.setItem(excludedKey, '1'); } catch {}
    clearTimeout(timer);
  }, true);
  function route() {
    const hash = location.hash;
    if (page === 'bands') {
      window.argProgress(hash === '#notice-20230528' ? 'notice' : hash === '#post-20261015' ? 'poster' : 'bands');
    } else if (page === 'workspace') {
      if (hash === '#files' || hash === '#photo') window.argProgress('files');
    } else if (page === 'rehearsal') {
      if (hash === '#/monitor') window.argProgress('monitor');
      else if (!hash || hash === '#/booking') window.argProgress('rehearsal');
    } else if (page) window.argProgress(page);
  }
  function activity() {
    if (document.hidden || excluded() || Date.now() - lastActivity < 60000) return;
    activityPending = true;
    clearTimeout(timer); timer = setTimeout(flush, 500);
  }
  for (const event of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(event, activity, {passive:true});
  route(); window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', () => { clearTimeout(timer); flush(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else activity(); });
  window.addEventListener('online', () => { retries = 0; flush(); });
  if (state.pending.length || activityPending) timer = setTimeout(flush, 500);
})();
