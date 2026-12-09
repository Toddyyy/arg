const startGame = document.getElementById('start-game');
const resetRecords = document.getElementById('reset-records');
const replayDialog = document.getElementById('replay-dialog');
const menuWave = document.querySelector('#home .echo-waveform');
const launchStatus = document.getElementById('launch-status');
const homeScreen = document.getElementById('home');
const homeProgress = document.getElementById('home-progress');
const progressReminder = document.getElementById('progress-reminder');
let playingWave = false;
let retryLaunch = false;

function resetProgress() {
  const keys = [
    'huoyuan_history', 'huoyuan_accounts', 'huoyuan_president_searched',
    'huoyuan-copy.sidebar-open', 'huoyuan-copy.sms-stage.v1', 'huoyuan-copy.sms-stage.v2',
    'plf-access-v1', 'plf-monitor-phone-v1', 'arg-hint-notice-read', 'plf-hint-outside-seen', 'plf-hint-inside-seen', 'riff-workbench-v1',
    'north-library-booking', 'north-library.progress.v1',
    'arg-opening-sms', 'arg-memorial-unlocked', 'arg-memorial-photo-line',
    ...[1, 2, 3, 4, 5, 6].map(version => 'opening.dream-step.v' + version), 'acoustics_unlocked', 'acoustics_viewed_dates', 'acoustics_search_history', 'acoustics_manual_unlocked'
  ];
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of keys) storage.removeItem(key);
  }
  // Prevent an old photo history entry from restoring progress after a reset.
  localStorage.setItem('arg-memorial-photo-line', '0');
  investigation.reset();
  localStorage.setItem('opening.run', String(Date.now()));
}

function promptToFoldProgress() {
  const toggle = homeProgress.querySelector('.investigation-toggle');
  if (!toggle) return true;
  if (toggle.getAttribute('aria-expanded') === 'false') return false;
  launchStatus.hidden = true;
  progressReminder.hidden = false;
  homeScreen.inert = true;
  toggle.setAttribute('aria-describedby', progressReminder.id);
  toggle.focus({preventScroll:true});
  return true;
}

homeProgress.addEventListener('click', event => {
  const toggle = event.target.closest('.investigation-toggle');
  if (!toggle) return;
  progressReminder.hidden = true;
  homeScreen.inert = false;
  toggle.removeAttribute('aria-describedby');
});

function openGame() {
  const tab = window.open('', '_blank');
  retryLaunch = !tab;
  if (!tab) {
    launchStatus.textContent = '请再点一次' + startGame.textContent + '，在新标签页继续。';
    launchStatus.hidden = false;
    return;
  }
  tab.opener = null;
  // Match a native noopener link: the new tab starts with its own empty session.
  try { tab.sessionStorage.clear(); } catch {}
  tab.location.replace(new URL(startGame.dataset.href, document.baseURI).href);
}

async function launchGame(event) {
  event.preventDefault();
  if (playingWave || promptToFoldProgress()) return;
  playingWave = true;
  try {
    launchStatus.hidden = true;
    if (!retryLaunch) {
      menuWave.hidden = false;
      const reveal = menuWave.getAnimations().find(animation => animation.animationName === 'echo-form');
      if (reveal) await reveal.finished.catch(() => {});
      if (promptToFoldProgress()) return;
    }

    openGame();
  } finally {
    menuWave.hidden = true;
    playingWave = false;
  }
}

startGame.addEventListener('click', launchGame);
resetRecords.addEventListener('click', () => {
  if (!playingWave) replayDialog.showModal();
});

document.getElementById('confirm-replay').addEventListener('click', () => {
  replayDialog.close();
  try {
    resetProgress();
    retryLaunch = false;
    launchStatus.textContent = '进度已重制。';
    launchStatus.hidden = false;
  } catch {
    window.alert('浏览器未允许清除记录，请检查网站存储权限后重试。');
  }
});
