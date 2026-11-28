(async () => {
  const root = document.getElementById('shows');
  const year = document.getElementById('year');

  async function loadData(file) {
    const response = await fetch('./data/' + file + '?v=20261120-wardrobe-all-1');
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
  }

  const rows = await loadData('wardrobe-shows.json');
  const photosByDate = new Map();
  for (const photo of await loadData('wardrobe-photos.json')) {
    if (!photosByDate.has(photo.date)) photosByDate.set(photo.date, []);
    photosByDate.get(photo.date).push(photo);
  }

  for (const value of new Set(rows.map(row => row.date.slice(0, 4)))) {
    year.add(new Option(value, value));
  }

  function makePhoto(photo) {
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.src = './assets/wardrobe/' + photo.image;
    img.alt = photo.date + ' · ' + photo.label;
    img.loading = 'lazy';
    const caption = document.createElement('figcaption');
    caption.textContent = photo.label;
    figure.append(img, caption);
    return figure;
  }

  function render() {
    root.replaceChildren();
    for (const row of rows.filter(show => show.date.startsWith(year.value))) {
      const card = document.createElement('article');
      card.className = 'show';
      const head = document.createElement('div');
      head.className = 'show-head';
      const title = document.createElement('strong');
      let name = row.name;
      if (row.date.startsWith('2024-')) {
        const tour = row.date.startsWith('2024-09-') ? 'HEREH: THE WINNING' : 'HEREH WORLD TOUR';
        name = tour + ' · ' + name;
      } else if (row.city.includes('Love, Poem')) {
        name = 'Love, Poem · ' + name;
      }
      title.textContent = name;
      const meta = document.createElement('small');
      meta.textContent = row.date + ' · ' + row.city.replace(' · Love, Poem', '');
      head.append(title, meta);
      card.append(head);
      const photos = photosByDate.get(row.date);
      if (photos?.length) {
        const gallery = document.createElement('div');
        gallery.className = 'show-photos';
        gallery.setAttribute('aria-label', '演出服装照片');
        gallery.append(...photos.map(makePhoto));
        card.append(gallery);
      }
      root.append(card);
    }
  }

  year.addEventListener('change', render);
  render();
})().catch(error => console.error('Wardrobe could not be loaded', error));
