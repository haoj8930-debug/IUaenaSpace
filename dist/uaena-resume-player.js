/* batch60: 全站持续播放 —— 独立页续播条
   用法：只加到独立页（merch-archive.html / wardrobe.html / endorsements.html /
   photocards.html / archive.html）</body> 前：
     <script defer src="./uaena-resume-player.js?v=20261220-batch60"></script>
   index.html 与 app-preview.html 不要加（那边有完整播放器，靠 app-core 补丁恢复）。
   小卡页被 index 以 iframe embedded=1 嵌入时自动跳过，避免和父页播放器双声。
   状态由 app-core.js 的 persistPlayback() 写入（见 patches.md），本脚本续播并回写。 */
(() => {
  'use strict';
  if (window.parent !== window) return;                       // iframe 内（小卡嵌入态）不运行
  if (new URLSearchParams(location.search).has('embedded')) return;
  if (document.querySelector('#musicAppFrame')) return;        // index 壳页不运行

  const KEY = 'uaena-playback-v1';
  const FRESH_MS = 2 * 60 * 60 * 1000;                        // 超过 2 小时只恢复进度、不自动播
  const instanceId = Math.random().toString(36).slice(2);

  const read = store => { try { return JSON.parse(store.getItem(KEY) || 'null'); } catch { return null; } };
  const candidates = [read(sessionStorage), read(localStorage)].filter(s => s && s.track && s.track.src);
  if (!candidates.length) return;
  candidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  let state = candidates[0];
  if (!/^https:\/\//.test(state.track.src) && !state.track.src.startsWith(location.origin)) return;

  const queue = Array.isArray(state.queue) && state.queue.length ? state.queue : [state.track];
  let index = Math.max(0, queue.findIndex(t => t.id === state.track.id));
  if (index < 0) index = 0;
  const fresh = Date.now() - (state.updatedAt || 0) < FRESH_MS;
  let wantPlay = Boolean(state.playing && fresh);
  let suppressed = false;                                     // 被其他标签页接管时不再回写 playing

  /* ---------- UI（自带样式，不动各页 CSS；不改导航/代言样式） ---------- */
  const light = (() => { try { return localStorage.getItem('iu-theme-mode-v1') === 'light'; } catch { return false; } })();
  const style = document.createElement('style');
  style.textContent = `
    .uaena-resume{position:fixed;z-index:90;left:50%;transform:translateX(-50%);
      bottom:calc(12px + env(safe-area-inset-bottom));width:min(680px,calc(100% - 24px));
      display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:10px;align-items:center;
      padding:8px 10px;border-radius:18px;box-shadow:0 10px 34px rgba(20,12,34,.28);
      background:${light ? 'rgba(243,242,246,.94)' : 'rgba(36,32,46,.94)'};
      color:${light ? '#26222b' : '#f1eaf9'};font:inherit}
    .uaena-resume img{width:48px;height:48px;object-fit:cover;border-radius:10px}
    .uaena-resume .meta{min-width:0;cursor:pointer}
    .uaena-resume strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}
    .uaena-resume small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.72;font-size:12px}
    .uaena-resume .controls{display:flex;align-items:center;gap:2px}
    .uaena-resume button{width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:inherit;
      font-size:17px;cursor:pointer;display:grid;place-items:center}
    .uaena-resume button.play{background:#7858a4;color:#fff}
    .uaena-resume button.play.needs-tap{animation:uaenaResumePulse 1.6s ease-in-out infinite}
    @keyframes uaenaResumePulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
    .uaena-resume .bar{grid-column:1/-1;height:4px;border-radius:2px;background:rgba(140,120,170,.35);cursor:pointer}
    .uaena-resume .bar i{display:block;height:100%;width:0;border-radius:2px;background:#9c7ad0}`;
  document.head.append(style);

  const bar = document.createElement('div');
  bar.className = 'uaena-resume';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', '正在播放');
  bar.innerHTML = `
    <img alt="">
    <div class="meta" title="打开音乐页"><strong></strong><small></small></div>
    <div class="controls">
      <button type="button" class="prev" aria-label="上一首">‹</button>
      <button type="button" class="play" aria-label="播放">▶</button>
      <button type="button" class="next" aria-label="下一首">›</button>
      <button type="button" class="close" aria-label="停止播放并关闭">×</button>
    </div>
    <div class="bar" aria-hidden="true"><i></i></div>`;
  document.body.append(bar);
  const prevBodyPadding = document.body.style.paddingBottom;
  document.body.style.paddingBottom = '104px';

  const img = bar.querySelector('img'), titleEl = bar.querySelector('strong'),
        subEl = bar.querySelector('small'), playBtn = bar.querySelector('.play'),
        fill = bar.querySelector('.bar i');

  const audio = new Audio();
  audio.preload = 'auto';
  audio.className = 'uaena-audio';

  /* ---------- 状态回写（与 app-core persistPlayback 同格式） ---------- */
  let lastWrite = 0;
  function persist(force = false) {
    const now = Date.now();
    if (!force && now - lastWrite < 1000) return;
    lastWrite = now;
    const track = queue[index];
    state = {
      v: 1, track, queue, mode: state.mode || 'list',
      position: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      duration: Number.isFinite(audio.duration) ? audio.duration : (state.duration || 0),
      playing: suppressed ? false : wantPlay && !audio.paused,
      updatedAt: now, instance: instanceId,
    };
    try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch {}
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }

  /* ---------- 多标签页防双声 ---------- */
  let channel = null;
  try {
    channel = new BroadcastChannel('uaena-playback');
    channel.onmessage = e => {
      if (e.data?.type === 'playing' && e.data.instance !== instanceId && !audio.paused) {
        suppressed = true; wantPlay = false; audio.pause(); syncUi();
      }
    };
  } catch {}

  function syncUi() {
    const track = queue[index];
    img.src = track.cover || '';
    titleEl.textContent = track.title || '';
    subEl.textContent = audio.paused && wantPlay ? '点播放继续' : (track.sub || 'IU');
    playBtn.textContent = audio.paused ? '▶' : '❚❚';
    playBtn.setAttribute('aria-label', audio.paused ? '播放' : '暂停');
    playBtn.classList.toggle('needs-tap', audio.paused && wantPlay);
    if ('mediaSession' in navigator && window.MediaMetadata) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title || 'IU', artist: track.sub || 'IU', album: 'UAENA小窝',
          artwork: track.cover ? [{ src: new URL(track.cover, location.href).href }] : [],
        });
        navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
      } catch {}
    }
  }

  function load(i, position, autoplay) {
    index = (i + queue.length) % queue.length;
    const track = queue[index];
    if (!track.src) { syncUi(); return; }
    audio.src = track.src;
    const seek = () => {
      if (position > 0 && Number.isFinite(audio.duration) && position < audio.duration - 2) {
        try { audio.currentTime = position; } catch {}
      }
    };
    if (audio.readyState >= 1) seek();
    else audio.addEventListener('loadedmetadata', seek, { once: true });
    syncUi();
    if (autoplay) tryPlay();
  }

  function tryPlay() {
    wantPlay = true; suppressed = false;
    audio.play().then(() => {
      channel?.postMessage({ type: 'playing', instance: instanceId });
      syncUi(); persist(true);
    }).catch(() => { syncUi(); /* 自动播放被拦：等首次触摸或点播放按钮 */ });
  }

  function step(delta) {
    let next = index + delta;
    if (delta > 0 && state.mode === 'shuffle' && queue.length > 1) {
      next = index + 1 + Math.floor(Math.random() * (queue.length - 1));
    }
    load(next, 0, wantPlay || !audio.paused);
    persist(true);
  }

  playBtn.onclick = () => { if (audio.paused) tryPlay(); else { wantPlay = false; audio.pause(); } };
  bar.querySelector('.prev').onclick = () => step(-1);
  bar.querySelector('.next').onclick = () => step(1);
  bar.querySelector('.meta').onclick = () => { persist(true); location.href = './?view=music'; };
  bar.querySelector('.close').onclick = () => {
    wantPlay = false; audio.pause();
    try { sessionStorage.removeItem(KEY); } catch {}
    try { localStorage.removeItem(KEY); } catch {}
    bar.remove(); style.remove();
    document.body.style.paddingBottom = prevBodyPadding;
  };
  bar.querySelector('.bar').onclick = e => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    audio.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * audio.duration;
    persist(true);
  };

  audio.addEventListener('playing', () => { syncUi(); persist(true); });
  audio.addEventListener('pause', () => { syncUi(); persist(true); });
  audio.addEventListener('timeupdate', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      fill.style.width = `${audio.currentTime / audio.duration * 100}%`;
    }
    persist();
  });
  audio.addEventListener('ended', () => {
    if (state.mode === 'one') { audio.currentTime = 0; tryPlay(); return; }
    step(1);
  });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', tryPlay);
      navigator.mediaSession.setActionHandler('pause', () => { wantPlay = false; audio.pause(); });
      navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
      navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
      /* 系统播放界面只要上一首/下一首：明确禁用秒数快退/快进与 seekto，
         否则 iOS 控制中心/锁屏会显示 ±10 秒而不是切歌按钮。
         也不调用 setPositionState，避免 iOS 据此渲染快进快退。 */
      for (const action of ['seekbackward', 'seekforward', 'seekto']) {
        try { navigator.mediaSession.setActionHandler(action, null); } catch {}
      }
    } catch {}
  }

  /* 自动播放被拦时：用户在新页第一次触摸/按键即续播（音乐本来就在播） */
  const resumeOnGesture = e => {
    if (!wantPlay || !audio.paused) return;
    if (e.target.closest?.('.uaena-resume .close')) return;
    tryPlay();
  };
  document.addEventListener('pointerdown', resumeOnGesture, { capture: true });
  document.addEventListener('keydown', resumeOnGesture, { capture: true });

  addEventListener('pagehide', () => persist(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(true); });

  load(index, Number(state.position) || 0, wantPlay);
})();
