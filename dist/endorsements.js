(() => {
  let theme;
  try { theme = localStorage.getItem('iu-theme-mode-v1'); } catch {}
  if (theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('theme-dark');
  }

  const search = document.querySelector('#search');
  const status = document.querySelector('#status');
  const campaigns = document.querySelector('#campaigns');
  const directory = document.querySelector('#directory');
  const detail = document.querySelector('#detail');
  const viewer = document.querySelector('#viewer');
  const picture = document.querySelector('#large-picture');
  const caption = document.querySelector('#picture-caption');
  const previous = document.querySelector('#previous');
  const next = document.querySelector('#next');
  const states = { ongoing: '还在继续', ended: '已终止', unknown: '状态待确认' };
  let gallery = [];
  let activePhoto = 0;
  let listScroll = 0;

  function createElement(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function sourceLink(text, url) {
    const link = createElement('a', text);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function displayStatus(row) {
    return [states[row.status], row.endedAt].filter(Boolean).join(' · ');
  }

  function preview(src, text, orig) {
    const image = createElement('img');
    image.onerror = () => { image.onerror = null; if (orig && image.src !== new URL(orig, location.href).href) image.src = orig; };
    image.src = src;
    image.alt = text;
    image.loading = 'lazy';
    image.decoding = 'async';
    return image;
  }

  function campaignCard(row) {
    const link = createElement('a', null, 'campaign card-tile');
    link.href = '#' + row.id;
    const src = row.cardPreview || row.cardImage || row.image || row.photos?.[0]?.image;
    if (src) {
      const media = createElement('span', null, 'card-media aspect-4-5');
      const img = preview(src, row.name, row.cardImage || row.image || row.photos?.[0]?.image);
      media.append(img); link.append(media);
    }
    const label = createElement('span', null, 'card-label');
    label.append(createElement('span', row.name, 'campaign-name'));
    if (row.year) label.append(createElement('small', row.year));
    link.append(label);
    return link;
  }

  function selectPhoto(index) {
    activePhoto = index;
    const photo = gallery[index];
    picture.src = photo.image;
    picture.alt = photo.caption;
    caption.textContent = photo.date + ' · ' + photo.caption;
    previous.disabled = index === 0;
    next.disabled = index === gallery.length - 1;
  }

  previous.onclick = () => selectPhoto(activePhoto - 1);
  next.onclick = () => selectPhoto(activePhoto + 1);
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' && !previous.disabled) previous.click();
    if (event.key === 'ArrowRight' && !next.disabled) next.click();
  });

  function galleryItem(photo, index) {
    const figure = createElement('figure', null, 'photo');
    const zoom = createElement('button');
    zoom.type = 'button';
    zoom.setAttribute('aria-label', '放大查看 ' + photo.caption);
    zoom.append(preview(photo.preview || photo.image, photo.caption, photo.image));
    zoom.onclick = () => { selectPhoto(index); viewer.showModal(); };
    const label = createElement('figcaption', photo.caption);
    if (photo.source) label.append(document.createElement('br'), sourceLink('图片出处', photo.source));
    figure.append(zoom, label);
    return figure;
  }

  function showDetail(row) {
    if (!directory.hidden) listScroll = scrollY;
    directory.hidden = true;
    detail.hidden = false;
    const back = createElement('a', '← 全部代言', 'detail-back');
    back.href = '#';
    const heading = createElement('h1', row.name, 'detail-heading');
    heading.tabIndex = -1;
    const meta = createElement('dl', null, 'cooperation');
    for (const [label, value] of [['合作时间', row.year], ['合作状态', displayStatus(row)]]) {
      const item = createElement('div');
      item.append(createElement('dt', label), createElement('dd', value));
      meta.append(item);
    }
    const links = createElement('div', null, 'detail-links');
    links.append(sourceLink(row.sourceLabel, row.source));
    if (row.archiveLink) links.append(sourceLink('官方宣传图集', row.archiveLink));
    if (row.statusSource && row.statusSource !== row.source) links.append(sourceLink('合作状态资料', row.statusSource));
    detail.replaceChildren(back, heading, meta);
    if (row.description) detail.append(createElement('p', row.description));
    detail.append(links);

    gallery = row.photos;
    if (!gallery.length) detail.append(createElement('p', '目前可查看上方合作资料。', 'detail-meta'));
    const groups = new Map();
    for (const photo of gallery) {
      if (!groups.has(photo.date)) groups.set(photo.date, []);
      groups.get(photo.date).push(photo);
    }
    let index = 0;
    for (const [date, photos] of groups) {
      const group = createElement('section', null, 'gallery-group');
      const grid = createElement('div', null, 'campaigns');
      grid.append(...photos.map(photo => galleryItem(photo, index++)));
      group.append(createElement('h2', date, 'gallery-title'), grid);
      detail.append(group);
    }
    heading.focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  status.textContent = '正在加载代言档案…';
  fetch('./data/endorsements.json?v=20261226-batch143').then(response => {
    if (!response.ok) throw new Error('Could not load campaign data');
    return response.json();
  }).then(rows => {
    function render() {
      const keywords = search.value.trim().toLocaleLowerCase();
      const filtered = rows.filter(row => {
        const haystack = [row.name, row.description].join(' ').toLocaleLowerCase();
        return haystack.includes(keywords);
      });
      campaigns.replaceChildren(...filtered.map(campaignCard));
      status.textContent = filtered.length ? '共 ' + filtered.length + ' 项' : '没有匹配的代言记录';
    }

    function route() {
      if (viewer.open) viewer.close();
      const id = location.hash.slice(1);
      const row = rows.find(entry => entry.id === id || entry.aliases?.includes(id));
      if (row) { showDetail(row); return; }
      const wasDetail = !detail.hidden;
      detail.hidden = true;
      directory.hidden = false;
      detail.replaceChildren();
      if (wasDetail) scrollTo(0, listScroll);
    }

    search.addEventListener('input', render);
    addEventListener('hashchange', route);
    render();
    route();
  }).catch(() => { status.textContent = '代言档案暂时无法加载，请刷新页面。'; });
})();
