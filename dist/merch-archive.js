(() => {
  let theme;
  try { theme = localStorage.getItem('iu-theme-mode-v1'); } catch {}
  if (theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('theme-dark');
  }

  const page = document.querySelector('#merchPage');
  const viewer = document.querySelector('#viewer');
  const large = document.querySelector('#large-picture');
  const caption = document.querySelector('#picture-caption');
  const previous = document.querySelector('#previous');
  const next = document.querySelector('#next');
  const categories = JSON.parse(document.querySelector('#merchIndex').textContent);
  let photos = [];
  let active = 0;
  let detailRequest;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function link(text, href, external = false) {
    const node = element('a', text);
    node.href = href;
    if (external) {
      node.target = '_blank';
      node.rel = 'noopener noreferrer';
    }
    return node;
  }


  /* batch55b: album type labels (正规一..五/迷你一..六/花书签一..三/OST/黑胶) + filter tags.
     Japanese releases are labelled 日版… and appear under 全部 only (no extra filter). */
  const ALBUM_TYPES = {
    'album-unknown-person': ['正规六', ['正规']],
    'album-251': ['花书签三', ['花书签']],
    'album-257': ['迷你六', ['迷你']],
    'edam-1000001955': ['花书签一 · 黑胶', ['花书签', '黑胶']],
    'bv1pt411b7me': ['OST · 黑胶', ['OST', '黑胶']],
    'bv1rk4y1l7tl': ['OST · 黑胶', ['OST', '黑胶']],
    'album-259': ['特别迷你', ['迷你']],
    'album-184': ['正规五', ['正规']],
    'album-256': ['迷你五', ['迷你']],
    'album-250': ['花书签二', ['花书签']],
    'album-183': ['正规四', ['正规']],
    'album-255': ['迷你四', ['迷你']],
    'album-249': ['花书签一', ['花书签']],
    'album-174': ['日版迷你', []],
    'album-177': ['日版单曲', []],
    'album-181': ['正规三', ['正规']],
    'album-182': ['正规三再版', ['正规']],
    'album-175': ['日版单曲', []],
    'album-176': ['日版单曲', []],
    'jp-one': ['日版礼盒', []],
    'album-258': ['迷你三扩展', ['迷你']],
    'album-178': ['日版精选迷你', []],
    'album-180': ['正规二', ['正规']],
    'album-254': ['迷你三', ['迷你']],
    'album-253': ['迷你二', ['迷你']],
    'album-179': ['正规一', ['正规']],
    'album-252': ['迷你一', ['迷你']],
    'jp-iu': ['日版精选迷你', []]
  };
  const albumLabel = row => ALBUM_TYPES[row.id]?.[0] || '';
  const albumTags = row => ALBUM_TYPES[row.id]?.[1] || [];
  const priceShort = row => {
    const p = row.price || '';
    if (!p) return '';
    if (p.startsWith('非卖品')) return '非卖品（赠品）';
    if (p.includes('未公布')) return '标价未公布';
    const first = p.match(/[₩¥][\d,]+/);
    return first ? first[0] : p.replace('官方标价：', '');
  };
  const aspectByCategory = {calendars:'1-1',members:'1-1',entry:'1-1',souvenirs:'1-1',venue:'1-1',cities:'1-1',albums:'1-1',vinyl:'1-1','concert-media':'1-1',other:'1-1'};
  const withFallback = (img, orig) => { img.onerror = () => { if (orig && img.src !== new URL(orig, location.href).href) { img.src = orig; } else { img.onerror = null; img.style.display = 'none'; if (img.parentElement) img.parentElement.style.display = 'none'; } }; return img; };
  function tile(text, href, subtitle, cardImage, aspect, cardPreview, overlay) {
    const anchor = link('', href);
    anchor.className = 'campaign card-tile' + (overlay ? ' overlay' : '');
    if (cardImage) {
      const media = element('span', '', 'card-media aspect-' + (aspect || '4-5'));
      const img = element('img');
      img.src = cardPreview || cardImage; withFallback(img, cardImage); img.alt = text; img.loading = 'lazy'; img.decoding = 'async';
      media.append(img); anchor.append(media);
    }
    const name = element('span', '', 'merch-link-label card-label');
    name.append(element('span', text, 'campaign-name'));
    name.append(element('small', subtitle || '\u00a0'));
    anchor.append(name);
    return anchor;
  }
  function detailsBlock(details) {
    if (!details || !Object.keys(details).length) return null;
    const dl = element('dl', '', 'merch-details');
    for (const [label, value] of Object.entries(details)) {
      if (!value || label === 'not_found') continue;
      const row = element('div');
      row.append(element('dt', label), element('dd', Array.isArray(value) ? value.join('、') : String(value)));
      dl.append(row);
    }
    return dl;
  }

  function showPhoto(index) {
    active = index;
    const photo = photos[index];
    large.src = photo.image;
    large.alt = photo.caption;
    caption.textContent = `${index + 1} / ${photos.length} · ${photo.caption}`;
    previous.disabled = index === 0;
    next.disabled = index === photos.length - 1;
    viewer.scrollTop = 0;
  }

  previous.onclick = () => showPhoto(active - 1);
  next.onclick = () => showPhoto(active + 1);
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' && !previous.disabled) previous.click();
    if (event.key === 'ArrowRight' && !next.disabled) next.click();
  });
  viewer.addEventListener('close', () => {
    if (!viewer.open) large.removeAttribute('src');
  });

  function figure(photo, index) {
    const container = element('figure', '', 'photo');
    const zoom = element('button');
    zoom.type = 'button';
    zoom.setAttribute('aria-label', '查看 ' + photo.caption);
    const thumb = element('img');
    thumb.alt = photo.caption;
    thumb.loading = index === 0 ? 'eager' : 'lazy';
    thumb.decoding = 'async';
    thumb.src = photo.preview || photo.image; withFallback(thumb, photo.image);
    const label = element('figcaption', photo.caption);
    if (photo.source) label.append(document.createElement('br'), link('图片出处', photo.source, true));
    zoom.append(thumb);
    zoom.onclick = () => { showPhoto(index); viewer.showModal(); };
    container.append(zoom, label);
    return container;
  }

  function renderItem(item) {
    const children = [];
    if (item.summary) children.push(element('p', item.summary, 'merch-summary'));
    const details = detailsBlock(item.details);
    if (details) children.push(details);
    photos = [...item.photos];
    for (const sub of item.subItems || []) photos.push(...sub.photos);
    let offset = 0;
    const addGroups = (list, start) => {
      const groups = new Map();
      list.forEach((photo, i) => {
        if (!groups.has(photo.type)) groups.set(photo.type, []);
        groups.get(photo.type).push(figure(photo, start + i));
      });
      for (const [type, figures] of groups) {
        const section = element('section', '', 'gallery-group');
        const grid = element('div', '', 'campaigns');
        grid.append(...figures);
        section.append(element('h2', type, 'gallery-title'), grid);
        children.push(section);
      }
    };
    addGroups(item.photos, 0);
    offset = item.photos.length;
    if (item.subItems?.length) {
      children.push(element('h2', item.subItemsTitle || '会员限定商品', 'gallery-title subitems-title'));
      for (const sub of item.subItems) {
        const section = element('section', '', 'gallery-group subitem');
        section.append(element('h3', sub.title + (sub.year ? ' · ' + sub.year : ''), 'subitem-title'));
        if (sub.summary) section.append(element('p', sub.summary, 'merch-summary'));
        const subDetails = detailsBlock(sub.details);
        if (subDetails) section.append(subDetails);
        children.push(section);
        const before = children.length;
        addGroups(sub.photos, offset);
        // move groups into section
        section.append(...children.splice(before));
        if (sub.links?.length) {
          const sources = element('nav', '', 'merch-source');
          for (const source of sub.links) sources.append(link(source.title, source.url, /^https:\/\//.test(source.url)));
          section.append(sources);
        }
        offset += sub.photos.length;
      }
    }
    if (item.links.length) {
      const sources = element('nav', '', 'merch-source');
      sources.setAttribute('aria-label', '周边资料');
      for (const source of item.links) sources.append(link(source.title, source.url, /^https:\/\//.test(source.url)));
      children.push(sources);
    }
    return children;
  }

  async function render() {
    detailRequest?.abort();
    if (viewer.open) viewer.close();
    const [categoryId, itemId] = location.hash.slice(1).split('/');
    const category = categories.find(row => row.id === categoryId);
    const item = category?.items.find(row => row.id === itemId);
    const title = element('h1', item?.title || category?.title || '周边');
    title.tabIndex = -1;
    const children = [];
    const topbar = element('div', '', 'merch-topbar');
    topbar.append(title, link('← 返回首页', './?view=home'));
    children.push(topbar);
    if (category) {
      const breadcrumb = element('nav', '', 'merch-breadcrumb');
      breadcrumb.setAttribute('aria-label', '周边位置');
      breadcrumb.append(link('← 全部周边', '#'));
      if (item) breadcrumb.append(link(category.title, '#' + category.id));
      children.push(breadcrumb);
      if (item && category.id === 'albums' && albumLabel(item)) {
        children.push(element('p', albumLabel(item), 'album-type-label'));
      }
      if (item && item.price) {
        children.push(element('p', item.price + ' · 人民币按 2026-12-20 汇率约算', 'merch-price'));
      }
    }

    if (!item) {
      if (category) {
        const bar = element('div', '', 'merch-filter');
        const search = element('input'); search.type = 'search'; search.placeholder = '筛选名称'; search.setAttribute('aria-label', '筛选名称');
        const seriesSel = element('select'); seriesSel.setAttribute('aria-label', '按系列筛选');
        const yearSel = element('select'); yearSel.setAttribute('aria-label', '按年份筛选');
        const count = element('span', '', 'merch-filter-count');
        const seriesValues = [...new Set(category.items.map(row => row.series || ''))];
        seriesSel.append(new Option('全部系列', ''));
        for (const value of seriesValues) if (value) seriesSel.append(new Option(value, value));
        if (seriesValues.includes('')) seriesSel.append(new Option('其他', '__none__'));
        yearSel.append(new Option('全部年份', ''));
        for (const value of [...new Set(category.items.map(row => row.year || ''))].sort().reverse()) {
          if (value) yearSel.append(new Option(value, value));
        }
        bar.append(search, seriesSel, yearSel, count);
        let albumFilter = '';
        let chips = null;
        if (category.id === 'albums') {
          seriesSel.remove();
          chips = element('div', '', 'album-filter-chips');
          chips.setAttribute('role', 'group');
          chips.setAttribute('aria-label', '按专辑类型筛选');
          for (const name of ['', '正规', '迷你', '花书签', 'OST', '黑胶']) {
            const n = name ? category.items.filter(row => albumTags(row).includes(name)).length : category.items.length;
            const chip = element('button', (name || '全部') + ' ' + n, 'album-chip' + (name === albumFilter ? ' is-active' : ''));
            chip.type = 'button';
            chip.dataset.albumFilter = name;
            chip.setAttribute('aria-pressed', String(name === albumFilter));
            chip.onclick = () => {
              albumFilter = name;
              chips.querySelectorAll('.album-chip').forEach(c => {
                c.classList.toggle('is-active', c.dataset.albumFilter === name);
                c.setAttribute('aria-pressed', String(c.dataset.albumFilter === name));
              });
              draw();
            };
            chips.append(chip);
          }
        }
        const wrap = element('div', '', 'merch-groups');
        const draw = () => {
          const q = search.value.trim().toLowerCase();
          const rows = category.items.filter(row =>
            (!albumFilter || albumTags(row).includes(albumFilter)) &&
            (!q || row.title.toLowerCase().includes(q) || albumLabel(row).includes(q)) &&
            (!seriesSel.value || (seriesSel.value === '__none__' ? !row.series : row.series === seriesSel.value)) &&
            (!yearSel.value || row.year === yearSel.value));
          count.textContent = rows.length + ' / ' + category.items.length + ' 项';
          const groups = new Map();
          for (const row of rows) {
            const series = row.series || '';
            if (!groups.has(series)) groups.set(series, []);
            groups.get(series).push(row);
          }
          const orderedGroups = [...groups].sort((a, b) => (a[0] === '') - (b[0] === ''));
          const hasSeries = orderedGroups.some(([series]) => series);
          const sections = [];
          for (const [series, items] of orderedGroups) {
            const section = element('section', '', series || hasSeries ? 'gallery-group' : '');
            const list = element('div', '', 'campaigns');
            if (series) section.append(element('h2', series, 'gallery-title'));
            else if (hasSeries) section.append(element('h2', '其他', 'gallery-title'));
            list.append(...items.map(row => tile(row.title, '#' + category.id + '/' + row.id, [category.id === 'albums' && albumLabel(row) ? albumLabel(row) : '', row.year || '', priceShort(row)].filter(Boolean).join(' · '), row.cardImage, aspectByCategory[category.id], row.cardPreview)));
            section.append(list);
            sections.push(section);
          }
          if (!sections.length) sections.push(element('p', '没有符合筛选的条目。', 'merch-summary'));
          wrap.replaceChildren(...sections);
        };
        search.addEventListener('input', draw);
        seriesSel.addEventListener('change', draw);
        yearSel.addEventListener('change', draw);
        draw();
        if (chips) children.push(chips);
        children.push(bar, wrap);
      } else {
        const list = element('div', '', 'campaigns');
        list.append(...categories.map(row => tile(row.title, '#' + row.id, row.items.length + ' 项', row.cardImage, '1-1', row.cardPreview, true)));
        children.push(list);
      }
    }
    page.replaceChildren(...children);
    title.focus({preventScroll:true});
    scrollTo(0, 0);
    if (!item) return;

    const status = element('p', '正在加载周边图片…', 'merch-summary');
    page.append(status);
    const request = new AbortController();
    detailRequest = request;
    try {
      const response = await fetch('./data/merch-details/' + item.detail + '?v=20261225-batch122', {signal: request.signal});
      if (!response.ok) throw new Error('Merchandise detail unavailable');
      const detail = await response.json();
      if (!request.signal.aborted) status.replaceWith(...renderItem(detail));
    } catch {
      if (!request.signal.aborted) {
        const retry = element('button', '重新加载');
        retry.type = 'button';
        retry.onclick = render;
        status.replaceChildren('周边详情暂时无法加载。', retry);
      }
    }
  }

  addEventListener('hashchange', render);
  render();
})();
