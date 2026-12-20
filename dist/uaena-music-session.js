/* batch60: 音乐页播放状态写入 + 返回时恢复（全站持续播放的音乐端）
   用法：app-preview.html 里加在 player-features.js 之后：
     <script src="uaena-music-session.js?v=20261220-batch60"></script>
   不改 app-core.js/app-library.js 本体：靠全局词法作用域读 tracks/selected/
   currentAudio/playbackQueueIds 等现有变量，1 秒轮询 + pagehide 写状态；
   独立页的 uaena-resume-player.js 读同一份状态续播并回写。
   状态格式：{v,track:{id,title,sub,cover,src},queue:[同上],mode,position,
              duration,playing,updatedAt,instance}，sessionStorage + localStorage 双写。 */
(() => {
  'use strict';
  const KEY = 'uaena-playback-v1';
  const FRESH_MS = 2 * 60 * 60 * 1000;
  const instanceId = Math.random().toString(36).slice(2);
  let suppressed = false;    // 被其他标签页/独立页接管后，本页不再回写 playing
  let restored = false;
  let lastPlayingAt = 0;  // 最近一次确认在播的时间，防卸载时 paused 覆盖 playing

  const entryFor = track => {
    if (!track) return null;
    const src = (track.id === tracks[selected]?.id && currentAudio?.currentSrc)
      || onlineAudio[track.id]?.url || '';
    if (!src || src.startsWith('blob:')) return null;   // 本地导入音频无法跨页，跳过
    return {
      id: track.id,
      title: titleFor(track),
      sub: track.zh || track.release || 'IU',
      cover: coverPreviewFor(track),
      src: new URL(src, location.href).href,
    };
  };

  function persist() {
    const track = tracks[selected];
    const entry = entryFor(track);
    if (!entry || !currentAudio) return;
    /* 从未播过（刚进音乐页默认选中）不写，避免独立页无故出现续播条 */
    if (!restored && currentAudio.paused && currentAudio.currentTime === 0 && !window.__uaenaEverPlayed) return;
    let queue = playbackQueueIds()
      .map(id => entryFor(tracks.find(t => t.id === id)))
      .filter(Boolean);
    /* 当前曲目必须在队列里且不被截断，否则独立页会显示/播放队列第一首（错歌） */
    const cur = queue.findIndex(t => t.id === entry.id);
    if (cur < 0) queue.unshift(entry);
    else queue[cur] = entry;
    if (queue.length > 80) {
      const at = queue.findIndex(t => t.id === entry.id);
      const start = Math.max(0, Math.min(at - 10, queue.length - 80));
      queue = queue.slice(start, start + 80);
    }
    const state = {
      v: 1,
      track: entry,
      queue: queue.length ? queue : [entry],
      mode: playbackMode,
      position: Number.isFinite(currentAudio.currentTime) ? currentAudio.currentTime : 0,
      duration: Number.isFinite(currentAudio.duration) ? currentAudio.duration : 0,
      playing: suppressed ? false : (!currentAudio.paused || Date.now() - lastPlayingAt < 2500),
      updatedAt: Date.now(),
      instance: instanceId,
    };
    try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch {}
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }

  /* ---------- 多标签页防双声 ---------- */
  let channel = null;
  try {
    channel = new BroadcastChannel('uaena-playback');
    channel.onmessage = e => {
      if (e.data?.type === 'playing' && e.data.instance !== instanceId && currentAudio && !currentAudio.paused) {
        suppressed = true;
        currentAudio.pause();
      }
    };
  } catch {}

  /* ---------- 系统播放界面（iOS 控制中心/锁屏）：上一首/下一首，不要秒数 ----------
     app-core 已注册 previoustrack/nexttrack 并 null 了 seekbackward/seekforward，
     但 iOS 仍显示 ±秒数，原因叠加：① 还注册了 seekto（patches.md 里移除）；
     ② 注册发生在音乐 iframe 上下文，而 audio 元素在父文档，iOS 把会话归到
     没有媒体元素的文档。这里每秒在父页 mediaSession 上重申 handler 并禁用
     seekbackward/seekforward/seekto；bridge 补丁另在父文档上下文注册一份并
     通过 postMessage 转发到本页执行 stepTrack（双保险）。 */
  function assertMediaSession() {
    const nav = parent !== window ? parent.navigator : navigator;
    if (!('mediaSession' in nav)) return;
    const handlers = {
      play: () => { if (!currentAudio || currentAudio.paused) playCurrent(); },
      pause: () => currentAudio?.pause(),
      previoustrack: () => stepTrack(-1),
      nexttrack: () => stepTrack(1),
    };
    for (const [action, handler] of Object.entries(handlers)) {
      try { nav.mediaSession.setActionHandler(action, handler); } catch {}
    }
    for (const action of ['seekbackward', 'seekforward', 'seekto']) {
      try { nav.mediaSession.setActionHandler(action, null); } catch {}
    }
  }
  /* bridge 在父文档注册的 handler 通过 postMessage 转发动作到音乐页执行 */
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.data?.type !== 'uaena-media-action') return;
    const action = event.data.action;
    if (action === 'play') { if (!currentAudio || currentAudio.paused) playCurrent(); }
    else if (action === 'pause') currentAudio?.pause();
    else if (action === 'previoustrack') stepTrack(-1);
    else if (action === 'nexttrack') stepTrack(1);
  });
  assertMediaSession();

  setInterval(() => {
    assertMediaSession();
    if (currentAudio && !currentAudio.paused) {
      window.__uaenaEverPlayed = true;
      lastPlayingAt = Date.now();
      if (!suppressed) channel?.postMessage({ type: 'playing', instance: instanceId });
    }
    persist();
  }, 1000);
  addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  try { parent.addEventListener('pagehide', persist); } catch {}

  /* ---------- 返回音乐页/首页时恢复 ---------- */
  function readState() {
    const read = store => { try { return JSON.parse(store.getItem(KEY) || 'null'); } catch { return null; } };
    const list = [read(sessionStorage), read(localStorage)].filter(s => s?.track?.src);
    list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return list[0] || null;
  }

  async function restore() {
    const state = readState();
    if (!state || Date.now() - (state.updatedAt || 0) > FRESH_MS) return;
    /* 首页搜索点歌/点专辑进来时以用户刚点的为准，不恢复旧进度 */
    try {
      const params = new URLSearchParams((parent !== window ? parent.location : location).search);
      if (params.get('track') || params.get('album')) return;
    } catch {}
    if (currentAudio && !currentAudio.paused) return;   // 已在播（站内切 view 回来）不动

    /* 演唱会现场版曲目是运行时生成的，冷启动 tracks 里没有，先补占位条目 */
    for (const item of [state.track, ...(state.queue || [])]) {
      if (item?.id && !tracks.some(t => t.id === item.id)) {
        tracks.push({
          id: item.id, title: item.title, originalTitle: item.title, zh: '',
          release: item.sub || '演唱会', category: '演唱会',
          cover: item.cover, coverPreview: item.cover,
        });
        onlineAudio[item.id] = { url: item.src };
      }
    }
    const index = tracks.findIndex(t => t.id === state.track.id);
    if (index < 0) return;

    if (Array.isArray(state.queue) && state.queue.length) {
      queueIds = state.queue.map(t => t.id).filter(id => tracks.some(t => t.id === id));
      queueSource = 'custom';
    }
    if (['list', 'one', 'shuffle'].includes(state.mode)) playbackMode = state.mode;
    try { save(); renderQueue(); setPlaybackModeUi(); } catch {}

    restored = true;
    window.__uaenaEverPlayed = true;
    await selectTrack(index, false);

    const seek = () => {
      if (!currentAudio) return;
      const pos = Number(state.position) || 0;
      if (pos > 0 && Number.isFinite(currentAudio.duration) && pos < currentAudio.duration - 2) {
        try { currentAudio.currentTime = pos; } catch {}
      }
    };
    if (currentAudio?.readyState >= 1) seek();
    else currentAudio?.addEventListener('loadedmetadata', seek, { once: true });

    if (state.playing) {
      /* 已交互过的同站导航 Chrome 通常允许续播；iOS 可能拦下，
         playCurrent 内部会 toast 提示，另加首次触摸续播兜底 */
      await playCurrent().catch(() => {});
      if (currentAudio?.paused) {
        const resume = () => { if (currentAudio?.paused) playCurrent().catch(() => {}); };
        document.addEventListener('pointerdown', resume, { once: true, capture: true });
        try { parent.document.addEventListener('pointerdown', resume, { once: true, capture: true }); } catch {}
      }
    }
    persist();
  }

  /* 等 player-features 完成 mount 相关初始化后再恢复，避免与默认选中打架 */
  if (document.readyState === 'complete') setTimeout(restore, 0);
  else addEventListener('load', () => setTimeout(restore, 0), { once: true });
})();
