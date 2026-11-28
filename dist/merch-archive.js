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

  function tile(text, href, subtitle) {
    const anchor = link('', href);
    anchor.className = 'campaign';
    const name = element('span', '', 'merch-link-label');
    name.append(element('span', text, 'campaign-name'));
    if (subtitle) name.append(element('small', subtitle));
    const arrow = element('span', '›', 'campaign-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    anchor.append(name, arrow);
    return anchor;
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
    thumb.src = photo.preview || photo.image;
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
    photos = item.photos;
    const groups = new Map();
    for (const [index, photo] of photos.entries()) {
      if (!groups.has(photo.type)) groups.set(photo.type, []);
      groups.get(photo.type).push(figure(photo, index));
    }
    for (const [type, figures] of groups) {
      const section = element('section', '', 'gallery-group');
      const grid = element('div', '', 'campaigns');
      grid.append(...figures);
      section.append(element('h2', type, 'gallery-title'), grid);
      children.push(section);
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
    if (category) {
      const breadcrumb = element('nav', '', 'merch-breadcrumb');
      breadcrumb.setAttribute('aria-label', '周边位置');
      breadcrumb.append(link('← 全部周边', '#'));
      if (item) breadcrumb.append(link(category.title, '#' + category.id));
      children.push(breadcrumb);
    }
    children.push(title);

    if (!item) {
      if (category) {
        const groups = new Map();
        for (const row of category.items) {
          const series = row.series || '';
          if (!groups.has(series)) groups.set(series, []);
          groups.get(series).push(row);
        }
        for (const [series, items] of groups) {
          const section = element('section', '', series ? 'gallery-group' : '');
          const list = element('div', '', 'campaigns');
          if (series) section.append(element('h2', series, 'gallery-title'));
          list.append(...items.map(row => tile(row.title, '#' + category.id + '/' + row.id, row.year)));
          section.append(list);
          children.push(section);
        }
      } else {
        const list = element('div', '', 'campaigns');
        list.append(...categories.map(row => tile(row.title, '#' + row.id)));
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
      const response = await fetch('./data/merch-details/' + item.detail, {signal: request.signal});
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
