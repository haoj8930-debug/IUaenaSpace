(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const limit = 36;
  const ownedKey = 'iu-photocard-owned-v1';
  const fields = ['year', 'category', 'kind', 'series'];
  let data = null, collection = 'catalog', filtered = [], shown = 0, detailRecord = null;
  let side = 'front', comparing = false, zoomed = false, opener = null;
  let storageAvailable = true, imageResults = {};

  function readOwned() {
    let raw;
    try { raw = localStorage.getItem(ownedKey); }
    catch { storageAvailable = false; return new Set(); }
    try {
      const value = JSON.parse(raw || '[]');
      return new Set(Array.isArray(value) ? value.filter(id => typeof id === 'string') : []);
    } catch { return new Set(); }
  }
  let owned = readOwned();
  const ownedHas = row => owned.has(row.id) || Boolean(row.mergedFrom?.scansId && owned.has(row.mergedFrom.scansId));
  let dark = window.uaenaInitialTheme === 'dark';
  try { if (!window.uaenaInitialTheme) dark = localStorage.getItem('iu-photocard-theme') === 'dark'; } catch {}
  const applyTheme = () => document.body.classList.toggle('dark', dark);
  applyTheme();
  $('theme').onclick = () => {
    dark = !dark;
    applyTheme();
    try { localStorage.setItem('iu-photocard-theme', dark ? 'dark' : 'light'); } catch {}
  };
  const text = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  const sizeText = size => size ? `${size[0]} × ${size[1]} px` : '';
  const formatDate = timestamp => new Intl.DateTimeFormat('zh-CN', {year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date(timestamp * 1000));
  const signedExpiry = url => {
    try { return Number(new URL(url).searchParams.get('expires')) || 0; } catch { return 0; }
  };
  const isWatermarkedPreview = url => /\/(?:watermarked|previews)\//i.test(url || '');
  const referrerPolicy = url => url.includes('daumcdn.net') ? 'origin' : 'no-referrer';

  function populate() {
    const rows = data[collection];
    const labels = {year:'所有年份', category:'所有分类', kind:'所有卡型', series:'所有系列'};
    for (const key of fields) {
      $(key).replaceChildren(new Option(labels[key], ''));
      const values = [...new Set(rows.map(row => key === 'year' ? String(row.year || '待确认') : row[key]))]
        .filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh-CN', {numeric:true}));
      for (const value of values) $(key).add(new Option(value, value));
    }
  }

  function renderChips() {
    const box = $('catChips'); if (!box || !data) return;
    const counts = {};
    for (const r of data[collection]) counts[r.category] = (counts[r.category]||0)+1;
    const order = ['专辑','演唱会','会员','代言','年历','周边','活动','其他'];
    box.replaceChildren();
    const mk = (label, val) => { const b=document.createElement('button'); b.type='button'; b.className='cat-chip'+(($('category').value===val)?' on':''); b.textContent=label; b.onclick=()=>{ $('category').value=val; render(); renderChips(); }; box.append(b); };
    mk('全部 '+data[collection].length,'');
    for (const c of order) if (counts[c]) mk(c+' '+counts[c], c);
  }
  function updateProgress() {
    if (!data) return;
    const rows = data[collection];
    const ownedCount = rows.filter(row => ownedHas(row)).length;
    const bySeries = new Map();
    for (const row of rows) {
      const group = bySeries.get(row.series) || {total:0, owned:0};
      group.total++;
      if (ownedHas(row)) group.owned++;
      bySeries.set(row.series, group);
    }
    const completed = [...bySeries.values()].filter(group => group.owned === group.total).length;
    text('ownedTotal', `已收藏 ${ownedCount} / ${rows.length}`);
    text('completedSeries', `已完成系列 ${completed} / ${bySeries.size}`);
    const selectedSeries = $('series').value;
    const progress = selectedSeries ? bySeries.get(selectedSeries) : {total:rows.length, owned:ownedCount};
    text('seriesProgress', `${selectedSeries || '当前目录'} ${progress.owned} / ${progress.total}`);
    $('seriesBar').max = progress.total || 1;
    $('seriesBar').value = progress.owned;
    if (detailRecord) {
      const group = bySeries.get(detailRecord.series);
      if (group) text('detailProgress', `本系列已收藏 ${group.owned} / ${group.total}`);
    }
    $('storageError').hidden = storageAvailable;
  }

  function render(reset = true) {
    if (!data) return;
    if (reset) {
      const tokens = $('query').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const ownership = $('ownership').value;
      filtered = data[collection].filter(row =>
        (!tokens.length || tokens.every(t => [row.title, row.series, row.id, row.category, row.kind, row.year, row.searchText || '', (row.aliases || []).join(' ')].join(' ').toLowerCase().includes(t))) &&
        fields.every(key => !$(key).value || String(key === 'year' ? row.year || '待确认' : row[key]) === $(key).value) &&
        (!$('missing').checked || !row.back) &&
        (!ownership || (ownership === 'owned') === ownedHas(row))
      ).sort((a, b) => Number(a.year || 9999) - Number(b.year || 9999) ||
        a.series.localeCompare(b.series, 'zh-CN', {numeric:true}) || a.id.localeCompare(b.id));
      shown = 0;
      $('grid').replaceChildren();
    }
    filtered.slice(shown, shown + limit).forEach((row, offset) => {
      const index = shown + offset;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'card';
      button.dataset.id = row.id;
      button.setAttribute('aria-label', `查看 ${row.title}${ownedHas(row) ? '，已收藏' : ''}`);
      const art = document.createElement('div');
      art.className = 'art';
      const img = new Image();
      img.referrerPolicy = referrerPolicy(row.front);
      img.src = row.thumbnail || row.front;
      img.alt = `${row.title} 正面`;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = () => { img.hidden = true; };
      art.append(img);
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = row.back ? '正反面' : '正面';
      art.append(badge);
      if (ownedHas(row)) {
        const saved = document.createElement('span');
        saved.className = 'owned-badge';
        saved.textContent = '已收藏';
        art.append(saved);
      }
      button.append(art);
      const title = document.createElement('h3');
      title.textContent = row.series;
      button.append(title);
      const meta = document.createElement('p');
      meta.textContent = `${row.year || '年份待确认'} · ${row.kind}`;
      button.append(meta);
      button.onclick = () => { opener = button; open(index); };
      $('grid').append(button);
    });
    shown = Math.min(shown + limit, filtered.length);
    text('count', `${filtered.length} 条收藏 · 已显示 ${shown} 条`);
    $('more').hidden = shown >= filtered.length;
    $('empty').hidden = filtered.length !== 0;
    updateProgress();
  }

  function updateNav() {
    if (!detailRecord) return;
    const index = filtered.findIndex(row => row.id === detailRecord.id);
    text('detailIndex', index < 0 ? '当前卡片不在筛选结果中' : `${index + 1} / ${filtered.length}`);
    $('prev').disabled = index <= 0;
    $('next').disabled = index < 0 || index >= filtered.length - 1;
  }

  function updateOwnedDetail() {
    if (!detailRecord) return;
    const saved = ownedHas(detailRecord);
    $('toggleOwned').setAttribute('aria-pressed', String(saved));
    $('toggleOwned').disabled = !storageAvailable;
    text('toggleOwned', saved ? '✓ 已收藏 · 点击移除' : '＋ 加入我的收藏');
  }

  function updateImageStatus() {
    const needed = comparing ? ['front', 'back'] : [side];
    const labels = {front:'正面', back:'背面'};
    text('imageStatus', needed.map(face => {
      const result = imageResults[face];
      if (!result || result === 'loading') return `${labels[face]}正在读取…`;
      if (result === 'error') return '';
      const actual = `${result[0]} × ${result[1]} px`;
      const expected = detailRecord[`${face}Size`];
      return expected ? '' : `${labels[face]} ${actual}`;
    }).join('；'));
  }

  function bindImage(image, error, face) {
    imageResults[face] = 'loading';
    image.hidden = false;
    error.hidden = true;
    image.referrerPolicy = referrerPolicy(detailRecord[face]);
    image.alt = `${detailRecord.title} ${face === 'front' ? '正面' : '背面'}`;
    image.onload = () => {
      imageResults[face] = [image.naturalWidth, image.naturalHeight];
      updateImageStatus();
    };
    image.onerror = () => {
      imageResults[face] = 'error';
      image.hidden = true;
      error.hidden = false;
      updateImageStatus();
    };
    image.src = detailRecord[face];
  }

  function labelsForFace(face) {
    const image = detailRecord[face];
    const quality = isWatermarkedPreview(image) ? '对应预览图' : '扫描图';
    return `${face === 'front' ? '正面' : '背面'} · ${quality}`;
  }

  function showFace() {
    if (!detailRecord) return;
    const first = comparing ? 'front' : side;
    $('detailArt').classList.toggle('is-compare', comparing);
    $('detailArt').classList.toggle('is-zoom', zoomed);
    $('comparePane').hidden = !comparing;
    text('detailFaceLabel', first === 'front' ? '正面' : '背面');
    bindImage($('detailImage'), $('imageError'), first);
    if (comparing) bindImage($('compareImage'), $('compareError'), 'back');
    else $('compareImage').removeAttribute('src');
    for (const face of ['front', 'back']) $(face).setAttribute('aria-pressed', String(!comparing && face === side));
    $('compare').setAttribute('aria-pressed', String(comparing));
    $('zoom').setAttribute('aria-pressed', String(zoomed));
    text('zoom', zoomed ? '适应窗口' : '原像素查看');
    const faces = comparing ? ['front', 'back'] : [side];
    text('detailSize', faces.map(face => [labelsForFace(face), sizeText(detailRecord[face + 'Size'])].filter(Boolean).join(' · ')).join(' / '));
    $('original').href = detailRecord[first];
    text('original', isWatermarkedPreview(detailRecord[first]) ? '打开预览图片 ↗' : '打开原尺寸图片 ↗');
    $('compareOriginal').hidden = !comparing;
    if (comparing) {
      $('compareOriginal').href = detailRecord.back;
      text('compareOriginal', isWatermarkedPreview(detailRecord.back) ? '打开背面预览 ↗' : '打开背面原尺寸图片 ↗');
    }
    const sources = faces.map(face => detailRecord[face + 'ImageSource']).filter(Boolean);
    $('imageSource').hidden = !sources.length;
    if (sources.length) $('imageSource').href = sources[0];
    const expiries = faces.map(face => signedExpiry(detailRecord[face])).filter(Boolean);
    const expiry = expiries.length ? Math.min(...expiries) : 0;
    text('detailLinkStatus', expiry ? `外站图片链接有效期至 ${formatDate(expiry)}` : '');
    updateImageStatus();
  }

  function open(index) {
    const row = filtered[index];
    if (!row) return;
    detailRecord = row;
    side = 'front'; comparing = false; zoomed = false; imageResults = {};
    text('detailYear', [row.year, row.kind].filter(Boolean).join(' · '));
    text('detailTitle', row.title);
    text('detailSeries', row.series);
    text('detailNote', '');
    const extraBox = $('detailExtra');
    if (extraBox) {
      extraBox.replaceChildren();
      for (const extra of row.extraImages || []) {
        const a = document.createElement('a');
        a.href = extra.path; a.target = '_blank'; a.rel = 'noopener';
        const im = document.createElement('img');
        im.src = extra.path; im.alt = extra.label || '另一角度'; im.loading = 'lazy';
        im.style.cssText = 'width:96px;border-radius:8px;display:block;margin-top:10px';
        const cap = document.createElement('span');
        cap.textContent = extra.label || '另一角度';
        a.append(im, cap); extraBox.append(a);
      }
    }
    text('detailSourceType', '');
    $('source').href = row.source;
    $('back').disabled = !row.back;
    $('compare').disabled = !row.back;
    updateOwnedDetail(); updateProgress(); updateNav(); showFace();
    if (!$('detail').open) $('detail').showModal();
  }

  function setCollection(next) {
    if (!data) return;
    collection = 'catalog';
    for (const button of document.querySelectorAll('[data-collection]'))
      button.setAttribute('aria-pressed', String(button.dataset.collection === collection));
    $('filters').reset(); populate(); renderChips(); render();
    $('scanNotice').hidden = true;
  }

  function openById(nextCollection, id) {
    if (typeof id !== 'string') return;
    const target = data.catalog.find(row => row.id === id || row.mergedFrom?.scansId === id);
    if (!target) return;
    setCollection('catalog');
    const index = filtered.findIndex(row => row.id === target.id);
    if (index < 0) return;
    opener = document.querySelector(`.card[data-id="${CSS.escape(target.id)}"]`) || $('query');
    open(index);
  }

  $('close').onclick = () => $('detail').close();
  $('detail').addEventListener('close', () => (opener?.isConnected ? opener : $('query')).focus());
  $('detail').addEventListener('click', event => {
    if (event.target !== $('detail')) return;
    const rect = $('detail').getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) $('detail').close();
  });
  $('front').onclick = () => { side = 'front'; comparing = false; showFace(); };
  $('back').onclick = () => { if (detailRecord?.back) { side = 'back'; comparing = false; showFace(); } };
  $('compare').onclick = () => { if (detailRecord?.back) { comparing = !comparing; showFace(); } };
  $('zoom').onclick = () => {
    zoomed = !zoomed;
    $('detailArt').classList.toggle('is-zoom', zoomed);
    $('zoom').setAttribute('aria-pressed', String(zoomed));
    text('zoom', zoomed ? '适应窗口' : '原像素查看');
  };
  $('openSeries').onclick = () => {
    if (!detailRecord?.series) return;
    const series = detailRecord.series;
    $('detail').close();
    $('filters').reset();
    $('series').value = series;
    render();
    $('grid').querySelector('.card')?.focus();
  };
  $('prev').onclick = () => open(filtered.findIndex(row => row.id === detailRecord?.id) - 1);
  $('next').onclick = () => open(filtered.findIndex(row => row.id === detailRecord?.id) + 1);
  $('toggleOwned').onclick = () => {
    if (!detailRecord || !storageAvailable) return;
    const next = new Set(owned);
    if (ownedHas(detailRecord)) { next.delete(detailRecord.id); if (detailRecord.mergedFrom?.scansId) next.delete(detailRecord.mergedFrom.scansId); }
    else next.add(detailRecord.id);
    try { localStorage.setItem(ownedKey, JSON.stringify([...next])); owned = next; }
    catch { storageAvailable = false; }
    render(); updateOwnedDetail(); updateNav();
  };
  $('filters').onsubmit = event => event.preventDefault();
  for (const id of ['query', ...fields, 'ownership', 'missing']) $(id).addEventListener('input', () => { render(); renderChips(); updateNav(); });
  $('clearFilters').onclick = () => { $('filters').reset(); render(); updateNav(); };
  $('more').onclick = () => render(false);
  for (const button of document.querySelectorAll('[data-collection]')) button.onclick = () => setCollection(button.dataset.collection);
  addEventListener('storage', event => {
    if (event.key !== ownedKey) return;
    owned = readOwned(); render(); updateOwnedDetail(); updateNav();
  });
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'uaena-open-photocard') return;
    if (data) openById(event.data.collection, event.data.id);
  });

  async function load() {
    try {
      $('error').hidden = true;
      const response = await fetch('./data/photocards.json?v=20261218-batch36-cardbacks');
      if (!response.ok) throw Error(response.status);
      data = await response.json();
      if (!Array.isArray(data.catalog) || !Array.isArray(data.scans)) throw Error('invalid catalog');
      text('catalogTotal', data.catalog.length);
      text('catalogBacks', data.catalog.filter(row => row.back).length);
      text('catalogMissing', data.catalog.filter(row => !row.back).length);
      for (const button of document.querySelectorAll('[data-collection]')) button.querySelector('span').textContent = data[button.dataset.collection].length;
      const params = new URLSearchParams(location.search);
      setCollection('catalog');
      const hero = data.catalog.find(row => row.front && !signedExpiry(row.front) && !isWatermarkedPreview(row.front));
      if (hero) { $('heroImage').referrerPolicy = referrerPolicy(hero.front); $('heroImage').src = hero.front; }
      if (params.get('card')) openById(collection, params.get('card'));
    } catch {
      $('error').hidden = false;
      text('count', '');
    }
  }
  $('retry').onclick = load;
  load();
})();
