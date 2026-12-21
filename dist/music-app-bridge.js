const musicAppFrame = document.querySelector('#musicAppFrame');
const entryParams = new URLSearchParams(location.search);
const requestedView = entryParams.get('view');
const requestedTrack = entryParams.get('track');
if (['home', 'music', 'screen', 'merch', 'search'].includes(requestedView)) setView(requestedView);
if (requestedView === 'photocards' || entryParams.get('card')) {
  const card = entryParams.get('card'), collection = entryParams.get('collection') || 'catalog';
  document.querySelector('#photocardAppFrame').src = './photocards.html?v=20261027-site-2&embedded=1&collection=' + encodeURIComponent(collection) + (card ? '&card=' + encodeURIComponent(card) : '');
  setView('photocards');
}
function ensureMusicApp() {
  if (!musicAppFrame.getAttribute('src')) {
    const theme = document.body.classList.contains('theme-light') ? 'light' : 'dark';
    musicAppFrame.src = musicAppFrame.dataset.src + '&theme=' + theme;
  }
}
function syncMusicAppTheme() {
  if (document.body.dataset.activeView === 'music') ensureMusicApp();
  musicAppFrame.contentWindow?.postMessage({ type: 'uaena-theme', light: document.body.classList.contains('theme-light') }, location.origin);
  musicAppFrame.contentWindow?.postMessage({ type: 'uaena-parent-view', view: document.body.dataset.activeView || 'music' }, location.origin);
  const photocard = document.querySelector('#photocardAppFrame');
  if (photocard?.contentWindow) photocard.contentWindow.postMessage({ type: 'uaena-theme', light: document.body.classList.contains('theme-light') }, location.origin);
  if (document.body.dataset.activeView === 'music') {
    requestAnimationFrame(() => musicAppFrame.contentWindow?.postMessage({ type: 'uaena-view-active' }, location.origin));
  }
}
let mountedMusicPlayer;
function mountMusicApp() {
  const player = musicAppFrame.contentWindow?.UAENA_PLAYER;
  if (!player || player === mountedMusicPlayer) return;
  player.mount(document);
  mountedMusicPlayer = player;
  syncMusicAppTheme();
  if (requestedTrack && requestedTrack.length <= 200) {
    musicAppFrame.contentWindow.postMessage({ type: 'uaena-open-track', id: requestedTrack }, location.origin);
  }
  const requestedAlbum = entryParams.get('album');
  if (requestedAlbum && requestedAlbum.length <= 200) {
    musicAppFrame.contentWindow.postMessage({ type: 'uaena-open-album', id: requestedAlbum }, location.origin);
  }
}
musicAppFrame.addEventListener('load', mountMusicApp);
new MutationObserver(syncMusicAppTheme).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-active-view'] });
let resumePlaying = false;
try { resumePlaying = JSON.parse(sessionStorage.getItem('uaena-playback-v1') || 'null')?.playing || JSON.parse(localStorage.getItem('uaena-playback-v1') || 'null')?.playing; } catch {}
if (document.body.dataset.activeView === 'music' || requestedTrack || entryParams.get('album') || resumePlaying) ensureMusicApp();
addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== musicAppFrame.contentWindow) return;
  if (event.data?.type === 'uaena-player-ready') mountMusicApp();
  if (event.data?.type === 'uaena-navigate' && ['home', 'music', 'screen', 'merch', 'search'].includes(event.data.view)) {
    setView(event.data.view);
    scrollTo(0, 0);
  }
  if (event.data?.type === 'uaena-theme-change') applyTheme(event.data.light ? 'light' : 'dark');
});
document.querySelector('.photocard-entry')?.addEventListener('click', event => {
  event.preventDefault();
  const frame = document.querySelector('#photocardAppFrame');
  if (!frame.getAttribute('src')) frame.src = './photocards.html?v=20261027-site-2&embedded=1';
  setView('photocards'); scrollTo(0, 0);
});
document.querySelector('#photocardAppFrame').addEventListener('load', syncMusicAppTheme);
addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== document.querySelector('#photocardAppFrame').contentWindow) return;
  if (event.data?.type === 'uaena-navigate' && ['home', 'merch'].includes(event.data.view)) setView(event.data.view);
});

// The player is loaded on demand so the homepage stays light.
document.querySelector('.homeMusicActions')?.addEventListener('click', event => {
  const action = event.target.closest('[data-home-music-action]')?.dataset.homeMusicAction;
  if (action === 'theme') { applyTheme(document.body.classList.contains('theme-light') ? 'dark' : 'light'); return; }
  if (action !== 'help') return;
  const showHelp = () => musicAppFrame.contentDocument?.querySelector('.tutorial-toggle')?.click();
  if (musicAppFrame.contentWindow?.UAENA_PLAYER) showHelp();
  else { musicAppFrame.addEventListener('load', showHelp, { once: true }); ensureMusicApp(); }
});

/* batch60: lock screen prev/next only, parent document registration */
if ('mediaSession' in navigator) {
  const mediaAction = action => () => { ensureMusicApp(); musicAppFrame.contentWindow?.postMessage({ type: 'uaena-media-action', action }, location.origin); };
  for (const action of ['play','pause','previoustrack','nexttrack']) { try { navigator.mediaSession.setActionHandler(action, mediaAction(action)); } catch {} }
  for (const action of ['seekbackward','seekforward','seekto']) { try { navigator.mediaSession.setActionHandler(action, null); } catch {} }
}
