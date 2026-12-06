// Player-facing progress is saved locally, independently of anonymous analytics.
(() => {
  const HINT_DELAY_MS = 100; // 提示出现延迟，正式版可改为 10000（10 秒）。
  const prefix = 'arg.investigation.';
  const hiddenKey = 'arg.hideInvestigation';
  const points = {
    poster: 2, notice: 2, login_xuan: 3, login_zoey: 3, avis: 2,
    daw_solved: 5, memorial_unlocked: 2, memorial_cycle: 3, lab_unlocked: 2,
    rehearsal: 2, monitor_history: 2, anomaly: 2, monitor_recent: 2,
    monitor_outside: 2, outside_clip: 3, inside_clip: 4, device_sms: 3, equipment_borrowed: 5
  };
  function preventImageMenuOrDrag(event) {
    if (event.target instanceof HTMLImageElement) event.preventDefault();
  }
  document.addEventListener('contextmenu', preventImageMenuOrDrag, true);
  document.addEventListener('dragstart', preventImageMenuOrDrag, true);
  const page = document.currentScript.dataset.page;
  const finaleKey = prefix + 'finale';
  if (page === 'library' || page === 'forum_past' || (page === 'memorial' && location.hash === '#photo')) {
    localStorage.setItem(finaleKey, '1');
  }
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
    const finale = localStorage.getItem(finaleKey) === '1' || !!localStorage.getItem('north-library.progress.v1');
    notice.classList.toggle('finale', finale);
    percentage.hidden = folded || finale;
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
    bindHint(button, currentHint) {
      let active = '';
      let timer;
      function hide() {
        clearTimeout(timer);
        active = '';
        button.hidden = true;
      }
      function update() {
        const next = document.hidden ? '' : currentHint();
        if (next === active) return;
        hide();
        if (!next) return;
        active = next;
        timer = setTimeout(() => {
          if (!document.hidden && currentHint() === active) button.hidden = false;
          else update();
        }, HINT_DELAY_MS);
      }
      document.addEventListener('visibilitychange', update);
      window.addEventListener('pagehide', hide);
      window.addEventListener('pageshow', update);
      update();
      return update;
    },
    attachHint(button, current, messages) {
      button.onclick = () => {
        const lines = messages[current()];
        if (lines) investigation.showHint(...lines);
      };
      return investigation.bindHint(button, current);
    },
    showHint(first, more) {
      const dialog = document.createElement('dialog');
      dialog.id = 'hintDialog';
      dialog.setAttribute('aria-labelledby', 'hintMessage');
      dialog.innerHTML = `<p id="hintMessage" aria-live="polite">是否需要提示？</p>
    <div class="hint-actions"><button type="button" id="dismissHint" autofocus>取消</button><button type="button" id="readHint">查看提示</button></div>`;
      document.body.append(dialog);
      const message = dialog.querySelector('#hintMessage');
      const dismiss = dialog.querySelector('#dismissHint');
      const read = dialog.querySelector('#readHint');
      read.onclick = () => {
        message.textContent = first;
        dismiss.textContent = '关闭';
        if (more) {
          read.textContent = '更多提示';
          first = more;
          more = null;
        } else {
          read.hidden = true;
          dismiss.focus();
        }
      };
      dismiss.onclick = () => dialog.close();
      dialog.addEventListener('close', () => dialog.remove(), {once:true});
      dialog.showModal();
    },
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
    if (page === 'bands' && location.hash === '#notice-20230528') {
      localStorage.setItem('arg-hint-notice-read', '1');
      mark('notice');
    }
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
#hintDialog{position:fixed;inset:0;margin:auto;width:min(248px,calc(100vw - 40px));padding:18px 20px 10px;border:1px solid #ffffff38;border-radius:9px;background:rgba(48,48,48,.42);color:white;text-shadow:0 1px 2px #000,0 0 3px #0009;text-align:center;box-shadow:0 4px 18px #0002}
#hintDialog::backdrop{background:#16191c26}
#hintDialog p{margin:0;font-size:14px;line-height:1.6}
#hintDialog button{min-height:36px;margin:0;padding:4px 10px;border:0;background:none;color:inherit;font:inherit;cursor:pointer}
#hintDialog .hint-actions{margin-top:10px}
.arg-fiction-notice.hide-investigation .investigation-hint{display:none}
.investigation-hint{min-height:0;margin:0 6px 0 0;padding:0;border:0;background:none;font:inherit;color:inherit;white-space:nowrap;text-decoration:underline;cursor:pointer;pointer-events:auto}

      .arg-fiction-notice:is(.hide-investigation,.finale) :is(#historyCount,#accountCount,#log-progress){display:none!important}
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
