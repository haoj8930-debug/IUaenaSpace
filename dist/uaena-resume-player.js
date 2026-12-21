/* batch65: 全站持续播放 —— 独立页悬浮球（只显示悬浮球，播放器本体只在音乐界面）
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

  let queue = Array.isArray(state.queue) && state.queue.length ? state.queue : [state.track];
  let index = queue.findIndex(t => t.id === state.track.id);
  if (index < 0) { queue = [state.track, ...queue]; index = 0; }  // 显示/播放必须是 state.track 本人，禁止回退队列第一首
  else queue[index] = state.track;
  const fresh = Date.now() - (state.updatedAt || 0) < FRESH_MS;
  let wantPlay = Boolean(state.playing && fresh);
  let suppressed = false;                                     // 被其他标签页接管时不再回写 playing

  /* ---------- UI（自带样式，不动各页 CSS；不改导航/代言样式） ---------- */
  const light = (() => { try { return localStorage.getItem('iu-theme-mode-v1') === 'light'; } catch { return false; } })();
  const style = document.createElement('style');
  style.textContent = `
    .uaena-resume{position:fixed;z-index:90;width:56px;height:56px;padding:3px;border-radius:50%;
      border:1px solid rgba(255,255,255,.8);box-shadow:0 3px 12px rgba(34,21,52,.25);cursor:pointer;
      touch-action:none;user-select:none;-webkit-touch-callout:none;
      background:conic-gradient(#9c7ad0 var(--progress,0%),#eee9f5 0)}
    .uaena-resume>img{width:100%;height:100%;object-fit:cover;border-radius:50%;pointer-events:none}
    .uaena-resume .pop{position:absolute;right:0;bottom:calc(100% + 8px);display:flex;flex-direction:column;gap:6px;
      padding:8px;border-radius:16px;box-shadow:0 10px 34px rgba(20,12,34,.28);min-width:180px;
      background:${light ? 'rgba(243,242,246,.96)' : 'rgba(36,32,46,.96)'};color:${light ? '#26222b' : '#f1eaf9'}}
    .uaena-resume .pop[hidden]{display:none!important}
    .uaena-resume .meta{cursor:pointer;padding:2px 6px}
    .uaena-resume strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}
    .uaena-resume small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.72;font-size:12px}
    .uaena-resume .controls{display:flex;align-items:center;justify-content:space-between}
    .uaena-resume button{width:40px;height:40px;border:0;border-radius:50%;background:rgba(140,120,170,.18);color:inherit;
      font-size:16px;cursor:pointer;display:grid;place-items:center}
    .uaena-resume button.play{background:linear-gradient(145deg,#9c7ad0,#6d4fa1);color:#fff;box-shadow:0 4px 12px rgba(109,79,161,.45)} .uaena-resume button.play svg{display:block} .uaena-resume button{transition:transform .15s ease} .uaena-resume button:active{transform:scale(.92)}
    .uaena-resume button.play.needs-tap{animation:uaenaResumePulse 1.6s ease-in-out infinite}
    @keyframes uaenaResumePulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}`;
  document.head.append(style);

  const bar = document.createElement('div');
  bar.className = 'uaena-resume';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', '正在播放');
  bar.innerHTML = `
    <img alt="">
    <div class="pop" hidden>
      <div class="meta" title="打开音乐页"><strong></strong><small></small></div>
      <div class="controls">
        <button type="button" class="prev" aria-label="上一首">‹</button>
        <button type="button" class="play" aria-label="播放">▶</button>
        <button type="button" class="next" aria-label="下一首">›</button>
        <button type="button" class="close" aria-label="停止播放并关闭">×</button>
      </div>
    </div>`;
  document.body.append(bar);
  const prevBodyPadding = document.body.style.paddingBottom;
  /* 悬浮球位置（拖动后记住，默认右下） */
  const POS_KEY = 'uaena-bubble-pos-v1';
  const place = (x, y) => {
    const side = x < innerWidth / 2 ? 'left' : 'right';
    bar.style.left = side === 'left' ? '12px' : `${Math.max(12, innerWidth - 68)}px`;
    bar.style.top = `${Math.max(12, Math.min(y, innerHeight - 140))}px`;
    bar.dataset.side = side;
  };
  let savedPos = null;
  try { savedPos = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); } catch {}
  if (savedPos) place(savedPos.side === 'left' ? 0 : innerWidth, savedPos.y); else { bar.style.left = 'auto'; bar.style.right = '12px'; bar.style.top = '50%'; bar.style.transform = 'translateY(-50%)'; bar.dataset.side = 'right'; }
  addEventListener('resize', () => { if (bar.style.transform) return; place(bar.dataset.side === 'left' ? 0 : innerWidth, parseFloat(bar.style.top) || innerHeight / 2 - 28); });
  let drag = null, suppressClick = false;
  bar.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('.pop')) return; bar.style.transform = ''; bar.style.right = 'auto'; bar.style.left = `${bar.offsetLeft}px`; bar.style.top = `${bar.offsetTop}px`; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: bar.offsetLeft, top: bar.offsetTop, moved: false }; suppressClick = false; });
  bar.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) { drag.moved = true; bar.setPointerCapture(e.pointerId); } if (!drag.moved) return; e.preventDefault(); bar.style.left = `${drag.left + dx}px`; bar.style.top = `${drag.top + dy}px`; });
  const endDrag = e => { if (!drag || drag.id !== e.pointerId) return; suppressClick = drag.moved; place(bar.offsetLeft + 28, bar.offsetTop); drag = null; try { localStorage.setItem(POS_KEY, JSON.stringify({ side: bar.dataset.side, y: parseFloat(bar.style.top) })); } catch {} };
  bar.addEventListener('pointerup', endDrag); bar.addEventListener('pointercancel', endDrag);
  bar.addEventListener('click', e => {
    if (suppressClick || e.target.closest('.pop')) return;
    const pop = bar.querySelector('.pop'); pop.hidden = !pop.hidden;
  });
  bar.oncontextmenu = e => e.preventDefault();

  const img = bar.querySelector('img'), titleEl = bar.querySelector('strong'),
        subEl = bar.querySelector('small'), playBtn = bar.querySelector('.play'),
        fill = null;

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
    playBtn.innerHTML = audio.paused ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13c0 .8.9 1.3 1.6.9l10-6.5c.6-.4.6-1.4 0-1.8l-10-6.5C8.9 4.2 8 4.7 8 5.5z"/></svg>' : '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';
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

  audio.addEventListener('playing', () => { syncUi(); persist(true); });
  audio.addEventListener('pause', () => { syncUi(); persist(true); });
  audio.addEventListener('timeupdate', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      bar.style.setProperty('--progress', `${audio.currentTime / audio.duration * 100}%`);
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
  if (wantPlay) {
    setTimeout(() => { if (wantPlay && audio.paused) tryPlay(); }, 800);
    addEventListener('pageshow', () => { if (wantPlay && audio.paused) tryPlay(); });
  }
})();
