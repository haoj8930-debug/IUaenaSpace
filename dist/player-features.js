/* Persistent UI and personal library. Audio stays in the live Music document. */
(() => {
  if (parent !== window) document.body.classList.add('embedded-music');
  const key = 'uaena-personal-library-v1';
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch {}
  const validIds = ids => [...new Set((Array.isArray(ids) ? ids : []).filter(id => tracks.some(t => t.id === id)))];
  let playlists = (Array.isArray(state.playlists) ? state.playlists : []).filter(p => p && typeof p.id === 'string' && typeof p.name === 'string').map(p => ({ id: p.id, name: p.name.slice(0, 60), ids: validIds(p.ids) }));
  let recent = validIds(state.recent).slice(0, 100);
  const stats = state.stats && typeof state.stats === 'object' ? state.stats : {};
  stats.totalSeconds = Math.max(0, Number(stats.totalSeconds) || 0);
  stats.plays = Math.max(0, Number(stats.plays) || 0);
  stats.tracks = stats.tracks && typeof stats.tracks === 'object' ? stats.tracks : {};
  stats.days = stats.days && typeof stats.days === 'object' ? stats.days : {};
  for (const [day, value] of Object.entries(stats.days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !value || typeof value !== 'object') { delete stats.days[day]; continue; }
    value.seconds = Math.max(0, Number(value.seconds) || 0);
    value.plays = Math.max(0, Number(value.plays) || 0);
    value.tracks = value.tracks && typeof value.tracks === 'object' ? value.tracks : {};
  }
  let activePlaylist = '', activeConcert = '', concertYear = '';
  let calendarMonth = new Date(); calendarMonth.setDate(1); calendarMonth.setHours(0, 0, 0, 0);
  let calendarDay = '';
  const settings = { size: 20, translation: true, offset: 0, blur: 0.8, transition: 'gapless', ...state.settings };
  settings.size = Math.max(16, Math.min(30, Number(settings.size) || 20));
  settings.blur = Number.isFinite(Number(settings.blur)) ? Math.max(0, Math.min(3, Number(settings.blur))) : 0.8;
  settings.offset = Math.max(-5000, Math.min(5000, Number(settings.offset) || 0));
  if (!['off', 'gapless', 'fade-2', 'fade-4', 'fade-6'].includes(settings.transition)) settings.transition = 'gapless';
  let collapsed = !!state.collapsed, sleepUntil = 0, sleepAfterSong = false;
  let root = document, host = $('.dock');
  const mini = $('.mini');
  const bubble = document.createElement('div');
  bubble.className = 'player-bubble';
  bubble.innerHTML = '<button type="button" class="bubble-expand" aria-label="显示播放控制" aria-expanded="false"><img alt="当前歌曲封面"></button><span class="bubble-controls" hidden><button type="button" class="bubble-status" aria-label="播放"></button><button type="button" class="bubble-close" aria-label="关闭小球">×</button></span>';
  document.body.append(bubble);
  const miniCover = document.createElement('button');
  miniCover.type = 'button'; miniCover.className = 'mini-cover-toggle'; miniCover.setAttribute('aria-label', '点击封面收起播放器');
  $('#minicover').before(miniCover); miniCover.append($('#minicover'));
  const dialog = document.createElement('dialog');
  dialog.className = 'player-dialog'; dialog.setAttribute('aria-labelledby', 'playerFeatureDialogTitle'); document.body.append(dialog);
  const tutorialButton = document.createElement('button');
  tutorialButton.type = 'button'; tutorialButton.className = 'tutorial-toggle'; tutorialButton.title = '使用教程';
  tutorialButton.setAttribute('aria-label', '打开使用教程'); tutorialButton.setAttribute('aria-haspopup', 'dialog');
  tutorialButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 8.5a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 1.8-2.4 3.5"/><path d="M12 16.5h.01"/></svg>';
  $('.theme').before(tutorialButton);
  const fanchantLink = document.createElement('a');
  fanchantLink.className = 'fanchant-link'; fanchantLink.href = 'https://fanchants.iutsc.com/';
  fanchantLink.target = '_blank'; fanchantLink.rel = 'noopener noreferrer'; fanchantLink.hidden = true;
  fanchantLink.title = '应援教程'; fanchantLink.setAttribute('aria-label', '应援教程（在新标签页打开）');
  fanchantLink.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 14 4 3-4 5-4-3z"/><path d="m9 14-2-4 2-5 5-2 5 4 1 5-4 4-3 1"/><path d="m10 7 2-1 3 2 1 3-2 2"/><path d="m3 3 1 1M20 2l-1 2M22 16l-2-1"/></svg>';
  const brandTitle = document.createElement('div'); brandTitle.className = 'brand-title';
  const brandName = $('.brand strong'); brandName.before(brandTitle); brandTitle.append(brandName);
  const tutorialDialog = document.createElement('dialog');
  tutorialDialog.className = 'music-tutorial'; tutorialDialog.setAttribute('aria-labelledby', 'musicTutorialTitle');
  tutorialDialog.innerHTML = `<header><h2 id="musicTutorialTitle">使用教程</h2><button type="button" class="tutorial-close" aria-label="关闭教程" autofocus>×</button></header><div class="tutorial-content" tabindex="0" aria-label="教程内容">
    <section><h3>音乐</h3><p>点击歌曲播放，点击播放器查看歌词。</p><p>黄色跟唱，蓝色应援。</p></section>
    <section><h3>歌单</h3><p>在歌曲操作中添加到歌单。</p></section>
    <section><h3>设置</h3><p>调整歌词、播放和定时。</p></section>
    <section><h3>收藏与记录</h3><p>数据保存在当前浏览器。</p></section>
  </div>`;
  document.body.append(tutorialDialog);
  tutorialButton.onclick = () => { if (!tutorialDialog.open) { tutorialDialog.showModal(); tutorialDialog.querySelector('.tutorial-content').scrollTop = 0; } };
  tutorialDialog.querySelector('.tutorial-close').onclick = () => tutorialDialog.close();
  tutorialDialog.addEventListener('close', () => tutorialButton.focus({ preventScroll: true }));
  tutorialDialog.addEventListener('click', event => {
    if (event.target !== tutorialDialog) return;
    const rect = tutorialDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) tutorialDialog.close();
  });
  const personalPanel = document.createElement('section');
  personalPanel.className = 'personal-library hidden'; $('#grid').before(personalPanel);
  const tabs = $('.tabs');
  for (const [tab, label] of [['playlists', '歌单'], ['concerts', '演唱会'], ['stats', '统计']]) {
    let button = tabs.querySelector(`[data-tab="${tab}"]`);
    if (!button) {
      button = document.createElement('button'); button.type = 'button'; button.dataset.tab = tab; button.textContent = label;
      tabs.append(button);
    }
    button.onclick = () => {
      mode = tab; query = ''; $('#searchInput').value = ''; activePlaylist = ''; activeConcert = ''; libraryRows = 4;
      tabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === button));
      $('#side').classList.remove('open'); render();
    };
  }
  for (const name of ['fanchants','concerts','albums','songs','playlists','stats']) { const tab = tabs.querySelector(`[data-tab="${name}"]`); if (tab) tabs.append(tab); }
  function persist() {
    try { localStorage.setItem(key, JSON.stringify({ playlists, recent, stats, settings, collapsed, bubbleY: parseFloat(bubble.style.top) || state.bubbleY, bubbleSide: bubble.dataset.side || state.bubbleSide })); }
    catch { toast('浏览器储存空间不足，设置暂未保存'); }
  }
  function button(label, attrs = '') { return `<button type="button" ${attrs}>${label}</button>`; }
  function showDialog(title, body, onClick, onSubmit) {
    if (dialog.open) dialog.close();
    dialog.innerHTML = `<form><header><h2 id="playerFeatureDialogTitle">${esc(title)}</h2>${button('×', 'data-close aria-label="关闭"')}</header>${body}</form>`;
    dialog.onclick = e => {
      if (e.target === dialog || e.target.closest('[data-close]')) { dialog.close(); return; }
      onClick?.(e);
    };
    dialog.querySelector('form').onsubmit = e => { e.preventDefault(); onSubmit?.(new FormData(e.target)); };
    dialog.showModal();
  }
  function editPlaylist(playlist, addedId = '') {
    showDialog(playlist ? '重命名歌单' : '新建歌单', `<label>歌单名称<input name="name" maxlength="60" required value="${esc(playlist?.name || '')}" placeholder="例如：夜晚的 IU"></label><button type="submit">保存歌单</button><p class="feature-note">保存在当前浏览器，不会同步到其他设备。</p>`, null, data => {
      const name = String(data.get('name') || '').trim();
      if (!name) { dialog.querySelector('input').setCustomValidity('请输入歌单名称'); dialog.querySelector('input').reportValidity(); return; }
      if (playlist) playlist.name = name;
      else { const p = { id: crypto.randomUUID(), name, ids: addedId ? [addedId] : [] }; playlists.push(p); activePlaylist = p.id; }
      persist(); dialog.close(); render(); toast(addedId ? '已创建歌单并添加歌曲' : '歌单已保存');
    });
    dialog.querySelector('input').oninput = e => e.target.setCustomValidity('');
  }
  function addToPlaylist(id) {
    showDialog('加入歌单', `<div class="feature-stack">${playlists.map(p => button(`${esc(p.name)} · ${p.ids.length} 首`, `data-add-playlist="${esc(p.id)}"`)).join('')}${button('＋ 新建歌单', 'data-new-playlist')}</div>`, e => {
      if (e.target.closest('[data-new-playlist]')) { editPlaylist(null, id); return; }
      const p = playlists.find(p => p.id === e.target.closest('[data-add-playlist]')?.dataset.addPlaylist);
      if (!p) return;
      if (p.ids.includes(id)) { toast('这首歌已在歌单中'); return; }
      p.ids.push(id); persist(); dialog.close(); render(); toast('已加入歌单');
    });
  }
  function nextToPlay(id) {
    const ids = playbackQueueIds().filter(item => item !== id);
    const current = tracks[selected]?.id;
    if (!ids.includes(current)) ids.unshift(current);
    ids.splice(ids.indexOf(current) + 1, 0, id);
    queueSource = 'custom'; queueIds = ids; save(); renderQueue(); toast('已安排为下一首');
  }
  function showSongMenu(id) {
    const track = tracks.find(t => t.id === id); if (!track) return;
    showDialog(titleFor(track), `<div class="feature-stack">${button('加入歌单', 'data-song-menu="playlist"')}${button('下一首播放', 'data-song-menu="next"')}${button('加入播放列表', 'data-song-menu="queue"')}</div>`, e => {
      const action = e.target.closest('[data-song-menu]')?.dataset.songMenu;
      if (!action) return; dialog.close();
      if (action === 'playlist') addToPlaylist(id);
      if (action === 'next') nextToPlay(id);
      if (action === 'queue') addTrackToQueue(id);
    });
  }
  $('#grid').addEventListener('click', e => {
    const add = e.target.closest('[data-card-action="add"]');
    if (!add) return; e.stopImmediatePropagation(); showSongMenu(add.closest('[data-id]').dataset.id);
  }, true);
  const playlistAction = document.createElement('button');
  playlistAction.type = 'button'; playlistAction.textContent = '加入歌单';
  playlistAction.onclick = () => { const id = actionTrackId; closeTrackAction(); addToPlaylist(id); };
  $('.track-action-cancel').before(playlistAction);
  const normalizeSong = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[’'“”"·・….,!?()\[\]{}<>\s_-]+/g, '');
  function resolveConcertSong(song) {
    const aliases = Array.isArray(song?.[1]) ? song[1].map(normalizeSong).filter(Boolean) : [];
    if (!aliases.length) return null;
    const candidates = tracks.filter(track => aliases.includes(normalizeSong(titleFor(track))));
    const score = track => {
      const text = `${titleFor(track)} ${track.release || ''}`.toLowerCase();
      let value = 0;
      if (/instrumental|inst\.?|japanese|live|remix|version|ver\.?/.test(text)) value += 50;
      if (/正规专辑|迷你专辑|花书签|real|palette|lilac|love poem|the winning|last fantasy|modern times|chat-shire/i.test(track.release || '')) value -= 5;
      return value;
    };
    return candidates.sort((a, b) => score(a) - score(b))[0] || null;
  }
  const liveSets = {
    'the-winning-seoul-2024-09-22': { dir:'winning-20240922', label:'THE WINNING · 2024-09-22', songs:{ 'Holssi':'holssi', 'Jam Jam':'jam-jam', 'Ah puh':'ah-puh', 'BBIBBI':'bbibbi', 'Obliviate':'obliviate', 'Celebrity':'celebrity', 'Blueming':'blueming', 'LILAC':'lilac', 'I stan U':'istan-u', 'Bye, Summer':'bye-summer', 'Havana':'havana', 'Meaning of You':'meaning-of-you', 'Through the Night':'through-the-night', 'Last Fantasy':'last-fantasy', 'Shopper':'shopper', 'Secret':'secret', 'YOU&I':'you-and-i', 'Love wins all':'love-wins-all', 'Shh..':'shh', 'Twenty-three':'twenty-three', 'Holssi（Rock ver.）':'holssi-rock', 'Bye, Summer（Bonus）':'bye-summer-bonus', 'Meaning of You（Bonus）':'meaning-of-you-bonus', 'Shh..（Bonus）':'shh-bonus', 'Holssi（Bonus）':'holssi-bonus', 'Autumn Morning（Bonus）':'autumn-morning-bonus', 'Last Night Story（Bonus）':'last-night-story-bonus' } },
    'hereh-seoul-2024': { dir:'hereh-2024', label:'HEREH · 2024 首尔', songs:{ 'Holssi':'holssi', 'Jam Jam':'jam-jam', 'Ah puh':'ah-puh', 'BBIBBI':'bbibbi', 'Obliviate':'obliviate', 'Celebrity':'celebrity', 'Blueming':'blueming', 'Coin':'coin', 'eight':'eight', 'Hold My Hand':'hold-my-hand', 'I stan U':'istan-u', 'Havana':'havana', 'Meaning of You':'meaning-of-you', 'Friday':'friday', 'strawberry moon（Acoustic ver.）':'strawberry-moon', 'Through the Night':'through-the-night', 'Shopper':'shopper', 'Above the Time':'above-the-time', 'YOU&I':'you-and-i', 'Love wins all':'love-wins-all', 'Shh..':'shh', 'Twenty-three':'twenty-three', 'Holssi（Rock ver.）':'holssi-rock', 'Twenty-three（Bonus）':'bonus-00005', 'Jam Jam（Bonus）':'bonus-00006', 'Obliviate（Bonus）':'bonus-00007', 'Coin（Bonus）':'bonus-00008', 'Shopper（Bonus）':'bonus-00009', 'Love wins all（Bonus）':'bonus-00010' } },
    'love-poem-seoul-2019': { dir:'love-poem-2019', label:'LOVE, POEM · 2019 首尔', songs:{ 'unlucky':'unlucky', 'Palette（Acoustic ver.）':'palette', 'Autumn Morning':'autumn-morning', 'Friday':'friday', 'The Secret Garden':'secret-garden', 'The Visitor':'the-visitor', 'Red Queen（New arrangement）':'red-queen', 'Jam Jam':'jam-jam', 'Twenty-three':'twenty-three', 'BBIBBI':'bbibbi', 'Hold My Hand':'hold-my-hand', 'Blueming':'blueming', 'Meaning of You':'meaning-of-you', 'Knees':'knees', 'Bad Day':'bad-day', 'Child Searching for a Star':'child-searching', 'Lullaby':'lullaby', 'Through the Night':'through-the-night', 'Sogyeok-dong':'sogyeok-dong', 'The Red Shoes':'the-red-shoes', 'Above the Time':'above-the-time', 'YOU&I':'you-and-i', 'Good Day':'good-day', 'Love poem':'love-poem' } }
  };
  function concertTrack(concert, song) {
    const base = resolveConcertSong(song), set = liveSets[concert.id], file = set?.songs[song[0]];
    if (!base || !file) return base;
    const id = `concert-${set.dir}-${file}`;
    let track = tracks.find(item => item.id === id);
    if (!track) {
      track = { ...base, id, cover: concert.cover, coverPreview: concert.coverPreview, release: `${set.label} · 现场版`, category: '演唱会', concertVariant: file === 'holssi-rock' ? 'rock' : (song[0].includes('（Bonus）') ? 'bonus' : ''), concertLabel: `${set.label}${file === 'holssi-rock' ? ' · Rock' : ''}`, chantReferenceId: base.id };
      const alignment = window.UAENA_LIVE_LYRIC_TIMINGS?.[id];
      const lyric = window.IU_LOCAL_LYRICS?.[alignment?.reference || base.id];
      if (alignment?.reference) track.chantReferenceId = alignment.reference;
      if (lyric?.lines) window.IU_LOCAL_LYRICS[id] = { ...lyric, lines: lyric.lines.map(({time, ...line}, index) => Number.isFinite(alignment?.times?.[index]) ? { ...line, time: alignment.times[index] } : line) };
      tracks.push(track);
      onlineAudio[id] = { url: `assets/audio/concerts/${set.dir}/${file}.m4a?v=20261108-cut-2` };
    }
    return track;
  }
  function resolvedConcert(concert) {
    return { ...concert, songs: concert.songs.map((song, index) => ({ index, title: song[0], note: liveSets[concert.id]?.songs[song[0]] ? '现场版' : (song[2] || ''), track: concertTrack(concert, song) })) };
  }
  for (const concert of window.UAENA_CONCERT_SETLISTS || []) if (liveSets[concert.id]) concert.songs.forEach(song => concertTrack(concert, song));
  const dayKey = (value = new Date()) => {
    const date = value instanceof Date ? value : new Date(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  const dayStats = key => {
    const day = stats.days[key] || (stats.days[key] = { seconds: 0, plays: 0, tracks: {} });
    day.seconds = Math.max(0, Number(day.seconds) || 0); day.plays = Math.max(0, Number(day.plays) || 0);
    day.tracks = day.tracks && typeof day.tracks === 'object' ? day.tracks : {};
    return day;
  };
  const shortTime = seconds => {
    const whole = Math.floor(Math.max(0, Number(seconds) || 0));
    const hours = Math.floor(whole / 3600), minutes = Math.floor(whole % 3600 / 60), remainder = whole % 60;
    return [hours ? `${hours} 小时` : '', minutes ? `${minutes} 分钟` : '', `${remainder} 秒`].filter(Boolean).join(' ');
  };
  function listeningStreak() {
    let count = 0, cursor = new Date(); cursor.setHours(12, 0, 0, 0);
    while (count < 3660) {
      const day = stats.days[dayKey(cursor)];
      if (!day || (!(Number(day.seconds) > 0) && !(Number(day.plays) > 0))) break;
      count += 1; cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }
  function renderCalendar() {
    const year = calendarMonth.getFullYear(), month = calendarMonth.getMonth();
    const first = new Date(year, month, 1), total = new Date(year, month + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    const monthDays = Object.entries(stats.days).filter(([key]) => key.startsWith(monthPrefix));
    const maxSeconds = Math.max(1, ...monthDays.map(([, day]) => Number(day.seconds) || 0));
    const monthTracks = {};
    for (const [, day] of monthDays) for (const [id, item] of Object.entries(day.tracks || {})) {
      monthTracks[id] = (monthTracks[id] || 0) + (Number(item?.seconds) || 0);
    }
    const favoriteId = Object.entries(monthTracks).sort((a, b) => b[1] - a[1])[0]?.[0];
    const favorite = tracks.find(track => track.id === favoriteId);
    const today = dayKey();
    if (!calendarDay || !calendarDay.startsWith(monthPrefix)) calendarDay = today.startsWith(monthPrefix) ? today : `${monthPrefix}01`;
    const selectedDay = stats.days[calendarDay] || { seconds: 0, plays: 0, tracks: {} };
    const selectedTracks = Object.entries(selectedDay.tracks || {}).map(([id, item]) => ({ track: tracks.find(track => track.id === id), seconds: Number(item?.seconds) || 0, plays: Number(item?.plays) || 0 })).filter(item => item.track).sort((a, b) => b.seconds - a.seconds || b.plays - a.plays);
    const cells = Array.from({ length: offset }, () => '<span class="calendar-empty"></span>');
    for (let date = 1; date <= total; date += 1) {
      const key = `${monthPrefix}${String(date).padStart(2, '0')}`, day = stats.days[key] || {};
      const seconds = Number(day.seconds) || 0;
      const level = seconds <= 0 ? 0 : Math.max(1, Math.min(4, Math.ceil(seconds / maxSeconds * 4)));
      cells.push(`<button type="button" data-calendar-day="${key}" data-level="${level}" class="${key === calendarDay ? 'is-selected' : ''}${key === today ? ' is-today' : ''}" aria-label="${month + 1}月${date}日，${shortTime(seconds)}"><span>${date}</span></button>`);
    }
    return `<section class="listening-calendar"><div class="calendar-heading"><div><small>LISTENING CALENDAR</small><h3>${year} 年 ${month + 1} 月</h3></div><div>${button('‹', 'data-calendar-move="-1" aria-label="上个月"')}${button('今天', 'data-calendar-today')}${button('›', 'data-calendar-move="1" aria-label="下个月"')}</div></div><div class="calendar-summary"><span>连续听歌 <strong>${listeningStreak()} 天</strong></span><span>本月最常听 <strong>${favorite ? esc(titleFor(favorite)) : '暂无'}</strong></span></div><div class="calendar-week"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div><div class="calendar-grid">${cells.join('')}</div><div class="calendar-detail"><h4>${Number(calendarDay.slice(5, 7))} 月 ${Number(calendarDay.slice(8, 10))} 日</h4><p>${shortTime(selectedDay.seconds)} · ${Math.round(Number(selectedDay.plays) || 0)} 次播放</p>${selectedTracks.slice(0, 5).map(item => `<button type="button" data-personal-play="${esc(item.track.id)}"><img src="${esc(coverPreviewFor(item.track))}" data-orig="${esc(coverFor(item.track))}" alt=""><span><strong>${esc(titleFor(item.track))}</strong><small>${shortTime(item.seconds)} · ${item.plays} 次</small></span></button>`).join('') || '<p class="feature-note">这一天还没有听歌记录。</p>'}</div></section>`;
  }
  const oldRender = render;
  render = function () {
    document.body.dataset.libraryMode = mode;
    document.body.classList.toggle('album-overview-open', mode === 'albums' && !libraryAlbum);
    document.body.classList.toggle('record-tracks-open', mode === 'albums' && Boolean(libraryAlbum));
    const personal = ['playlists', 'concerts', 'recent', 'stats'].includes(mode);
    const favorite = favorites.has(tracks[selected]?.id);
    for (const node of [$('.fav'), $('.mini-fav')]) node.textContent = favorite ? '♥' : '♡';
    $('.mini-fav').classList.toggle('is-favorite', favorite);
    $('.mini-fav').setAttribute('aria-pressed', String(favorite));
    $('.mini-fav').setAttribute('aria-label', favorite ? '取消收藏当前歌曲' : '收藏当前歌曲');
    if (!personal) { $('#grid').classList.remove('hidden'); oldRender(); }
    personalPanel.classList.toggle('hidden', !personal);
    $('#grid').classList.toggle('hidden', personal);
    if (!personal) return;
    $('#shelf').classList.add('hidden'); subShelf.classList.add('hidden'); more.classList.add('hidden'); $('#empty').classList.add('hidden');
    const p = playlists.find(p => p.id === activePlaylist);
    if (mode === 'concerts') {
      const concerts = (window.UAENA_CONCERT_SETLISTS || []).map(resolvedConcert).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      const concert = concerts.find(item => item.id === activeConcert);
      if (!concert) {
        const years = [...new Set(concerts.map(item => String(item.date || '').slice(0, 4)).filter(Boolean))].sort().reverse();
        const matches = concerts.filter(item => (!concertYear || String(item.date || '').startsWith(concertYear)) && `${item.title} ${item.subtitle} ${item.date}`.toLowerCase().includes(query));
        visibleTrackIds = []; $('#count').textContent = `${matches.length} 套曲序`;
        const yearChips = `<div class="concert-year-chips" role="group" aria-label="按年份筛选演唱会">${['', ...years].map(y => `<button type="button" class="concert-year-chip${y === concertYear ? ' is-active' : ''}" data-concert-year="${y}" aria-pressed="${y === concertYear}">${y || '全部'} ${y ? concerts.filter(item => String(item.date || '').startsWith(y)).length : concerts.length}</button>`).join('')}</div>`;
        personalPanel.innerHTML = `<div class="feature-toolbar"><h2>演唱会歌单</h2></div>${yearChips}<div class="concert-grid">${matches.map(item => { const available = item.songs.filter(song => song.track).length; return `<button type="button" class="concert-card" data-open-concert="${esc(item.id)}"><img src="${esc(item.coverPreview || item.cover)}" data-orig="${esc(item.cover)}" alt=""><span><small>${esc(item.date)} · ${esc(item.subtitle)}</small><strong>${esc(item.title)}</strong><em>${item.songs.length} 首</em></span></button>`; }).join('')}</div>`;
        return;
      }
      const availableIds = concert.songs.filter(song => song.track).map(song => song.track.id);
      visibleTrackIds = availableIds; $('#count').textContent = `${availableIds.length} / ${concert.songs.length} 首可播放`;
      personalPanel.innerHTML = `<div class="feature-toolbar"><button type="button" data-concert-back>← 演唱会</button><h2>${esc(concert.title)}</h2>${concert.id === 'the-winning-seoul-2024-09-22' ? '' : `<a class="concert-source" href="${esc(concert.source)}" target="_blank" rel="noopener noreferrer">曲序来源</a>`}</div><div class="concert-hero"><img src="${esc(concert.cover)}" alt=""><div><small>${esc(concert.date)} · ${esc(concert.subtitle)}</small><button type="button" data-concert-play-all>从头播放</button></div></div><ol class="concert-setlist">${concert.songs.map(song => `<li class="${song.track ? '' : 'is-missing'}"><span>${song.index + 1}</span>${song.track ? `<img class="concert-track-cover" src="${esc(coverPreviewFor(song.track))}" data-orig="${esc(coverFor(song.track))}" alt="">` : '<span class="concert-track-cover is-missing-cover" aria-hidden="true"></span>'}<button type="button" ${song.track ? `data-personal-play="${esc(song.track.id)}"` : 'disabled'}><strong>${esc(song.title)}</strong><small>${song.track ? esc(song.note || song.track.zh || song.track.release || 'IU') : ''}</small></button></li>`).join('')}</ol>`;
      return;
    }
    if (mode === 'stats') {
      const top = Object.entries(stats.tracks).map(([id, item]) => ({ track: tracks.find(t => t.id === id), seconds: Math.max(0, Number(item?.seconds) || 0), plays: Math.max(0, Number(item?.plays) || 0) })).filter(item => item.track && item.seconds > 0).sort((a, b) => b.seconds - a.seconds).slice(0, 10);
      const time = shortTime;
      visibleTrackIds = top.map(item => item.track.id); $('#count').textContent = '本机记录';
      personalPanel.innerHTML = `<div class="feature-toolbar"><h2>听歌统计</h2>${button('清空统计', 'data-clear-stats')}</div><p class="feature-note">只保存在当前浏览器，不会上传听歌记录；日历从本次更新后开始记录。</p><div class="listening-stats"><article><small>累计听歌</small><strong>${time(stats.totalSeconds)}</strong></article><article><small>播放次数</small><strong>${Math.round(stats.plays)}</strong></article><article><small>听过歌曲</small><strong>${top.length ? Object.keys(stats.tracks).filter(id => stats.tracks[id]?.seconds > 0).length : 0}</strong></article></div>${renderCalendar()}<div class="stats-ranking"><h3>最常听</h3><div class="stats-ranking-grid">${top.map((item, index) => `<button type="button" data-personal-play="${esc(item.track.id)}"><span>${index + 1}</span><img src="${esc(coverPreviewFor(item.track))}" data-orig="${esc(coverFor(item.track))}" alt=""><span><strong>${esc(titleFor(item.track))}</strong><small>${time(item.seconds)} · ${item.plays} 次</small></span></button>`).join('') || '<p class="feature-note">播放歌曲后，这里会出现你的听歌排行。</p>'}</div></div>`;
      return;
    }
    const ids = mode === 'recent' ? recent : p?.ids || [];
    const visible = ids.map(id => tracks.find(t => t.id === id)).filter(t => `${titleFor(t)} ${t.zh}`.toLowerCase().includes(query));
    visibleTrackIds = visible.map(t => t.id); $('#count').textContent = mode === 'recent' || p ? `${visible.length} 首` : `${playlists.length} 个歌单`;
    if (mode === 'playlists' && !p) {
      const matches = playlists.filter(p => p.name.toLowerCase().includes(query));
      $('#count').textContent = `${matches.length} 个歌单`;
      personalPanel.innerHTML = `<div class="feature-toolbar">${button('＋ 新建歌单', 'data-create')}</div><p class="feature-note">你的歌单保存在本浏览器。</p><div class="playlist-grid">${matches.map(p => button(`<img src="${esc(coverPreviewFor(tracks.find(t => t.id === p.ids[0]) || tracks[0]))}" data-orig="${esc(coverFor(tracks.find(t => t.id === p.ids[0]) || tracks[0]))}" alt=""><strong>${esc(p.name)}</strong><small>${p.ids.length} 首</small>`, `data-open-playlist="${esc(p.id)}"`)).join('')}</div>${matches.length ? '' : '<p class="feature-note">没有匹配的歌单。新建一个歌单，把喜欢的 IU 歌曲放在一起。</p>'}`;
      return;
    }
    personalPanel.innerHTML = `<div class="feature-toolbar">${p ? button('← 歌单', 'data-back') : ''}<h2>${esc(p?.name || '最近播放')}</h2>${p ? button('改名', 'data-rename') + button('删除', 'data-delete') : button('清空记录', 'data-clear-recent')}</div><div class="feature-toolbar">${button('播放全部', 'data-play-all')}${button('随机播放', 'data-shuffle-all')}</div><div class="personal-songs">${visible.map(t => `<div class="personal-song"><button type="button" data-personal-play="${esc(t.id)}"><img src="${esc(coverPreviewFor(t))}" data-orig="${esc(coverFor(t))}" alt=""><span><strong>${esc(titleFor(t))}</strong><small>${esc(t.zh || t.release)}</small></span></button>${button('＋', `data-song-add="${esc(t.id)}" aria-label="歌曲操作"`)}${p ? button('↑', `data-song-up="${esc(t.id)}" aria-label="向前移动"`) + button('↓', `data-song-down="${esc(t.id)}" aria-label="向后移动"`) + button('×', `data-song-remove="${esc(t.id)}" aria-label="从歌单移除"`) : ''}</div>`).join('')}</div>${visible.length ? '' : '<p class="feature-note">还没有歌曲。双击歌曲卡片，选择列表图标即可加入歌单。</p>'}`;
  };
  personalPanel.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const p = playlists.find(p => p.id === activePlaylist);
    if (b.dataset.concertYear !== undefined) { concertYear = b.dataset.concertYear; render(); return; }
    if (b.dataset.openConcert) { activeConcert = b.dataset.openConcert; render(); return; }
    if (b.hasAttribute('data-concert-back')) { activeConcert = ''; render(); return; }
    if (b.hasAttribute('data-concert-play-all')) {
      if (!visibleTrackIds.length) { toast('这套曲序暂无可播放音源'); return; }
      queueIds = [...visibleTrackIds]; queueSource = 'custom'; playbackMode = 'list'; save(); setPlaybackModeUi(); renderQueue();
      await selectTrack(tracks.findIndex(track => track.id === queueIds[0]), true); return;
    }
    if (b.dataset.calendarMove) { calendarMonth.setMonth(calendarMonth.getMonth() + Number(b.dataset.calendarMove)); calendarDay = ''; render(); return; }
    if (b.hasAttribute('data-calendar-today')) { calendarMonth = new Date(); calendarMonth.setDate(1); calendarMonth.setHours(0, 0, 0, 0); calendarDay = dayKey(); render(); return; }
    if (b.dataset.calendarDay) { calendarDay = b.dataset.calendarDay; render(); return; }
    if (b.hasAttribute('data-create')) editPlaylist();
    if (b.dataset.openPlaylist) { activePlaylist = b.dataset.openPlaylist; render(); }
    if (b.hasAttribute('data-back')) { activePlaylist = ''; render(); }
    if (b.hasAttribute('data-rename') && p) editPlaylist(p);
    if (b.hasAttribute('data-delete') && p) showDialog('删除歌单？', `<p>只删除“${esc(p.name)}”的歌单记录，不影响歌曲和收藏。</p>${button('确认删除', 'data-confirm-delete')}`, event => {
      if (!event.target.closest('[data-confirm-delete]')) return;
      playlists = playlists.filter(item => item !== p); activePlaylist = ''; persist(); dialog.close(); render();
    });
    if (b.hasAttribute('data-clear-recent')) showDialog('清空最近播放？', button('确认清空', 'data-confirm-clear'), event => {
      if (!event.target.closest('[data-confirm-clear]')) return; recent = []; persist(); dialog.close(); render();
    });
    if (b.hasAttribute('data-clear-stats')) showDialog('清空听歌统计？', `<p>这只会删除当前浏览器保存的播放时长和次数。</p>${button('确认清空', 'data-confirm-clear-stats')}`, event => {
      if (!event.target.closest('[data-confirm-clear-stats]')) return; stats.totalSeconds = 0; stats.plays = 0; stats.tracks = {}; stats.days = {}; persist(); dialog.close(); render();
    });
    if (b.dataset.songAdd) showSongMenu(b.dataset.songAdd);
    if (p && b.dataset.songRemove) { p.ids = p.ids.filter(id => id !== b.dataset.songRemove); persist(); render(); }
    const moving = b.dataset.songUp || b.dataset.songDown;
    if (p && moving) { const i = p.ids.indexOf(moving), j = i + (b.dataset.songUp ? -1 : 1); if (j >= 0 && j < p.ids.length) { [p.ids[i], p.ids[j]] = [p.ids[j], p.ids[i]]; persist(); render(); } }
    if (b.hasAttribute('data-play-all') || b.hasAttribute('data-shuffle-all')) {
      if (!visibleTrackIds.length) { toast('列表里还没有歌曲'); return; }
      queueIds = [...visibleTrackIds]; queueSource = 'custom'; playbackMode = b.hasAttribute('data-shuffle-all') ? 'shuffle' : 'list'; save(); setPlaybackModeUi();
      const id = queueIds[playbackMode === 'shuffle' ? Math.floor(Math.random() * queueIds.length) : 0]; await selectTrack(tracks.findIndex(t => t.id === id), true);
    }
    if (b.dataset.personalPlay) await playTrackFromCurrentView(b.dataset.personalPlay);
  };
  const modeBar = document.createElement('div'); modeBar.className = 'queue-modes';
  modeBar.innerHTML = [['shuffle', '⇄ 随机播放'], ['one', '↻¹ 单曲循环'], ['list', '↻ 列表循环']].map(([id, label]) => button(label, `data-queue-mode="${id}"`)).join('');
  $('.queue-list').before(modeBar);
  const saveQueueButton = document.createElement('button'); saveQueueButton.type = 'button'; saveQueueButton.className = 'queue-save'; saveQueueButton.textContent = '保存为歌单';
  $('.queue-clear').before(saveQueueButton);
  saveQueueButton.onclick = () => {
    const ids = playbackQueueIds();
    if (!ids.length) { toast('播放列表还是空的'); return; }
    editPlaylist(null); const form = dialog.querySelector('form');
    form.onsubmit = event => {
      event.preventDefault(); const data = new FormData(form), name = String(data.get('name') || '').trim();
      if (!name) { form.querySelector('input').setCustomValidity('请输入歌单名称'); form.querySelector('input').reportValidity(); return; }
      const playlist = { id: crypto.randomUUID(), name, ids: [...ids] }; playlists.push(playlist); activePlaylist = playlist.id; persist(); dialog.close(); render(); toast('播放列表已保存为歌单');
    };
  };
  const oldModeUi = setPlaybackModeUi;
  setPlaybackModeUi = function () { oldModeUi(); modeBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.queueMode === playbackMode))); };
  modeBar.onclick = e => { const value = e.target.closest('[data-queue-mode]')?.dataset.queueMode; if (value) { playbackMode = value; save(); setPlaybackModeUi(); } };
  const oldQueue = renderQueue;
  renderQueue = function () {
    oldQueue(); const rows = $('.queue-list').querySelectorAll('.queue-row');
    rows.forEach((row, index) => { const tools = document.createElement('div'); tools.className = 'queue-order'; tools.innerHTML = button('☰', 'class="queue-drag" aria-label="拖动调整顺序"') + button('↑', `data-queue-move="-1" aria-label="向前移动" ${index === 0 ? 'disabled' : ''}`) + button('↓', `data-queue-move="1" aria-label="向后移动" ${index === rows.length - 1 ? 'disabled' : ''}`); row.append(tools); });
  };
  $('.queue-list').addEventListener('click', e => {
    const b = e.target.closest('[data-queue-move]'); if (!b) return;
    e.stopImmediatePropagation(); const ids = playbackQueueIds(), i = ids.indexOf(b.closest('[data-queue-id]').dataset.queueId), j = i + Number(b.dataset.queueMove);
    if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; queueIds = ids; queueSource = 'custom'; save(); renderQueue();
  }, true);
  let queueDrag = null;
  $('.queue-list').addEventListener('pointerdown', event => {
    const handle = event.target.closest('.queue-drag'); if (!handle || event.button !== 0) return;
    const row = handle.closest('.queue-row'); queueDrag = { pointerId: event.pointerId, source: row.dataset.queueId, target: row.dataset.queueId, row };
    row.classList.add('is-dragging'); handle.setPointerCapture?.(event.pointerId); event.preventDefault();
  });
  $('.queue-list').addEventListener('pointermove', event => {
    if (!queueDrag || queueDrag.pointerId !== event.pointerId) return;
    const doc = $('.queue-list').ownerDocument, target = doc.elementFromPoint(event.clientX, event.clientY)?.closest('.queue-row');
    $('.queue-list').querySelectorAll('.is-drop-target').forEach(row => row.classList.remove('is-drop-target'));
    if (target) { queueDrag.target = target.dataset.queueId; target.classList.add('is-drop-target'); }
    event.preventDefault();
  });
  function finishQueueDrag(event) {
    if (!queueDrag || queueDrag.pointerId !== event.pointerId) return;
    const { source, target } = queueDrag; queueDrag.row.classList.remove('is-dragging'); $('.queue-list').querySelectorAll('.is-drop-target').forEach(row => row.classList.remove('is-drop-target')); queueDrag = null;
    if (source === target) return;
    const ids = playbackQueueIds(), from = ids.indexOf(source), to = ids.indexOf(target); if (from < 0 || to < 0) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]); queueIds = ids; queueSource = 'custom'; save(); renderQueue(); toast('播放顺序已调整');
  }
  $('.queue-list').addEventListener('pointerup', finishQueueDrag); $('.queue-list').addEventListener('pointercancel', finishQueueDrag);
  function applySettings() {
    $('#lyrics').style.setProperty('--lyric-size', `${settings.size}px`);
    $('#lyrics').style.setProperty('--lyric-blur', `${settings.blur}px`);
    $('#lyrics').style.setProperty('--lyric-dim', String(1 - 0.52 * Math.min(settings.blur / 0.8, 1)));
    $('#lyrics').classList.toggle('hide-translation', !settings.translation);
    if (currentAudio) syncLyricsAt(currentAudio.currentTime, true);
  }
  function showSettings() {
    showDialog('播放与歌词设置', `<label>歌曲衔接<select name="transition"><option value="off" ${settings.transition === 'off' ? 'selected' : ''}>普通切换</option><option value="gapless" ${settings.transition === 'gapless' ? 'selected' : ''}>无缝播放（推荐）</option>${[2, 4, 6].map(n => `<option value="fade-${n}" ${settings.transition === `fade-${n}` ? 'selected' : ''}>淡入淡出 ${n} 秒</option>`).join('')}</select></label><p class="feature-note">无缝播放会提前缓冲下一首；淡入淡出会让两首歌短暂重叠。</p><label>歌词字号<select name="size">${[16, 18, 20, 24, 28, 30].map(n => `<option value="${n}" ${settings.size === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>其他歌词虚化程度<select name="blur"><option value="0" ${settings.blur === 0 ? 'selected' : ''}>关闭</option><option value="0.4" ${settings.blur === 0.4 ? 'selected' : ''}>轻微</option><option value="0.8" ${settings.blur === 0.8 ? 'selected' : ''}>适中</option><option value="1.5" ${settings.blur === 1.5 ? 'selected' : ''}>较强</option><option value="3" ${settings.blur === 3 ? 'selected' : ''}>强</option></select></label><label><input name="translation" type="checkbox" ${settings.translation ? 'checked' : ''}>显示翻译</label><label>歌词同步微调（毫秒，正值提前）<input name="offset" type="number" inputmode="decimal" min="-5000" max="5000" step="1" value="${settings.offset}"></label><label>定时停止<select name="sleep"><option value="keep">${sleepAfterSong ? '当前歌曲结束停止' : sleepUntil ? `剩余约 ${Math.max(1, Math.ceil((sleepUntil - Date.now()) / 60000))} 分钟` : '未开启'}</option><option value="0">关闭定时</option><option value="15">15 分钟</option><option value="30">30 分钟</option><option value="60">60 分钟</option><option value="end">当前歌曲结束</option></select></label><button type="submit">保存设置</button>`, null, data => {
      settings.size = Number(data.get('size')); settings.blur = Math.max(0, Math.min(3, Number(data.get('blur')) || 0)); settings.translation = data.has('translation'); settings.offset = Math.max(-5000, Math.min(5000, Number(data.get('offset')) || 0)); settings.transition = String(data.get('transition') || 'gapless');
      const sleep = data.get('sleep'); if (sleep !== 'keep') { sleepAfterSong = sleep === 'end'; sleepUntil = Number(sleep) > 0 ? Date.now() + Number(sleep) * 60000 : 0; }
      persist(); applySettings(); dialog.close(); updateSleepUi(); toast('设置已保存');
    });
  }
  const settingsButton = document.createElement('button'); settingsButton.type = 'button'; settingsButton.className = 'player-settings'; settingsButton.textContent = '设置'; settingsButton.onclick = showSettings;
  $('.queue-close').before(settingsButton);
  const lyricSettings = settingsButton.cloneNode(true); lyricSettings.classList.add('lyric-settings'); lyricSettings.onclick = showSettings; $('#side .close').before(lyricSettings);
  const lyricTransport = document.createElement('button'); lyricTransport.type = 'button'; lyricTransport.className = 'lyric-transport'; lyricTransport.setAttribute('aria-label', '播放'); lyricTransport.title = '播放'; lyricTransport.textContent = '▶'; lyricTransport.onclick = () => playCurrent(); $('#side').prepend(lyricTransport);
  const coverControls = document.createElement('div'); coverControls.className = 'lyric-cover-controls'; coverControls.id = 'lyricArtwork';
  coverControls.innerHTML = '<button type="button" class="lyric-prev" aria-label="上一首"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M18 5 8 12l10 7Z"/></svg></button><button type="button" class="lyric-cover-play" aria-label="播放"><span class="lyric-cover-status" aria-hidden="true">▶</span></button><button type="button" class="lyric-next" aria-label="下一首"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M6 5l10 7-10 7Z"/></svg></button>';
  $('#cover').before(coverControls); coverControls.querySelector('.lyric-cover-play').prepend($('#cover'));
  coverControls.querySelector('.lyric-prev').onclick = () => stepTrack(-1);
  coverControls.querySelector('.lyric-next').onclick = () => stepTrack(1);
  let suppressCoverClickUntil = 0;
  const coverPlay = coverControls.querySelector('.lyric-cover-play');
  coverPlay.onclick = () => { if (performance.now() >= suppressCoverClickUntil) playCurrent(); };
  const lyricOnlyButton = document.createElement('button'); lyricOnlyButton.type = 'button'; lyricOnlyButton.className = 'lyric-only-toggle';
  lyricOnlyButton.setAttribute('aria-controls', 'lyricArtwork');
  lyricOnlyButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 14 7-7 7 7"/></svg>';
  lyricSettings.before(lyricOnlyButton);
  function setLyricsOnly(value) {
    $('#side').classList.toggle('lyrics-only', value);
    lyricOnlyButton.setAttribute('aria-expanded', String(!value));
    lyricOnlyButton.setAttribute('aria-label', value ? '显示封面和播放控制' : '隐藏封面，只看歌词');
    lyricOnlyButton.title = value ? '显示封面' : '纯歌词';
  }
  lyricOnlyButton.onclick = () => setLyricsOnly(!$('#side').classList.contains('lyrics-only'));
  let artworkDrag = null;
  coverPlay.addEventListener('pointerdown', e => { if (e.button === 0) artworkDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; });
  coverPlay.addEventListener('pointermove', e => {
    if (!artworkDrag || artworkDrag.id !== e.pointerId) return;
    const dy = e.clientY - artworkDrag.y, dx = e.clientX - artworkDrag.x;
    if (Math.hypot(dx, dy) > 10) { artworkDrag.moved = true; coverPlay.setPointerCapture(e.pointerId); }
    if (!artworkDrag.moved) return;
    e.preventDefault(); coverPlay.style.setProperty('--cover-drag', `${Math.max(-64, Math.min(0, dy))}px`);
  });
  function finishArtworkDrag(e) {
    if (!artworkDrag || artworkDrag.id !== e.pointerId) return;
    const dy = e.clientY - artworkDrag.y, dx = e.clientX - artworkDrag.x;
    if (artworkDrag.moved) suppressCoverClickUntil = performance.now() + 600;
    if (e.type === 'pointerup' && dy < -48 && Math.abs(dy) > Math.abs(dx)) setLyricsOnly(true);
    artworkDrag = null; coverPlay.style.removeProperty('--cover-drag');
  }
  coverPlay.addEventListener('pointerup', finishArtworkDrag); coverPlay.addEventListener('pointercancel', finishArtworkDrag);
  setLyricsOnly(false);
  const lyricProgress = document.createElement('div'); lyricProgress.className = 'lyric-progress';
  lyricProgress.innerHTML = '<input type="range" min="0" max="1000" step="1" value="0" aria-label="歌词页播放进度"><div><time class="lyric-elapsed">0:00</time><time class="lyric-duration">0:00</time></div>';
  coverControls.after(lyricProgress);
  let seeking = false;
  const lyricSeek = lyricProgress.querySelector('input');
  lyricSeek.addEventListener('pointerdown', () => { seeking = true; });
  lyricSeek.addEventListener('pointerup', () => { seeking = false; syncProgress(); });
  lyricSeek.addEventListener('pointercancel', () => { seeking = false; syncProgress(); });
  lyricSeek.oninput = () => {
    if (!currentAudio || !Number.isFinite(currentAudio.duration) || currentAudio.duration <= 0) return;
    currentAudio.currentTime = Number(lyricSeek.value) / 1000 * currentAudio.duration;
    lyricSeek.style.setProperty('--seek-progress', `${Number(lyricSeek.value) / 10}%`);
    syncProgress(); syncLyricsAt(currentAudio.currentTime, true);
  };
  function syncLyricsVisibility() { root.body.classList.toggle('lyrics-open', $('#side').classList.contains('open')); }
  new MutationObserver(syncLyricsVisibility).observe($('#side'), { attributes: true, attributeFilter: ['class'] });
  function updateSleepUi() { const label = sleepAfterSong ? '本首结束停止' : sleepUntil ? `定时 ${Math.max(1, Math.ceil((sleepUntil - Date.now()) / 60000))} 分钟` : '设置'; settingsButton.textContent = label; lyricSettings.textContent = label; }
  function checkSleep() { if (sleepUntil && Date.now() >= sleepUntil) { sleepUntil = 0; ++transitionToken; currentAudio?.pause(); if (crossfadeAudio && crossfadeAudio !== currentAudio) crossfadeAudio.pause(); crossfadeAudio = null; updateSleepUi(); toast('已按定时停止播放'); } }
  setInterval(() => { checkSleep(); updateSleepUi(); }, 1000);
  document.addEventListener('visibilitychange', checkSleep);
  const oldEnded = handleEnded;
  handleEnded = async function () { if (sleepAfterSong || (sleepUntil && Date.now() >= sleepUntil)) { sleepAfterSong = false; sleepUntil = 0; setPlayingUi(false); updateSleepUi(); toast('已按定时停止播放'); return; } await oldEnded(); };
  const oldPlaying = setPlayingUi;
  let lastCountedPlay = '', lastCountedAt = 0, lastStatPosition = 0, lastStatTrack = '', lastStatWall = 0, lastStatsSave = 0;
  setPlayingUi = function (playing) {
    collectListeningTime(!playing);
    oldPlaying(playing); bubble.classList.toggle('is-playing', playing);
    const label = playing ? '暂停' : '播放';
    bubble.querySelector('.bubble-status').innerHTML = playing ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>' : '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13c0 .8.9 1.3 1.6.9l10-6.5c.6-.4.6-1.4 0-1.8l-10-6.5C8.9 4.2 8 4.7 8 5.5z"/></svg>';
    bubble.querySelector('.bubble-status').setAttribute('aria-label', label);
    coverControls.querySelector('.lyric-cover-play').setAttribute('aria-label', label);
    coverControls.querySelector('.lyric-cover-status').textContent = playing ? 'Ⅱ' : '▶'; lyricTransport.textContent = playing ? '❚❚' : '▶'; lyricTransport.setAttribute('aria-label', label); lyricTransport.title = label;
    if (playing) {
      const id = tracks[selected]?.id;
      recent = [id, ...recent.filter(item => item !== id)].slice(0, 100);
      if (id && (id !== lastCountedPlay || Date.now() - lastCountedAt > 30000)) {
        stats.plays += 1; stats.tracks[id] = stats.tracks[id] || { seconds: 0, plays: 0 };
        stats.tracks[id].plays += 1;
        const today = dayStats(dayKey()); today.plays += 1; today.tracks[id] = today.tracks[id] || { seconds: 0, plays: 0 }; today.tracks[id].plays += 1;
        lastCountedPlay = id; lastCountedAt = Date.now();
      }
      persist(); if (mode === 'recent' || mode === 'stats') render();
    }
  };
  function collectListeningTime(flushPaused = false) {
    const now = Date.now(), audio = currentAudio, id = tracks[selected]?.id;
    const position = Number(audio?.currentTime) || 0;
    if (!audio || !id || (audio.paused && !flushPaused)) {
      lastStatTrack = id || ''; lastStatPosition = position; lastStatWall = now; return;
    }
    if (id !== lastStatTrack || !lastStatWall) {
      lastStatTrack = id; lastStatPosition = position; lastStatWall = now; return;
    }
    const delta = position - lastStatPosition;
    const elapsed = Math.max(0, (now - lastStatWall) / 1000);
    lastStatPosition = position; lastStatWall = now;
    // A jump in the media timeline is a seek, not listening time.
    if (audio.seeking || !(delta > 0) || delta > elapsed * (audio.playbackRate || 1) + 0.75) return;
    stats.totalSeconds += delta; stats.tracks[id] = stats.tracks[id] || { seconds: 0, plays: 0 }; stats.tracks[id].seconds += delta;
    const today = dayStats(dayKey()); today.seconds += delta; today.tracks[id] = today.tracks[id] || { seconds: 0, plays: 0 }; today.tracks[id].seconds += delta;
    if (now - lastStatsSave > 15000 || flushPaused) { lastStatsSave = now; persist(); if (mode === 'stats') render(); }
  }
  setInterval(collectListeningTime, 1000);
  window.addEventListener('pagehide', () => { collectListeningTime(); persist(); });
  let nextPreloader = createPreparedAudio(); nextPreloader.preload = 'auto';
  function targetIndex(delta = 1) {
    const ids = playbackQueueIds();
    if (!ids.length) {
      if (playbackMode === 'shuffle' && delta > 0 && tracks.length > 1) return (selected + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length;
      return (selected + delta + tracks.length) % tracks.length;
    }
    const position = ids.indexOf(tracks[selected]?.id);
    const shift = playbackMode === 'shuffle' && delta > 0 && ids.length > 1 ? 1 + Math.floor(Math.random() * (ids.length - 1)) : delta;
    const id = ids[(Math.max(position, 0) + shift + ids.length) % ids.length];
    return tracks.findIndex(track => track.id === id);
  }
  async function preloadNextTrack() {
    const currentId = tracks[selected]?.id;
    if (playbackMode === 'one') return;
    const next = tracks[targetIndex(1)];
    const source = next ? await srcFor(next) : '';
    if (!source || tracks[selected]?.id !== currentId) return;
    const absolute = new URL(source, location.href).href;
    if (nextPreloader.src !== absolute) { nextPreloader.src = source; nextPreloader.load(); }
  }
  const oldChoose = choose;
  choose = async function (...args) { await oldChoose(...args); const bubbleImg = bubble.querySelector('img'); bubbleImg.dataset.orig = coverFor(tracks[selected]); delete bubbleImg.dataset.fellBack; bubbleImg.src = coverPreviewFor(tracks[selected]); bubble.title = `${titleFor(tracks[selected])} · 展开播放器`; syncProgress(); preloadNextTrack().catch(() => {}); };
  const oldProgress = syncProgress;
  let transitionToken = 0, crossfadeAudio = null;
  const fadeSeconds = () => settings.transition.startsWith('fade-') ? Number(settings.transition.slice(5)) || 0 : 0;
  async function transitionTo(index, seconds = 0) {
    if (index < 0 || index >= tracks.length) return false;
    const nextTrack = tracks[index], source = await srcFor(nextTrack);
    if (!source) { toast('下一首暂无音源'); return false; }
    const token = ++transitionToken, oldAudio = currentAudio, oldIndex = selected, absolute = new URL(source, location.href).href;
    let nextAudio;
    if (nextPreloader.src === absolute) {
      nextAudio = nextPreloader; bindAudioEvents(nextAudio); nextPreloader = createPreparedAudio();
    } else nextAudio = createPreparedAudio(source);
    nextAudio.volume = seconds > 0 && oldAudio && !oldAudio.paused ? 0 : 1;
    resetBufferStatus();
    suppressChooseAudioPreparation = true; currentAudio = nextAudio;
    try { await choose(index, false); } finally { suppressChooseAudioPreparation = false; }
    try { await nextAudio.play(); }
    catch (error) {
      if (token === transitionToken && oldAudio) {
        resetBufferStatus();
        currentAudio = oldAudio; oldAudio.volume = 1; suppressChooseAudioPreparation = true;
        try { await choose(oldIndex, false); } finally { suppressChooseAudioPreparation = false; }
      }
      nextAudio.remove(); showPlaybackError(error, nextAudio); return false;
    }
    if (!oldAudio || oldAudio === nextAudio) { nextAudio.volume = 1; return true; }
    if (!(seconds > 0) || oldAudio.paused) {
      oldAudio.pause(); oldAudio.remove(); nextAudio.volume = 1; return true;
    }
    const started = Date.now(), duration = seconds * 1000;
    await new Promise(resolve => {
      let timer = 0;
      const tick = () => {
        if (token !== transitionToken) { clearInterval(timer); resolve(); return; }
        const progress = Math.min(1, (Date.now() - started) / duration);
        oldAudio.volume = Math.max(0, 1 - progress); nextAudio.volume = Math.min(1, progress);
        if (progress >= 1) { clearInterval(timer); resolve(); }
      };
      timer = setInterval(tick, 50); tick();
    });
    oldAudio.pause(); oldAudio.volume = 1; oldAudio.remove(); nextAudio.volume = 1;
    return true;
  }
  const immediateStep = stepTrack;
  stepTrack = async function (delta) {
    const playing = Boolean(currentAudio && !currentAudio.paused);
    if (!playing || settings.transition === 'off') { await immediateStep(delta); return; }
    await transitionTo(targetIndex(delta), fadeSeconds());
  };
  const sleepAwareEnded = handleEnded;
  handleEnded = async function () {
    if (settings.transition === 'off' || playbackMode === 'one' || sleepAfterSong || (sleepUntil && Date.now() >= sleepUntil)) { await sleepAwareEnded(); return; }
    await transitionTo(targetIndex(1), 0);
  };
  syncProgress = function () {
    oldProgress(); const value = Number($('.mini-progress').value);
    bubble.style.setProperty('--progress', `${value / 10}%`);
    const duration = Number.isFinite(currentAudio?.duration) ? currentAudio.duration : 0;
    const position = currentAudio?.currentTime || 0;
    const time = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
    if (!seeking) lyricSeek.value = String(value);
    lyricSeek.disabled = duration <= 0; lyricSeek.style.setProperty('--seek-progress', `${Number(lyricSeek.value) / 10}%`);
    lyricProgress.querySelector('.lyric-elapsed').textContent = time(position);
    lyricProgress.querySelector('.lyric-duration').textContent = time(duration);
    checkSleep();
    const fade = fadeSeconds(), remaining = duration - position;
    if (fade > 0 && playbackMode !== 'one' && !sleepAfterSong && !(sleepUntil && Date.now() >= sleepUntil) && currentAudio && !currentAudio.paused && currentAudio !== crossfadeAudio && remaining > .15 && remaining <= fade) {
      crossfadeAudio = currentAudio;
      transitionTo(targetIndex(1), Math.min(fade, Math.max(.15, remaining))).catch(() => {});
    }
  };
  function setCollapsed(value) { collapsed = value; mini.classList.toggle('player-collapsed', value); bubble.hidden = !value; persist(); }
  miniCover.setAttribute('aria-label', '查看歌词');
  miniCover.onclick = e => { e.stopPropagation(); if (root === document || root.body.dataset.activeView === 'music') mini.querySelector('.meta')?.click(); else setCollapsed(true); };
  let drag = null, suppressClick = false;
  function positionBubble(x, y) {
    const view = bubble.ownerDocument.defaultView, width = view.innerWidth, height = view.innerHeight;
    const side = x < width / 2 ? 'left' : 'right'; bubble.dataset.side = side;
    bubble.style.left = side === 'left' ? '12px' : `${Math.max(12, width - 72)}px`;
    bubble.style.top = `${Math.max(12, Math.min(y, height - 150))}px`;
  }
  bubble.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('.bubble-controls')) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: bubble.offsetLeft, top: bubble.offsetTop, moved: false }; suppressClick = false; });
  bubble.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) { drag.moved = true; bubble.setPointerCapture(e.pointerId); } if (!drag.moved) return; e.preventDefault(); bubble.style.left = `${drag.left + dx}px`; bubble.style.top = `${drag.top + dy}px`; });
  function endDrag(e) { if (!drag || drag.id !== e.pointerId) return; suppressClick = drag.moved; positionBubble(bubble.offsetLeft + 30, bubble.offsetTop); drag = null; persist(); }
  bubble.addEventListener('pointerup', endDrag); bubble.addEventListener('pointercancel', endDrag);
  bubble.onclick = e => { if (suppressClick) { suppressClick = false; return; } if (e.target.closest('.bubble-status')) { e.stopPropagation(); playCurrent(); return; } if (e.target.closest('.bubble-close')) { e.stopPropagation(); bubble.hidden = true; bubble.querySelector('.bubble-controls').hidden = true; bubble.querySelector('.bubble-expand').setAttribute('aria-expanded', 'false'); return; } const controls = bubble.querySelector('.bubble-controls'); controls.hidden = !controls.hidden; bubble.querySelector('.bubble-expand').setAttribute('aria-expanded', String(!controls.hidden)); };
  bubble.oncontextmenu = e => e.preventDefault(); bubble.ondragstart = e => e.preventDefault();
  function resizeBubble() { const view = bubble.ownerDocument.defaultView; positionBubble(bubble.dataset.side === 'left' ? 0 : view.innerWidth, parseFloat(bubble.style.top) || Number(state.bubbleY) || view.innerHeight / 2 - 26); }
  bubble.dataset.side = state.bubbleSide || 'right'; resizeBubble(); window.addEventListener('resize', resizeBubble);
  window.UAENA_PLAYER = {
    lyricOffset: () => settings.offset,
    pause: () => currentAudio?.pause(),
    mount(target) {
      if (root === target) return; root = target;
      host = target.createElement('div'); host.className = 'player-host'; target.body.append(host); host.append(target.adoptNode(mini));
      for (const node of [bubble, $('.queue-sheet'), $('.track-action'), $('.toast'), dialog, tutorialDialog]) target.body.append(target.adoptNode(node));
      target.defaultView.addEventListener('resize', resizeBubble); target.addEventListener('visibilitychange', checkSleep);
      target.addEventListener('contextmenu', e => { if (e.target.closest('.player-host,.queue-sheet,.track-action,.player-bubble')) e.preventDefault(); });
      target.addEventListener('dragstart', e => { if (e.target.closest('.player-host,.queue-sheet,.track-action,.player-bubble')) e.preventDefault(); });
      resizeBubble();
      let previousView = '';
      let visitedMusic = false;
      const syncView = () => {
        const view = target.body.dataset.activeView || 'home';
        if (view === previousView) return;
        previousView = view;
        const controls = bubble.querySelector('.bubble-controls');
        controls.hidden = true;
        bubble.querySelector('.bubble-expand').setAttribute('aria-expanded', 'false');
        if (view === 'music') { visitedMusic = true; setCollapsed(false); }
        else if (visitedMusic || (currentAudio && !currentAudio.paused)) setCollapsed(true);
        else { bubble.hidden = true; mini.classList.add('player-collapsed'); }
      };
      new MutationObserver(syncView).observe(target.body, { attributes: true, attributeFilter: ['data-active-view'] });
      syncView(); syncLyricsVisibility();
    }
  };
  applySettings(); setPlaybackModeUi(); renderQueue(); setCollapsed(parent === window ? false : collapsed); const bubbleImg = bubble.querySelector('img'); bubbleImg.dataset.orig = coverFor(tracks[selected]); delete bubbleImg.dataset.fellBack; bubbleImg.src = coverPreviewFor(tracks[selected]); setPlayingUi(Boolean(currentAudio && !currentAudio.paused));
  if (parent !== window) parent.postMessage({ type: 'uaena-player-ready' }, location.origin);
})();
