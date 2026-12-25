/* batch60: 进站空闲预加载其他界面资源
   原则：当前页优先 —— 等 window load 后、浏览器空闲（requestIdleCallback）才开始；
   并发 2、每批间隔、fetch priority:'low'，不抢当前页/音频带宽；
   省流量模式（Save-Data）或 2g 网络直接跳过；页面切后台暂停调度。
   配合新版 app-sw.js（带 ?v= 的静态资源 cache-first），预加载才真正命中缓存；
   旧 SW 对 script/style/image 是 network-first no-store，预加载会被绕过。
   用法：各页 </body> 前加（defer）：
     <script defer src="./uaena-preload.js?v=20261220-batch60"></script>
   版本串与 batch60 线上一致；以后每批 bump ?v= 时同步改下面 MANIFEST 里的版本串，
   否则预加载的是旧版本 URL（无害但白下）。 */
(() => {
  'use strict';
  if (window.parent !== window) return;                 // iframe 内（音乐/小卡嵌入态）不重复预加载
  const conn = navigator.connection;
  if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType || '')) return;

  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const isIndex = page === '' || page === 'index.html';

  /* T1 数据（切界面立刻要用的）→ T2 独立页 HTML/CSS/JS → T3 首屏预览图（限量）
     TODO(集成时核对)：merch-archive 页的 JS 文件名、photocards 页的 JS/CSS 文件名
     线上未确认，未写入清单；确认后补进 T2。archive.html 同理只预了 HTML。 */
  const DATA = [
    './data/photocards.json?v=20261218-batch36-merge',
    './data/merch-archive.json?v=20261220-batch60',
    './data/endorsements.json?v=20261225-batch100',
    './data/wardrobe-photos.json?v=20261225-batch100',
    './data/screen-archive.js?v=20261219-batch56',
    './data/live-videos.js?v=20261005-live',
    './data/screen-covers.js?v=20261225-batch99',
    './data/merch.js?v=20260928-4',
  ];
  const PAGES = [
    './merch-archive.html', './merch-archive.css?v=20261219-batch53c',
    './endorsements.html', './endorsements.css?v=20261219-batch56', './endorsements.js?v=20261219-batch56',
    './wardrobe.html', './wardrobe.css?v=20261220-batch60', './wardrobe.js?v=20261220-batch60',
    './photocards.html', './archive.html',
    './index.html', './script.js?v=20261220-batch60', './music-app-bridge.js?v=20261220-batch60',
    './uaena-resume-player.js?v=20261220-batch60',
  ];
  /* 图片来源：解析已预加载的 JSON，只取预览/缩略字段、每栏目限量，不预原图 */
  const IMAGE_SOURCES = [
    { url: DATA[0], limit: 24 },   // 小卡预览
    { url: DATA[1], limit: 24 },   // 周边预览
    { url: DATA[2], limit: 18 },   // 代言预览
    { url: DATA[3], limit: 18 },   // 衣橱图
  ];
  const IMAGE_FIELD = /(preview|thumb|cover|image|front)/i;
  const IMAGE_URL = /\.(?:webp|jpe?g|png|avif)(?:\?.*)?$/i;

  const done = new Set(
    performance.getEntriesByType('resource').map(r => new URL(r.name).pathname + new URL(r.name).search)
  );
  const keyOf = url => { const u = new URL(url, location.href); return u.pathname + u.search; };

  const idle = cb => ('requestIdleCallback' in window)
    ? requestIdleCallback(cb, { timeout: 3000 })
    : setTimeout(cb, 800);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function fetchLow(url) {
    if (done.has(keyOf(url))) return null;
    done.add(keyOf(url));
    try {
      const res = await fetch(url, { priority: 'low', credentials: 'same-origin' });
      if (!res.ok) return null;
      return res;
    } catch { return null; }
  }

  /* 并发 2 的限速队列；页面隐藏时等回到前台再继续，不占后台带宽 */
  async function runQueue(urls, onEach) {
    const queue = [...urls];
    async function worker() {
      while (queue.length) {
        while (document.hidden) await wait(1000);
        const url = queue.shift();
        const res = await fetchLow(url);
        if (res && onEach) await onEach(url, res).catch(() => {});
        else if (res) await res.arrayBuffer().catch(() => {});
        await wait(120);
      }
    }
    await Promise.all([worker(), worker()]);
  }

  function collectImages(value, out, limit) {
    if (out.length >= limit || value == null) return;
    if (typeof value === 'string') {
      if (IMAGE_URL.test(value) && !/^https?:\/\//.test(value)) out.push(value.startsWith('.') ? value : './' + value.replace(/^\//, ''));
      return;
    }
    if (Array.isArray(value)) { for (const v of value) { collectImages(v, out, limit); if (out.length >= limit) return; } return; }
    if (typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        if (typeof v === 'string' && IMAGE_FIELD.test(k)) collectImages(v, out, limit);
        else if (v && typeof v === 'object') collectImages(v, out, limit);
        if (out.length >= limit) return;
      }
    }
  }

  async function start() {
    const jsonTexts = new Map();
    /* T1：数据。当前页自己的数据已加载过会被 done 去重 */
    await runQueue(DATA, async (url, res) => {
      if (IMAGE_SOURCES.some(s => s.url === url)) jsonTexts.set(url, await res.text());
      else await res.arrayBuffer();
    });
    /* T2：其他独立页的 HTML/CSS/JS（跳过当前页自己） */
    await runQueue(PAGES.filter(u => !u.endsWith('/' + page) && u !== './' + page));
    /* T3：各栏目首屏预览图，限量 */
    const images = [];
    for (const { url, limit } of IMAGE_SOURCES) {
      const text = jsonTexts.get(url);
      if (!text) continue;
      try { collectImages(JSON.parse(text), images, images.length + limit); } catch {}
    }
    await runQueue([...new Set(images)].slice(0, 84));
    /* T4：首页空闲预热音乐 iframe（进音乐界面不再等整套脚本/数据；
       iframe 在隐藏 section 内、播放器 mount 时 syncView 会收起，不闪旧界面；
       若有未播完的播放状态，bridge 补丁会更早触发 ensureMusicApp 续播） */
    if (isIndex && typeof window.ensureMusicApp === 'function') {
      const frame = document.querySelector('#musicAppFrame');
      if (frame && !frame.getAttribute('src')) idle(() => window.ensureMusicApp());
    }
  }

  if (document.readyState === 'complete') idle(start);
  else addEventListener('load', () => idle(start), { once: true });
})();
