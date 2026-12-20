const libraryAlbums = window.IU_LOCAL_ALBUMS || [];
const nestedCategories = new Set(['正规专辑', '迷你专辑', '日专', '花书签']);
let libraryCategory = '';
let libraryAlbum = '';
let libraryRows = 4;
let libraryGridSignature = '';
let librarySelectedId = '';
let libraryHighlightedId = '';
let cardActionId = '';
let lastCardTap = { id: '', time: 0 };
let musicInteracted = false;
let libraryOrder = 'time-desc';
try { const stored = localStorage.getItem('uaena-library-order-v1'); if (['time-desc','time-asc','melon-likes-desc','youtube-views-desc'].includes(stored)) libraryOrder = stored; } catch {}
const orderToolbar = document.createElement('div');
orderToolbar.className = 'library-order';
orderToolbar.innerHTML = '<label for="libraryOrder">排列方式</label><select id="libraryOrder" aria-label="歌曲排列方式"><option value="time-desc">时间 · 最新在前</option><option value="time-asc">时间 · 最早在前</option><option value="melon-likes-desc">Melon 喜欢数 · 从高到低</option><option value="youtube-views-desc">YouTube 播放量 · 从高到低</option></select><p class="melon-order-note" role="status"></p>';
$('.tabs').after(orderToolbar);
let libraryView = 'list';
try { if (localStorage.getItem('uaena-library-view-v1') === 'covers') libraryView = 'covers'; } catch {}
const viewToolbar = document.createElement('div');
viewToolbar.className = 'library-view';
viewToolbar.setAttribute('role', 'group');
viewToolbar.setAttribute('aria-label', '歌曲查看方式');
viewToolbar.innerHTML = '<button type="button" data-library-view="covers" aria-pressed="false">▦ <span>大封面</span></button><button type="button" data-library-view="list" aria-pressed="false">☷ <span>列表</span></button>';
orderToolbar.after(viewToolbar);
function applyLibraryView() {
  document.body.dataset.libraryView = libraryView;
  viewToolbar.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.libraryView === libraryView)));
}
viewToolbar.onclick = event => {
  const next = event.target.closest('[data-library-view]')?.dataset.libraryView;
  if (!next || next === libraryView) return;
  libraryView = next;
  try { localStorage.setItem('uaena-library-view-v1', next); } catch {}
  libraryRows = 4;
  libraryGridSignature = '';
  applyLibraryView();
  render();
};
applyLibraryView();
orderToolbar.querySelector('select').value = libraryOrder;
orderToolbar.querySelector('select').onchange = event => {
  libraryOrder = event.target.value; libraryRows = 4;
  try { localStorage.setItem('uaena-library-order-v1',libraryOrder); } catch {}
  render();
};
const byNewest = (a, b) => (b.publishTime || 0) - (a.publishTime || 0) || (a.trackNo || 0) - (b.trackNo || 0) || String(a.title).localeCompare(String(b.title));
tracks.sort(byNewest);
const subShelf = document.createElement('div');
subShelf.id = 'subShelf';
subShelf.className = 'shelf hidden';
$('#shelf').after(subShelf);
const more = document.createElement('button');
more.id = 'libraryMore';
more.className = 'library-more hidden';
more.textContent = '更多';
$('#grid').after(more);
const albumOverview = document.createElement('section');
albumOverview.className = 'album-overview';
albumOverview.setAttribute('aria-label', '专辑列表');
$('#grid').before(albumOverview);
const albumHeading = document.createElement('header');
albumHeading.className = 'record-track-head';
$('#grid').before(albumHeading);
albumHeading.onclick = event => {
  if (!event.target.closest('[data-record-back]')) return;
  libraryAlbum = ''; libraryRows = 4; renderShelf(); render(); window.scrollTo({ top:0, behavior:'instant' });
};
function renderAlbumOverview() {
  document.body.dataset.libraryMode = mode;
  const overview = mode === 'albums' && !libraryAlbum;
  document.body.classList.toggle('album-overview-open', overview);
  document.body.classList.toggle('record-tracks-open', mode === 'albums' && Boolean(libraryAlbum));
  if (mode === 'albums' && libraryAlbum) {
    const album = libraryAlbums.find(item => item.id === libraryAlbum);
    albumHeading.innerHTML = `<button type="button" data-record-back>← ${esc(libraryCategory || '专辑')}</button><h2>${esc(album?.title || libraryCategory)}</h2><small>${esc(libraryCategory)}${album ? ` · ${album.audioCount} 首` : ''}</small>`;
  }
  const signature = `${libraryCategory}|${query}`;
  if (!overview) return;
  if (albumOverview.dataset.query === signature) return;
  albumOverview.dataset.query = signature;
  const albums = libraryAlbums.filter(album => (!libraryCategory || album.category === libraryCategory) && `${album.title} ${album.category}`.toLowerCase().includes(query)).slice().sort(byNewest);
  albumOverview.innerHTML = `<header class="record-shelf-head"><h2>${esc(libraryCategory || '全部发行')}</h2><small>${albums.length} 张 · 最新在前</small></header><div class="record-grid">${albums.map(album => {
    const year = album.publishTime > 0 ? new Date(album.publishTime).getUTCFullYear() : '';
    return `<button type="button" class="record-card" data-record-id="${esc(album.id)}" aria-label="查看 ${esc(album.title)}"><span class="record-sleeve"><img src="${esc(album.coverPreview || album.cover || '')}" data-orig="${esc(album.cover || '')}" alt="${esc(album.title)}" loading="lazy" decoding="async"></span><strong>${esc(album.title)}</strong><small>${esc(album.category)}${year ? ` · ${year}` : ''}</small></button>`;
  }).join('')}</div>${albums.length ? '' : '<p class="record-empty">没有匹配的发行，试试其他关键词。</p>'}`;
}
albumOverview.onclick = event => {
  const button = event.target.closest('[data-record-id]');
  const album = libraryAlbums.find(item => item.id === button?.dataset.recordId);
  if (!album) return;
  libraryCategory = album.category; libraryAlbum = album.id; libraryRows = 4;
  renderShelf(); render(); window.scrollTo({ top:0, behavior:'instant' });
};
const libraryCategories = window.UAENA_LIBRARY_ORDER.categories([...new Set(libraryAlbums.map(a => a.category))].map(category => {
  const releases = libraryAlbums.filter(a => a.category === category).sort(byNewest);
  const firstCover = releases.find(a => a.coverPreview) || releases.find(a => a.cover);
  return { category, title: category, cover: firstCover?.cover, coverPreview: firstCover?.coverPreview, publishTime: releases[0]?.publishTime || 0 };
}));

renderShelf = function () {
  $('#shelf').classList.toggle('hidden', mode !== 'albums');
  $('#shelf').innerHTML = libraryCategories.map(c => `<button type="button" data-category="${esc(c.category)}" class="${c.category === libraryCategory ? 'active' : ''}" aria-pressed="${c.category === libraryCategory}"><img src="${esc(c.coverPreview || c.cover)}" data-orig="${esc(c.cover)}" alt="" loading="lazy"><small>${esc(c.category)}</small></button>`).join('');
  const showChildren = mode === 'albums' && nestedCategories.has(libraryCategory);
  subShelf.classList.toggle('hidden', !showChildren);
  subShelf.innerHTML = showChildren ? libraryAlbums.filter(a => a.category === libraryCategory).sort(byNewest).map(a => `<button type="button" data-library-album="${esc(a.id)}" class="${a.id === libraryAlbum ? 'active' : ''}" aria-pressed="${a.id === libraryAlbum}"><img src="${esc(a.coverPreview || a.cover)}" data-orig="${esc(a.cover)}" alt="" loading="lazy"><small title="${esc(a.title)}">${esc(a.title)}</small></button>`).join('') : '';
};

render = function () {
  renderAlbumOverview();
  const melonOrder = ['songs','fanchants'].includes(mode) && libraryOrder === 'melon-likes-desc';
  const youtubeOrder = ['songs','fanchants'].includes(mode) && libraryOrder === 'youtube-views-desc';
  const knownCount = tracks.filter(track => window.UAENA_LIBRARY_ORDER.entryFor(track)).length;
  const officialCount = Number(window.IU_MELON_LIKES?.officialRows) || 0;
  const youtubeMeta = window.IU_YOUTUBE_VIEWS?.meta;
  orderToolbar.querySelector('.melon-order-note').textContent = melonOrder ? (knownCount ? `Melon 官方 ${officialCount} 条已读取 · 本站匹配 ${knownCount} / ${tracks.length} 条 · 喜欢数截至 2026-10-09。` : '暂未取得可核实的逐曲喜欢数，当前仍按时间排列。') : youtubeOrder ? (youtubeMeta?.matchedTracks ? `YouTube 官方视频 · 本站匹配 ${youtubeMeta.matchedTracks} / ${tracks.length} 首 · 播放量截至 ${youtubeMeta.asOf}。无对应官方视频的歌曲显示暂无数据。` : '暂未取得可核实的 YouTube 官方视频播放量，当前仍按时间排列。') : '';
  // Hidden iframes have no usable grid geometry; keep the current page intact.
  if ($('#grid').getBoundingClientRect().width < 1) return;
  const needsSelection = mode === 'albums' && (!libraryCategory || (nestedCategories.has(libraryCategory) && !libraryAlbum));
  let visible = needsSelection ? [] : tracks.filter(t =>
    (mode !== 'favorites' || favorites.has(t.id)) &&
    (mode !== 'fanchants' || window.UAENA_FANCHANT_IDS?.has(t.id)) &&
    (mode !== 'albums' || (t.category === libraryCategory && (!libraryAlbum || t.releaseId === libraryAlbum))) &&
    `${t.title} ${t.originalTitle || ''} ${t.zh || ''} ${t.release}`.toLowerCase().includes(query));
  visible = window.UAENA_LIBRARY_ORDER.sort(visible,['songs','fanchants'].includes(mode) ? libraryOrder : 'time-desc');
  if (mode === 'fanchants' && ['time-desc','time-asc'].includes(libraryOrder)) { const sign = libraryOrder === 'time-asc' ? 1 : -1; visible.sort((a,b) => sign * ((window.UAENA_FANCHANT_RELEASE?.[a.id] || 0) - (window.UAENA_FANCHANT_RELEASE?.[b.id] || 0))); }
  visibleTrackIds = visible.map(track => track.id);
  const columns = getComputedStyle($('#grid')).gridTemplateColumns.trim().split(/\s+/).length;
  const listLayout = libraryView === 'list' || (matchMedia('(max-width:740px)').matches && ['songs','fanchants','albums'].includes(mode));
  const showAll = ['songs', 'fanchants'].includes(mode);
  const shown = showAll ? visible : visible.slice(0, columns * libraryRows * (listLayout ? 3 : 1));
  $('#count').textContent = needsSelection ? '' : `${visible.length} 首`;
  $('#empty').classList.toggle('hidden', needsSelection || visible.length > 0);
  const gridSignature = `${melonOrder ? 'melon' : youtubeOrder ? 'youtube' : 'time'}|${shown.map(t => t.id).join('|')}`;
  if (gridSignature !== libraryGridSignature) {
    libraryGridSignature = gridSignature;
    $('#grid').innerHTML = shown.map(t => {
      const name = t.displayTitle || t.originalTitle || t.title;
      const note = '';
      const versionText = `${t.displayTitle || ''} ${t.originalTitle || ''} ${t.title || ''} ${t.release || ''} ${t.category || ''}`;
      const versionLabel = mode === 'fanchants' && /(?:\blive\b|现场|演唱会|演唱會|라이브|콘서트|IU CLIP)/i.test(versionText) ? (t.concertLabel || '现场版') : '';
      const melon = window.UAENA_LIBRARY_ORDER.entryFor(t);
      const youtube = window.UAENA_LIBRARY_ORDER.youtubeEntryFor(t);
      const melonLabel = melonOrder ? `<span class="song-melon"${melon ? ` title="数据截至 ${esc(melon.asOf)}"` : ''}>Melon · ${melon ? `${melon.likes.toLocaleString('zh-CN')} 人喜欢` : '暂无数据'}</span>` : '';
      const youtubeLabel = youtubeOrder ? `<span class="song-melon"${youtube ? ` title="${esc(youtube.title)} · 数据截至 ${esc(youtube.asOf)}"` : ''}>YouTube · ${youtube ? `${youtube.views.toLocaleString('zh-CN')} 次播放` : '暂无数据'}</span>` : '';
      const mobileActions = `<div class="card-mobile-actions" aria-label="快捷操作"><button type="button" data-card-action="play" aria-label="播放 ${esc(name)}" title="播放"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg></button><button type="button" data-card-action="pause" aria-label="暂停 ${esc(name)}" title="暂停" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg></button><button type="button" data-card-action="more" aria-label="更多 ${esc(name)} 操作" title="更多操作">⋯</button></div>`;
      return `<div class="card" data-id="${esc(t.id)}" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(name)}，${esc(t.zh)}${esc(note)}"><div class="art"><img src="${esc(coverPreviewFor(t))}" data-orig="${esc(coverFor(t))}" alt="${esc(t.release)}" loading="lazy" decoding="async"><div class="card-actions" aria-label="歌曲操作"><button type="button" data-card-action="play" title="播放" aria-label="播放 ${esc(name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg></button><button type="button" data-card-action="pause" title="暂停" aria-label="暂停 ${esc(name)}" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg></button><button type="button" data-card-action="add" title="加入播放列表" aria-label="将 ${esc(name)} 加入播放列表"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14v2H5zm0 4h14v2H5zm0 4h14v2H5z"/></svg></button></div></div><strong title="${esc(name)}">${esc(name)}</strong><small title="${esc(t.zh)}${esc(note)}">${esc(t.zh)}${versionLabel ? ` · ${versionLabel}` : ''}</small>${melonLabel}${youtubeLabel}${mobileActions}</div>`;
    }).join('');
  }
  $('#grid').querySelectorAll('.card').forEach(card => {
    const highlighted = card.dataset.id === libraryHighlightedId;
    card.classList.toggle('selected', highlighted);
    card.setAttribute('aria-pressed', String(highlighted));
  });
  syncCardActions();
  more.classList.toggle('hidden', showAll || shown.length >= visible.length);
  const favorite = favorites.has(tracks[selected]?.id);
  $('.fav').textContent = favorite ? '♥' : '♡';
  $('.mini-fav').textContent = favorite ? '♥' : '♡';
  $('.mini-fav').classList.toggle('is-favorite', favorite);
  $('.mini-fav').setAttribute('aria-pressed', String(favorite));
  $('.mini-fav').setAttribute('aria-label', favorite ? '取消收藏当前歌曲' : '收藏当前歌曲');
  $('#side').classList.toggle('library-blank', mode === 'albums' && !$('#side').classList.contains('open'));
};

choose = async function (index, userAction = true) {
  selected = (index + tracks.length) % tracks.length;
  const t = tracks[selected];
  if (userAction) musicInteracted = true;
  $('.mini').classList.remove('hidden');
  if (librarySelectedId === t.id) { render(); renderQueue(); return; }
  librarySelectedId = t.id;
  const bigCover = $('#cover'), miniCoverEl = $('#minicover');
  if (bigCover.getAttribute('src') !== coverFor(t)) bigCover.src = coverFor(t);
  miniCoverEl.dataset.orig = coverFor(t); delete miniCoverEl.dataset.fellBack;
  if (miniCoverEl.getAttribute('src') !== coverPreviewFor(t)) miniCoverEl.src = coverPreviewFor(t);
  $('#title').textContent = t.displayTitle || t.originalTitle || t.title;
  $('#subtitle').textContent = t.zh;
  $('#subtitle').title = t.zh || '';
  $('#minititle').textContent = titleFor(t);
  $('#minisub').textContent = t.zh || t.release || 'IU';
  if (!suppressChooseAudioPreparation) {
    if (currentAudio) currentAudio.pause();
    const availableSrc = audioUrls[t.id] || (!audioMap[t.id] && onlineAudio[t.id]?.url);
    if (availableSrc) prepareAudioSource(availableSrc);
    else if (currentAudio) { currentAudio.removeAttribute('src'); currentAudio.load(); }
    setPlayingUi(false);
  }
  $('.mini-progress').value = '0';
  $('.mini-progress').style.setProperty('--player-progress', '0%');
  clearActiveLyrics();
  setSystemMetadata(t);
  const token = ++request;
  const box = $('#lyrics');
  box.scrollTop = 0; $('#side').scrollTop = 0;
  const local = window.IU_LOCAL_LYRICS?.[t.id];
  if (local?.lines?.length) {
    box.innerHTML = local.lines.map(l => `<div class="verse"${Number.isFinite(Number(l.time)) ? ` data-time="${Number(l.time)}"` : ''}>${esc(l.original)}${l.translation ? `<small>${esc(l.translation)}</small>` : ''}</div>`).join('');
  } else {
    box.innerHTML = ''; 
  }
  if (token === request) { render(); renderQueue(); }
};

$('#shelf').onclick = event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  libraryCategory = button.dataset.category;
  libraryAlbum = '';
  libraryRows = 4;
  $('#side').classList.remove('open');
  renderShelf();
  render();
};
subShelf.onclick = event => {
  const button = event.target.closest('[data-library-album]');
  if (!button) return;
  libraryAlbum = button.dataset.libraryAlbum;
  libraryRows = 4;
  renderShelf();
  render();
};
syncCardActions = function () {
  const playingId = currentAudio && !currentAudio.paused ? tracks[selected]?.id : '';
  $('#grid').querySelectorAll('.card').forEach(card => {
    card.classList.toggle('actions-open', card.dataset.id === cardActionId);
    card.classList.toggle('is-playing', card.dataset.id === playingId);
    card.querySelectorAll('[data-card-action="pause"]').forEach(pause => { pause.hidden = card.dataset.id !== playingId; });
    const mobilePlay = card.querySelector('.card-mobile-actions [data-card-action="play"]');
    if (mobilePlay) mobilePlay.hidden = card.dataset.id === playingId;
  });
};

$('#grid').onclick = async event => {
  const action = event.target.closest('[data-card-action]');
  if (action) {
    const card = action.closest('[data-id]');
    const id = card?.dataset.id;
    if (!id) return;
    event.stopPropagation();
    if (action.dataset.cardAction === 'play') {
      const sameTrack = tracks[selected]?.id === id && currentAudio;
      if (sameTrack) {
        if (currentAudio.paused) await playCurrent();
      } else {
        await playTrackFromCurrentView(id);
      }
    }
    if (action.dataset.cardAction === 'pause' && tracks[selected]?.id === id) currentAudio?.pause();
    if (action.dataset.cardAction === 'add') addTrackToQueue(id);
    if (action.dataset.cardAction === 'more') openTrackAction(id);
    cardActionId = '';
    syncCardActions();
    return;
  }
  const card = event.target.closest('[data-id]');
  if (!card) return;
  libraryHighlightedId = card.dataset.id;
  $('#grid').querySelectorAll('.card').forEach(item => {
    const highlighted = item === card;
    item.classList.toggle('selected', highlighted);
    item.setAttribute('aria-pressed', String(highlighted));
  });
  cardActionId = cardActionId === card.dataset.id ? '' : card.dataset.id;
  syncCardActions();
};
$('#grid').onkeydown = event => {
  if (event.target.closest('[data-card-action]')) return;
  const card = event.target.closest('[data-id]');
  if (!card || (event.key !== 'Enter' && event.key !== ' ')) return;
  event.preventDefault();
  card.click();
};
document.querySelectorAll('[data-tab]').forEach(button => button.onclick = () => {
  mode = button.dataset.tab;
  libraryCategory = '';
  libraryAlbum = '';
  libraryRows = 4;
  $('#side').classList.remove('open');
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b === button));
  renderShelf();
  render();
});
$('#searchInput').oninput = event => { query = event.target.value.toLowerCase(); libraryRows = 4; render(); };
more.onclick = () => { libraryRows += 4; render(); };
const libraryCardGuard = '.card,.shelf button,.queue-row,.track-action-panel';
document.addEventListener('dragstart', event => { if (event.target.closest?.(libraryCardGuard)) event.preventDefault(); });
document.addEventListener('contextmenu', event => { if (event.target.closest?.(libraryCardGuard)) event.preventDefault(); });
let resizeFrame;
addEventListener('resize', () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(render); });
renderShelf();
choose(0, false);

// Both entry points use the same Music UI; only navigation is delegated when embedded.
const embeddedMusic = window.parent !== window;
for (const shelf of [$('#shelf'), subShelf]) {
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.step = '1';
  slider.value = '0';
  slider.className = 'shelf-scrollbar hidden';
  slider.setAttribute('aria-label', shelf === subShelf ? '滚动子专辑栏' : '滚动专辑分类栏');
  shelf.after(slider);
  const sync = () => {
    const max = Math.max(0, shelf.scrollWidth - shelf.clientWidth);
    slider.max = String(max);
    slider.value = String(shelf.scrollLeft);
    slider.classList.toggle('hidden', shelf.classList.contains('hidden') || max < 1);
  };
  slider.oninput = () => { shelf.scrollLeft = Number(slider.value); };
  shelf.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(shelf);
  new MutationObserver(() => requestAnimationFrame(sync)).observe(shelf, { childList: true, attributes: true });
  sync();
}
const setMusicTheme = light => {
  document.documentElement.classList.toggle('light', light);
  document.body.classList.toggle('light', light);
  $('.logo').src = `assets/uaena-symbol-${light ? 'light' : 'dark'}.png`;
};
setMusicTheme(window.uaenaInitialTheme ? window.uaenaInitialTheme === 'light' : localStorage.getItem('uaena-music-light') === 'true');
$('.theme').onclick = () => {
  const light = !document.body.classList.contains('light');
  setMusicTheme(light);
  localStorage.setItem('uaena-music-light', String(light));
  if (embeddedMusic) parent.postMessage({ type: 'uaena-theme-change', light }, location.origin);
};
if (embeddedMusic) {
  const views = { Home: 'home', Tv: 'screen', Present: 'merch', Search: 'search' };
  const syncEmbeddedNav = name => {
    const buttons = [...document.querySelectorAll('[data-nav]')];
    const index = Math.max(0, buttons.findIndex(button => button.dataset.nav === name));
    buttons.forEach((button, itemIndex) => button.classList.toggle('active', itemIndex === index));
    $('.nav').style.setProperty('--active-index', String(index));
  };
  const setParentView = view => {
    const playerOnly = view && view !== 'music';
    document.documentElement.classList.toggle('parent-player-only', playerOnly);
    document.body.classList.toggle('parent-player-only', playerOnly);
    if (!playerOnly) syncEmbeddedNav('Music');
  };
  document.querySelectorAll('[data-nav]').forEach(button => button.onclick = () => {
    const view = views[button.dataset.nav];
    if (view) parent.postMessage({ type: 'uaena-navigate', view }, location.origin);
  });
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent) return;
    if (event.data?.type === 'uaena-view-active') {
      setParentView('music');
      requestAnimationFrame(() => requestAnimationFrame(render));
    }
    if (event.data?.type === 'uaena-parent-view') setParentView(event.data.view);
    if (event.data?.type === 'uaena-open-track') {
      const index = tracks.findIndex(track => track.id === event.data.id);
      if (index >= 0) choose(index);
    }
    if (event.data?.type === 'uaena-open-album') {
      const entry = libraryAlbums.find(a => a.id === event.data.id || a.title === event.data.title);
      if (entry) {
        mode = 'albums'; libraryCategory = entry.category; libraryAlbum = entry.id; libraryRows = 4; query = '';
        $('#searchInput').value = '';
        document.querySelectorAll('[data-tab]').forEach(button => button.classList.toggle('active', button.dataset.tab === mode));
        renderShelf(); render();
      }
    }
    if (event.origin === location.origin && event.source === parent && event.data?.type === 'uaena-theme') {
      setMusicTheme(event.data.light);
      localStorage.setItem('uaena-music-light', String(event.data.light));
    }
  });
  $('.mini .meta').addEventListener('click', () => {
    if (document.body.classList.contains('parent-player-only')) parent.postMessage({ type: 'uaena-navigate', view: 'music' }, location.origin);
  }, true);
} else {
  const views = { Home: 'home', Tv: 'screen', Present: 'merch', Search: 'search' };
  document.querySelectorAll('[data-nav]').forEach(button => {
    if (views[button.dataset.nav]) button.onclick = () => {
      localStorage.setItem('iu-theme-mode-v1', document.body.classList.contains('light') ? 'light' : 'dark');
      location.href = `./?view=${views[button.dataset.nav]}`;
    };
  });
}
