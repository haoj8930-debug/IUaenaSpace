(() => {
  'use strict';
  const catalog = window.IU_CATALOG || {};
  const localTracks = Array.isArray(window.IU_LOCAL_TRACKS) ? window.IU_LOCAL_TRACKS : [];
  const concerts = Array.isArray(window.UAENA_CONCERT_SETLISTS) ? window.UAENA_CONCERT_SETLISTS : [];
  const liveVideos = Array.isArray(window.IU_LIVE_VIDEOS) ? window.IU_LIVE_VIDEOS : [];
  const mvVideos = window.IU_YOUTUBE_OFFICIAL?.categories?.find(category => category.id === 'mv')?.videos || [];
  const officialById = new Map(mvVideos.map(video => [video.id, video]));
  const liveById = new Map(liveVideos.map(video => [video.videoId, video]));
  const releases = (Array.isArray(catalog.releases) ? catalog.releases : [])
    .filter(release => /^\d{4}-\d{2}-\d{2}$/.test(release.date || ''))
    .sort((a, b) => b.date.localeCompare(a.date));
  const catalogTracks = Array.isArray(catalog.tracks) ? catalog.tracks : [];
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const key = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const safeUrl = url => { try { const parsed = new URL(url); return parsed.protocol === 'https:' ? parsed.href : ''; } catch { return ''; } };
  const image = value => /^(?:\.\/)?assets\/[\w./-]+$/.test(String(value || '')) && !String(value).includes('..') ? value : './assets/covers/palette.jpg';
  const sourceLink = (url, label = '查看资料来源 ↗') => safeUrl(url) ? `<a class="source-link" href="${escape(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>` : '';
  const musicLink = track => track ? `<a href="./?view=music&amp;track=${encodeURIComponent(track.id)}">站内歌曲</a>` : '';

  function songKeys(title) {
    const name = String(title || '').replace(/\s+-\s+(?:IU|아이유)\s*$/i, '').trim();
    const parts = [name, name.replace(/\([^)]*\)|\[[^\]]*\]/g, '').trim()];
    for (const group of name.matchAll(/\(([^)]*)\)|\[([^\]]*)\]/g)) parts.push((group[1] || group[2] || '').split(/[;,/]/)[0].trim());
    return new Set(parts.map(key).filter(Boolean));
  }
  const overlaps = (left, right) => [...left].some(item => right.has(item));
  const isVariant = title => /\b(?:instrumental|inst\.?|live|remix|acoustic|rock ver|japanese ver|performance ver)\b|伴奏|现场/i.test(String(title || ''));
  function localMatch(track) {
    const wanted = songKeys(track.title);
    const matches = localTracks.filter(item => key(item.release) === key(track.release) && !isVariant(item.title) && overlaps(wanted, songKeys(item.title)));
    return matches.length === 1 ? matches[0] : null;
  }
  function concertLocalMatch(song) {
    const wanted = (Array.isArray(song[1]) ? song[1] : []).map(key).filter(Boolean);
    if (!wanted.length) return null;
    const matches = localTracks.filter(item => !isVariant(item.title) && wanted.some(alias => songKeys(item.title).has(alias)));
    return matches.length === 1 ? matches[0] : null;
  }

  // These pairs use video IDs already present in the site's IU Official MV directory.
  const mvPairs = [
    ['nP1xjFX86Po', ['Unknown Planet', '이 별로부터']], ['RdUV9Ms5GM4', ['Dear My Crazy Soulmate']],
    ['l5Z1PBJLUss', ['A Beautiful Person', '미인']], ['6J9ixwhDYSM', ['Never Ending Story']],
    ['VIDQTyNmkN4', ['Shh..']], ['kHW-UVXOcLU', ['Shopper']], ['mFbILexYSQg', ['Holssi', '홀씨']],
    ['JleoAppaxi0', ['Love Wins All']], ['sqgxcCjD04s', ['strawberry moon']],
    ['c9E2IT1jHQY', ['Epilogue', '에필로그']], ['86BST8NIpNM', ['Coin']],
    ['v7bnOxV4jAc', ['LILAC', '라일락']], ['0-q1KafFCLU', ['Celebrity']],
    ['TgOu00Mf3kI', ['eight', '에잇']], ['D1PvIWdJ8xo', ['Blueming']],
    ['R3Fwdnij49o', ['Above the Time', '시간의 바깥']], ['nM0xDI5R50E', ['BBIBBI', '삐삐']],
    ['cxcxskPKtiI', ['Last Night Story', '어젯밤 이야기']], ['Rh5ok0ljrzA', ['Ending Scene', '이런 엔딩']],
    ['d9IxdwEFk1c', ['Palette', '팔레트']], ['BzYnNdJhZQw', ['Through the Night', '밤편지']],
    ['42Gtm4-Ax2U', ['Twenty-three', '스물셋']], ['EiVmQZwJhsA', ['Friday', '금요일에 만나요']],
    ['Q0xvVgKJxfs', ['The Red Shoes', '분홍신']], ['Ct8NZdYWOFI', ['Every End of the Day', '하루 끝']],
    ['AWtwkrGpp4w', ['Last Fantasy']], ['f_iQRO5BdCM', ['YOU&I', '너랑 나']],
    ['BYQBs_4-MOo', ['Hold My Hand', '내 손을 잡아']], ['jeqdYqsrsA0', ['Good Day', '좋은 날']],
    ['g3TP6XZ1Baw', ['Boo']]
  ];
  function mvFor(title) {
    if (isVariant(title)) return null;
    const names = songKeys(title);
    const pair = mvPairs.find(([, aliases]) => aliases.some(alias => names.has(key(alias))));
    return pair ? officialById.get(pair[0]) || null : null;
  }
  const stagePairs = [
    ['love-poem-seoul-2019', 'Hold My Hand', '3iM_06QeZi8'],
    ['love-poem-seoul-2019', 'Blueming', 'o_nxIQTM_B0'],
    ['golden-hour-seoul-2022', 'My Sea', 'nn1pbxe8bAI'],
    ['golden-hour-seoul-2022', 'eight', 'Cxzzg7L3Xgc'],
    ['the-winning-seoul-2024', 'Last Fantasy', 't0lus004uoc'],
    ['the-winning-seoul-2024', 'Holssi', 'QKDjE-rqmSs'],
    ['the-winning-seoul-2024', 'Love wins all', '-_14Lhw0y1A'],
    ['the-winning-seoul-2024', 'Shh..', 'Ukzv8TceZIM'],
    ['the-winning-seoul-2024', 'Bye, Summer', 'pDvBiB1waBk']
  ];
  function stageFor(title, concertId = '') {
    const name = key(title);
    const pair = stagePairs.find(([id, song]) => (!concertId || id === concertId) && key(song) === name);
    return pair ? liveById.get(pair[2]) || null : null;
  }
  function songLinks(title, track = null, concertId = '') {
    const links = [];
    if (track) links.push(musicLink(track));
    const mv = mvFor(title);
    if (mv) links.push(`<a href="${escape(safeUrl(mv.url))}" target="_blank" rel="noopener noreferrer">官方 MV ↗</a>`);
    const stage = stageFor(title, concertId);
    if (stage) links.push(`<a href="${escape(safeUrl(stage.source))}" target="_blank" rel="noopener noreferrer">${concertId ? '同巡演现场' : '官方现场（同曲）'} ↗</a>`);
    return links.length ? `<span class="song-links">${links.join('')}</span>` : '';
  }

  function renderSummary() {
    const latest = releases[0];
    $('#heroCover').src = image(latest?.cover?.image);
    $('#heroCover').alt = latest ? `${latest.title} 封面` : '';
    $('#heroCaption').textContent = latest ? `最新日期条目 · ${latest.date} · ${latest.title}` : '暂无发行资料';
    $('#summary').innerHTML = `<article><strong>${releases.length}</strong><span>有完整日期的发行条目</span></article><article><strong>${concerts.length}</strong><span>已有曲序的演出场次</span></article><article><strong>${escape(catalog.checkedDate || '待核对')}</strong><span>基础目录核对日期</span></article>`;
    $('#checkedDate').textContent = catalog.checkedDate || '待核对';
  }
  function renderReleases() {
    const year = $('#releaseYear').value, search = key($('#releaseSearch').value);
    const filtered = releases.filter(release => (!year || String(release.year) === year) && (!search || key(`${release.title} ${catalogTracks.filter(track => track.release === release.title).map(track => track.title).join(' ')}`).includes(search)));
    $('#releaseCount').textContent = `${filtered.length} / ${releases.length} 项`;
    const groups = new Map();
    filtered.forEach(release => { const yearKey = String(release.year); if (!groups.has(yearKey)) groups.set(yearKey, []); groups.get(yearKey).push(release); });
    $('#timeline').innerHTML = [...groups].map(([yearKey, group]) => `<div class="year-group"><h3>${escape(yearKey)}</h3><div class="year-items">${group.map(release => {
      const songs = catalogTracks.filter(track => track.release === release.title);
      const cover = image(release.cover?.image);
      return `<article class="release"><div class="release-main"><img src="${escape(cover)}" alt="${escape(release.title)} 封面" loading="lazy"><div><p>${escape(release.date)} · ${escape(release.type || '发行')}</p><h4>${escape(release.title)}</h4>${sourceLink(release.source, '发行资料来源 ↗')}</div></div><details><summary>查看 ${songs.length} 首已录曲目</summary><ol>${songs.map(song => `<li><span class="song-name">${escape(song.title)}</span>${songLinks(song.title, localMatch(song))}</li>`).join('') || '<li>曲目待补</li>'}</ol></details></article>`;
    }).join('')}</div></div>`).join('') || '<p class="empty">没有符合条件的发行条目。请换一个关键词或年份。</p>';
  }
  function renderOst() {
    const ost = localTracks.filter(track => track.category === '影视原声 OST' && /\s-\sIU\s*$/i.test(track.title) && !isVariant(track.title));
    const unique = [...new Map(ost.map(track => [key(track.title), track])).values()];
    $('#ostCount').textContent = `${unique.length} 首站内音轨`;
    $('#ostList').innerHTML = unique.map(track => `<article class="ost-item"><div><strong>${escape(track.title.replace(/\s+-\s+IU\s*$/i, ''))}</strong><span>${escape(track.year || '年份待核对')} · ${escape(track.release || 'OST')}</span></div><span class="song-links">${musicLink(track)}${mvFor(track.title) ? `<a href="${escape(safeUrl(mvFor(track.title).url))}" target="_blank" rel="noopener noreferrer">官方 MV ↗</a>` : ''}</span></article>`).join('') || '<p class="empty">暂无可显示的 OST 音轨。</p>';
  }
  function renderConcerts() {
    $('#concertCount').textContent = `${concerts.length} 场`;
    $('#concertList').innerHTML = concerts.slice().sort((a, b) => b.date.localeCompare(a.date)).map(concert => `<article class="concert" data-concert-id="${escape(concert.id)}"><div class="concert-head"><button class="concertPhoto" type="button" data-concert-photo="${escape(concert.id)}" aria-label="查看 ${escape(concert.title)} 的图片"><img src="${escape(image(concert.cover))}" alt="${escape(concert.title)} 资料封面" loading="lazy"></button><div><span class="concert-meta">${escape(concert.date)} · 第三方曲序</span><h3>${escape(concert.title)}</h3><p>${escape(concert.subtitle || '')} · ${concert.songs.length} 首记录</p>${sourceLink(concert.source, '查看曲序来源 ↗')}</div></div><details><summary>展开曲序和相关影像</summary><ol>${concert.songs.map(song => {
      const title = song[0], local = concertLocalMatch(song);
      const hasAudioAlias = Array.isArray(song[1]) && song[1].length > 0;
      return `<li class="${hasAudioAlias ? '' : 'is-missing'}"><span class="song-name">${escape(title)}</span>${songLinks(title, local, concert.id)}${song[2] ? `<small>${escape(song[2])}</small>` : !local ? `<small>${hasAudioAlias ? '站内歌曲链接待精确对应' : '本站暂无该场音源'}</small>` : ''}</li>`;
    }).join('')}</ol></details></article>`).join('') || '<p class="empty">暂无演出曲序资料。</p>';
  }
  const viewer = $('#concertViewer');
  const gallery = concerts.slice().sort((a, b) => b.date.localeCompare(a.date));
  let galleryIndex = 0;
  function showConcertPhoto(index) {
    if (!gallery.length) return;
    galleryIndex = (index + gallery.length) % gallery.length;
    const concert = gallery[galleryIndex];
    $('#concertViewerImage').src = image(concert.cover);
    $('#concertViewerImage').alt = `${concert.title} 资料封面`;
    $('#concertViewerTitle').textContent = concert.title;
    $('#concertViewerDate').textContent = `${concert.date} · ${concert.subtitle || ''}`;
    $('#concertViewerCount').textContent = `${galleryIndex + 1} / ${gallery.length}`;
    if (!viewer.open) viewer.showModal();
  }
  $('#concertList').addEventListener('click', event => {
    const button = event.target.closest('[data-concert-photo]');
    if (button) showConcertPhoto(gallery.findIndex(item => item.id === button.dataset.concertPhoto));
  });
  $('#concertViewerClose').addEventListener('click', () => viewer.close());
  $('#concertViewerImageClose').addEventListener('click', () => viewer.close());
  $('#concertViewerPrev').addEventListener('click', () => showConcertPhoto(galleryIndex - 1));
  $('#concertViewerNext').addEventListener('click', () => showConcertPhoto(galleryIndex + 1));
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); showConcertPhoto(galleryIndex - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); showConcertPhoto(galleryIndex + 1); }
  });
  const readState = name => { try { const value = JSON.parse(localStorage.getItem(name) || 'null'); return value && typeof value === 'object' ? value : {}; } catch { return {}; } };
  const finite = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
  const time = seconds => { const minutes = Math.floor(finite(seconds) / 60); return minutes >= 60 ? `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分` : `${minutes} 分钟`; };
  let photoCatalog = null;
  function renderReport() {
    const music = readState('uaena-app-preview-v2');
    const personal = readState('uaena-personal-library-v1');
    const owned = readState('iu-photocard-owned-v1');
    const validTrackIds = new Set(localTracks.map(track => track.id));
    const favorites = [...new Set(Array.isArray(music.favorites) ? music.favorites : [])].filter(id => validTrackIds.has(id));
    const playlists = (Array.isArray(personal.playlists) ? personal.playlists : []).filter(item => item && typeof item.name === 'string');
    const stats = personal.stats && typeof personal.stats === 'object' ? personal.stats : {};
    const top = Object.entries(stats.tracks && typeof stats.tracks === 'object' ? stats.tracks : {}).map(([id, value]) => ({ track: localTracks.find(track => track.id === id), seconds: finite(value?.seconds) })).filter(item => item.track && item.seconds > 0).sort((a, b) => b.seconds - a.seconds).slice(0, 5);
    const ownedIds = new Set(Array.isArray(owned) ? owned.filter(id => typeof id === 'string') : []);
    const catalogOwned = photoCatalog ? photoCatalog.catalog.filter(item => ownedIds.has(item.id) || (item.mergedFrom?.scansId && ownedIds.has(item.mergedFrom.scansId))).length : ownedIds.size;
    const catalogTotal = photoCatalog ? ` / ${photoCatalog.catalog.length}` : '';
    $('#reportBody').innerHTML = `<div class="report-grid"><article><strong>${favorites.length}</strong><span>收藏歌曲</span></article><article><strong>${time(stats.totalSeconds)}</strong><span>累计听歌</span></article><article><strong>${Math.round(finite(stats.plays))}</strong><span>播放次数</span></article><article><strong>${playlists.length}</strong><span>自建歌单</span></article></div><div class="report-panels"><article class="report-panel"><h3>听得最多的歌曲</h3>${top.length ? `<ol>${top.map(item => `<li>${escape(item.track.displayTitle || item.track.originalTitle || item.track.title)}<span>${time(item.seconds)}</span></li>`).join('')}</ol>` : '<p>还没有本机听歌统计。播放歌曲后，这里会显示排行。</p>'}</article><article class="report-panel"><h3>小卡收藏</h3><div class="photocard-counts"><span>全部小卡 <strong>${catalogOwned}${catalogTotal}</strong></span></div><p>目录与高清扫描已合并去重。${photoCatalog ? '' : '目录总数暂未读取，当前只显示本机已标记 ID 数。'}</p><a href="./photocards.html">打开小卡收藏馆 ↗</a></article></div>`;
  }
  async function loadPhotoCatalog() {
    try {
      const response = await fetch('./data/photocards.json?v=20261218-batch36-merge');
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      if (Array.isArray(data.catalog) && Array.isArray(data.scans)) photoCatalog = data;
    } catch {}
    renderReport();
  }
  function theme() {
    const light = document.body.classList.contains('theme-light');
    $('#themeToggle').setAttribute('aria-label', light ? '切换为深色主题' : '切换为浅色主题');
    $('#themeToggle').setAttribute('aria-pressed', String(light));
  }
  $('#themeToggle').addEventListener('click', () => {
    const light = !document.body.classList.contains('theme-light');
    document.body.classList.toggle('theme-light', light);
    document.documentElement.style.colorScheme = light ? 'light' : 'dark';
    try { localStorage.setItem('iu-theme-mode-v1', light ? 'light' : 'dark'); } catch {}
    theme();
  });
  [...new Set(releases.map(release => String(release.year)))].forEach(year => $('#releaseYear').insertAdjacentHTML('beforeend', `<option value="${escape(year)}">${escape(year)}</option>`));
  $('#releaseYear').addEventListener('change', renderReleases);
  $('#releaseSearch').addEventListener('input', renderReleases);
  window.addEventListener('storage', renderReport);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderReport(); });
  theme(); renderSummary(); renderReleases(); renderOst(); renderConcerts(); renderReport(); loadPhotoCatalog();
  const wantedConcert = new URLSearchParams(location.search).get('concert');
  if (wantedConcert) {
    const target = document.querySelector(`[data-concert-id="${CSS.escape(wantedConcert)}"]`);
    if (target) { target.style.outline = '3px solid #a78bfa'; target.style.outlineOffset = '3px'; const d = target.querySelector('details'); if (d) d.open = true; target.scrollIntoView({ block: 'center' }); }
  }
})();
