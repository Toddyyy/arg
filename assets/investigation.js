// Player-facing progress is saved locally, independently of anonymous analytics.
(() => {
  const prefix = 'arg.investigation.';
  const hiddenKey = 'arg.hideInvestigation';
  const points = {
    poster: 2, notice: 2, login_xuan: 3, login_zoey: 3, avis: 2,
    daw_solved: 5, memorial_unlocked: 2, memorial_cycle: 3, lab_unlocked: 2,
    rehearsal: 2, monitor_history: 2, anomaly: 2, monitor_recent: 2,
    monitor_outside: 2, outside_clip: 3, inside_clip: 4, device_sms: 3, equipment_borrowed: 5
  };
  const page = document.currentScript.dataset.page;
  let notice, toggle, percentage;
  function keys() {
    return Object.keys(localStorage).filter(key => key.startsWith(prefix));
  }
  function score(id) {
    return id.startsWith('topic:') || id.startsWith('log:') ? 2 : points[id] || 0;
  }
  function render() {
    if (!notice) return;
    const folded = localStorage.getItem(hiddenKey) === '1';
    const sum = keys().reduce((total, key) => total + score(key.slice(prefix.length)), 0);
    const value = localStorage.getItem(prefix + 'ready') ? 100 : Math.min(99, sum);
    notice.classList.toggle('hide-investigation', folded);
    percentage.hidden = folded;
    percentage.textContent = value + '%';
    toggle.setAttribute('aria-expanded', String(!folded));
    toggle.setAttribute('aria-label', (folded ? '显示' : '隐藏') + '调查进度和解锁数量，虚构内容 · 互动作品');
  }
  function mark(id) {
    if (!localStorage.getItem(prefix + 'poster') || localStorage.getItem(prefix + id)) return;
    localStorage.setItem(prefix + id, '1');
    render();
  }
  window.investigation = {
    mark,
    reset() { keys().forEach(key => localStorage.removeItem(key)); render(); }
  };
  function saved(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function start() {
    if (localStorage.getItem(prefix + 'poster')) return;
    localStorage.setItem(prefix + 'poster', '1');
    const account = saved('huoyuan_accounts') || {};
    const access = saved('plf-access-v1') || {};
    const phone = saved('plf-monitor-phone-v1') || {};
    const confirmed = {
      login_xuan: account.xuanSaved || account.yuexuanSaved, login_zoey: account.zoeySaved,
      rehearsal: access.historical || access.recent || access.outside,
      monitor_history: access.historical, monitor_recent: access.recent, monitor_outside: access.outside,
      anomaly: access.photoRestored, daw_solved: saved('riff-workbench-v1')?.won,
      memorial_unlocked: saved('arg-memorial-unlocked'), memorial_cycle: saved('arg-memorial-photo-line') === 5,
      lab_unlocked: saved('acoustics_unlocked'), device_sms: ['notice','chat','done'].includes(phone.stage),
      equipment_borrowed: phone.stage === 'done'
    };
    for (const [id, complete] of Object.entries(confirmed)) if (complete) mark(id);
    const booking = saved('north-library-booking');
    if (booking?.area === '地下一层报告厅' && booking.applicant === '吉米亨德里克斯') mark('ready');
    render();
  }
  function route() {
    if (page === 'bands' && location.hash === '#post-20261015' && new URLSearchParams(location.search).get('from') === 'sms') {
      start();
      const url = new URL(location.href);
      url.searchParams.delete('from');
      history.replaceState(history.state, '', url);
    }
    if (page === 'bands' && location.hash === '#notice-20230528') mark('notice');
    if (page === 'rehearsal') mark('rehearsal');
  }
  route();
  addEventListener('hashchange', route);
  addEventListener('storage', render);
  addEventListener('pageshow', render);
  document.addEventListener('DOMContentLoaded', () => {
    if (page === 'library' || page === 'forum_past' || (page === 'memorial' && location.hash === '#photo')) return;
    notice = document.querySelector('.arg-fiction-notice');
    if (!notice) return;
    const style = document.createElement('style');
    style.textContent = `
      .arg-fiction-notice.hide-investigation :is(#historyCount,#accountCount,#log-progress){display:none!important}
      .arg-fiction-notice button.investigation-toggle{all:unset;display:inline-block;pointer-events:auto;cursor:pointer;font:inherit;color:inherit}
      .investigation-toggle:focus-visible{outline:1px solid currentColor;outline-offset:2px}
      .investigation-percent{display:inline-block;margin-right:6px;line-height:1.4;font-variant-numeric:tabular-nums}
      .investigation-percent[hidden]{display:none}
    `;
    document.head.append(style);
    toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'investigation-toggle';
    percentage = document.createElement('span');
    percentage.className = 'investigation-percent';
    const label = Array.from(notice.childNodes).find(node => node.nodeType === 3 && node.textContent.includes('虚构'));
    label.replaceWith(toggle);
    toggle.append(percentage, label);
    toggle.onclick = () => {
      localStorage.setItem(hiddenKey, localStorage.getItem(hiddenKey) === '1' ? '0' : '1');
      render();
    };
    render();
  });
})();
