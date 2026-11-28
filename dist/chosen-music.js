(() => {
  const source = $('.queue-list');
  const queueButton = $('.queue-toggle');
  const panel = document.createElement('aside');
  panel.className = 'nuclear-queue';
  panel.setAttribute('aria-label', '播放队列');
  panel.innerHTML = '<header><span>播放队列</span><button type="button" class="nuclear-open-queue">管理队列 ⋯</button></header><div class="nuclear-queue-list"></div>';
  document.querySelector('.layout').append(panel);
  const output = panel.querySelector('.nuclear-queue-list');
  function sync() {
    const rows = [...source.querySelectorAll('.queue-row')].slice(0, 12);
    output.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'nuclear-empty';
      empty.textContent = '播放队列为空，播放或添加歌曲后会显示在这里。';
      output.append(empty);
      return;
    }
    for (const row of rows) {
      const wrapper = document.createElement('div');
      wrapper.className = row.classList.contains('is-current') ? 'is-current' : '';
      const button = row.querySelector('.queue-song').cloneNode(true);
      button.addEventListener('click', () => row.querySelector('.queue-song')?.click());
      wrapper.append(button);
      output.append(wrapper);
    }
  }
  panel.querySelector('.nuclear-open-queue').addEventListener('click', () => queueButton.click());
  new MutationObserver(sync).observe(source, {childList:true, subtree:true});
  sync();
})();
