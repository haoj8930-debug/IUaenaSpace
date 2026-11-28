(() => {
  const songs = [
    ['Shopper','shopper',['Shopper']], ['Holssi','holssi',['홀씨','Holssi']], ['I stan U','i-stan-u',['관객이 될게','I stan U']],
    ['LILAC','lilac',['라일락','LILAC']], ['Blueming','blueming',['Blueming']], ['BBIBBI','bbibbi',['삐삐','BBIBBI']],
    ['Palette','palette',['팔레트','Palette']], ['dlwlrma','dlwlrma',['이 지금','dlwlrma']], ['Twenty-three','twenty-three',['스물셋','Twenty-three','twenty three']],
    ['The Red Shoes','the-red-shoes',['분홍신','The Red Shoes']], ['Every End of the Day','every-end-of-the-day',['하루 끝','Every End of the Day']],
    ['YOU&I','you-and-i',['너랑 나','YOU&I','You & I']], ['Good Day','good-day',['좋은 날','Good Day']], ['Marshmallow','marshmallow',['마쉬멜로우','Marshmallow']],
    ['Love Attack','love-attack',['Love Attack']], ['Boo','boo',['Boo']], ['You Know (Rock Ver.)','well-rock-ver',['있잖아 (Rock','있잖아(Rock']]
  ];
  const clean = s => String(s || '').toLowerCase().trim();
  const matches = (track, aliases) => aliases.some(a => [track.displayTitle,track.originalTitle,track.title].some(value => {
    const text = clean(value), term = clean(a); if (!text || !term) return false;
    if (text === term) return true;
    if (!text.startsWith(term)) return false;
    return /^[\s(（\[-]/.test(text.slice(term.length));
  }));
  const entries = [];
  songs.forEach(([,slug,aliases]) => tracks.forEach((track,index) => {
    const metadata = [track.displayTitle,track.originalTitle,track.title,track.zh,track.rawTitle].filter(Boolean).join(' ');
    const instrumental = /(?:\binst(?:rumental)?\b|伴奏|연주곡)/i.test(metadata);
    if (!instrumental && !['rock','bonus'].includes(track.concertVariant) && matches(track,aliases)) entries.push({slug,index});
  }));
  // Keep one preferred studio release per song and retain all identified live recordings.
  const preferredStudio = {
    'shopper': 404, 'holssi': 406, 'i-stan-u': 405, 'lilac': 279,
    'blueming': 396, 'bbibbi': 153, 'palette': 274, 'dlwlrma': 270,
    'twenty-three': 393, 'the-red-shoes': 243, 'every-end-of-the-day': 168,
    'you-and-i': 229, 'good-day': 385, 'marshmallow': 379,
    'love-attack': 375, 'boo': 209, 'well-rock-ver': 222
  };
  const isLiveVersion = t => /(?:\blive\b|现场|演唱会|演唱會|라이브|콘서트|IU CLIP)/i.test(
    [t.displayTitle,t.originalTitle,t.title,t.release,t.category,t.type].filter(Boolean).join(' ')
  );
  const selectedEntries = [];
  for (const [,slug] of songs) {
    const candidates = entries.filter(item => item.slug === slug);
    const preferred = candidates.find(item => tracks[item.index].id.startsWith(`track-${preferredStudio[slug]}-`));
    const fallback = candidates.find(item => !isLiveVersion(tracks[item.index]));
    if (preferred || fallback) selectedEntries.push(preferred || fallback);
    for (const candidate of candidates) {
      if (isLiveVersion(tracks[candidate.index]) && !selectedEntries.some(item => item.index === candidate.index)) selectedEntries.push(candidate);
    }
  }
  window.UAENA_FANCHANT_IDS = new Set(selectedEntries.map(item => tracks[item.index].id));
  window.UAENA_FANCHANT_RELEASE = Object.fromEntries(selectedEntries.map(item => { const reference = tracks.find(t => t.id.startsWith(`track-${preferredStudio[item.slug]}-`)); return [tracks[item.index].id, reference?.publishTime || tracks[item.index].publishTime || 0]; }));
  let activeChant = '';
  function syncChant(track) {
    activeChant = [...entries].reverse().find(item => tracks[item.index].id === track?.id)?.slug || '';
    document.body.classList.toggle('fanchant-lyrics', Boolean(activeChant));
  }
  syncChant(tracks[selected]);
  let marks = {};
  function marksForTrack(track) {
    if (marks[track?.id]) return marks[track.id];
    const preferred = preferredStudio[activeChant];
    const referenceId = Object.keys(marks).find(id => id.startsWith(`track-${preferred}-`));
    const reference = window.IU_LOCAL_LYRICS?.[referenceId]?.lines;
    const actual = window.IU_LOCAL_LYRICS?.[track?.id]?.lines;
    if (!reference || !actual) return null;
    // Copy offsets only for exactly matching lyric lines; different live lyrics stay untouched.
    const byText = new Map();
    reference.forEach((line, index) => {
      const text = line.original || '';
      if (text && marks[referenceId][index] && !byText.has(text)) byText.set(text, marks[referenceId][index]);
    });
    const result = {};
    actual.forEach((line, index) => { const row = byText.get(line.original || ''); if (row) result[index] = row; });
    return result;
  }
  function applyMarks() {
    const track = tracks[selected];
    const rows = marksForTrack(track);
    document.querySelectorAll('#lyrics .chant-extra, #lyrics .chant-intro, #lyrics .chant-break').forEach(el => el.remove());
    document.querySelectorAll('#lyrics .chant-strike').forEach(el => el.replaceWith(document.createTextNode(el.textContent)));
    const lines = document.querySelectorAll('#lyrics .verse');
    lines.forEach((line,index) => {
      const existing = line.querySelectorAll('.chant-mark');
      existing.forEach(span => span.replaceWith(document.createTextNode(span.textContent)));
      line.normalize();
      if (!activeChant || !rows?.[index]) return;
      const node = line.firstChild;
      if (!node || node.nodeType !== Node.TEXT_NODE) return;
      const text = node.textContent, fragment = document.createDocumentFragment();
      let from = 0;
      for (const [start,end,kind] of rows[index]) {
        if (start < from || end > text.length) continue;
        fragment.append(document.createTextNode(text.slice(from,start)));
        const span = document.createElement('span'); span.className = `chant-mark chant-${kind}`; span.textContent = text.slice(start,end); fragment.append(span); from = end;
      }
      fragment.append(document.createTextNode(text.slice(from))); node.replaceWith(fragment);
    });
    if (activeChant === 'marshmallow' && /^track-(286|379)-/.test(track?.id || '')) {
      const makeChant = (time, first, second) => {
        const block = document.createElement('div'); block.className = 'verse chant-intro'; block.dataset.chantTime = String(time);
        const words = document.createElement('span'); words.className = 'chant-extra chant-chant';
        words.append(document.createTextNode(first), document.createElement('br'), document.createTextNode(second)); block.append(words); return block;
      };
      document.querySelector('#lyrics').prepend(makeChant(7000, '아이유 아이유 미소천사 아이유!', '아이유 아이유 아.이.유.짱'));
      lines[17]?.before(makeChant(84000, '아이유 아이유 아이유', '아이유 아이유 아이유 아.이.유.짱'));
      for (const [index, text] of [[0, ' (마.쉬.멜.로.우.대.박)'], [4, ' (아.이.유)'], [31, ' (함께 가자 아이유)']]) {
        const target = lines[index]; if (!target) continue;
        const extra = document.createElement('span'); extra.className = 'chant-extra chant-chant'; extra.textContent = text;
        const translation = target.querySelector('small'); if (translation) target.insertBefore(extra, translation); else target.append(extra);
      }
      for (const index of [11, 12, 25, 26, 33, 34]) {
        const target = lines[index]; if (!target) continue;
        const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
        const nodes = []; while (walker.nextNode()) { const node = walker.currentNode; if (!node.parentElement.closest('small,.chant-extra')) nodes.push(node); }
        let added = 0;
        for (const node of nodes) {
          if (added >= 2 || !node.data.includes('마쉬멜로우')) continue;
          const parts = node.data.split('마쉬멜로우'), fragment = document.createDocumentFragment();
          fragment.append(document.createTextNode(parts[0]));
          for (const part of parts.slice(1)) {
            fragment.append(document.createTextNode('마쉬멜로우'));
            if (added++ < 2) { const extra = document.createElement('span'); extra.className = 'chant-extra chant-chant'; extra.textContent = ' (마쉬멜로우)'; fragment.append(extra); }
            fragment.append(document.createTextNode(part));
          }
          node.replaceWith(fragment);
        }
      }
    }
    // Additional calls transcribed from the supplied reference screenshots.
    const append = (index, value, kind = 'chant') => {
      const target = lines[index]; if (!target) return;
      const span = document.createElement('span'); span.className = `chant-extra chant-${kind}`;
      span.textContent = ' ' + value;
      const translation = target.querySelector('small'); if (translation) target.insertBefore(span, translation); else target.append(span);
    };
    const opening = (time, value, before = 0, kind = 'chant') => {
      const target = lines[before]; if (!target && before < lines.length) return;
      const block = document.createElement('div'); block.className = 'verse chant-intro';
      if (Number.isFinite(time) && time > 0) {
        const aligned = window.UAENA_LIVE_LYRIC_TIMINGS?.[track?.id];
        const original = aligned && window.IU_LOCAL_LYRICS?.[aligned.reference]?.lines;
        let cue = time;
        if (original?.length && aligned.times?.length) {
          let i = original.findIndex(line => Number(line.time) >= time);
          if (i < 0) { const j=original.length-1; cue=(aligned.times[j] || 0) + time - (Number(original[j].time) || 0); }
          else if (i === 0) cue = (aligned.times[0] || 0) + time - (Number(original[0].time) || 0);
          else { const left=Number(original[i-1].time), right=Number(original[i].time); cue=aligned.times[i-1] + (aligned.times[i]-aligned.times[i-1]) * (time-left) / Math.max(1,right-left); }
        }
        block.dataset.chantTime = String(Math.max(0,Math.round(cue)));
      }
      const span = document.createElement('span'); span.className = `chant-extra chant-${kind}`;
      value.split('\n').forEach((part, i) => { if (i) span.append(document.createElement('br')); span.append(document.createTextNode(part)); });
      block.append(span); if (target) target.before(block); else document.querySelector('#lyrics').append(block);
    };
    const id = track?.chantReferenceId || track?.id || '';
    const insertAfter = (index, phrase, value, occurrence = 1) => {
      const target = lines[index]; if (!target) return;
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT); let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement.closest('small,.chant-extra') || !node.data.includes(phrase)) continue;
        let at = -1, from = 0;
        while ((at = node.data.indexOf(phrase, from)) !== -1) { if (--occurrence === 0) break; from = at + phrase.length; }
        if (at < 0) continue;
        const pos = at + phrase.length;
        const span = document.createElement('span'); span.className = 'chant-extra chant-chant'; span.textContent = value;
        node.replaceWith(document.createTextNode(node.data.slice(0,pos)), span, document.createTextNode(node.data.slice(pos))); return;
      }
    };
    if (activeChant === 'shopper' && /^track-404-/.test(id)) {
      opening(0, '(함성)');
      [[13,'(아이유!)'],[23,'(아이유!)'],[30,'(우리가 가질게 아!이!유!)'],[45,'(아이유!)'],[52,'(함성)'],[54,'(아이유!)'],[60,'(다 가져!)'],[61,'(함성)']].forEach(([i,t]) => append(i,t));
    }
    if (activeChant === 'holssi' && /^track-406-/.test(id)) {
      [[1,'(위로)'],[3,'(싫어)'],[5,'(줄 지어)'],[7,'(lea, leader)'],[59,'(뒤로)'],[61,'(zero)'],[63,'(빌어)']].forEach(([i,t]) => append(i,t));
    }
    if (activeChant === 'i-stan-u' && /^track-405-/.test(id)) {
      [[14,'(아이유!)'],[28,'(아이유!)'],[29,'(함성)'],[32,'(아이유!)'],[41,'(함성)'],[44,'(아이유!)'],[51,'아이유! (함성)']].forEach(([i,t]) => append(i,t));
      opening(36000, '(아이유!)', 11);
      opening(65000, 'I U', 20, 'sing');
      opening(75000, '(영원히! 유애나!)', 22);
      opening(180000, 'I U', 50, 'sing');
    }
    if (activeChant === 'lilac' && /^track-279-/.test(id)) {
      opening(7000, '안녕 라일락 우리의 라일락\n아.이.유');
      opening(75000, '함께해서 좋은 날', 18);
      opening(159000, '내 청춘은 아이유', 40);
      [[1,'(아.이.유)'],[3,'(소.중.해)'],[5,'(라.일.락)'],[11,'(함성)'],[23,'(라.일.락)'],[29,'(함성)'],[56,'(함성)']].forEach(([i,t]) => append(i,t));
      opening(0, '(딴 딴 딴 딴 따아안)', 21, 'sing');
      opening(0, '(오늘따라 아이유 맘에 들어)', 22, 'sing');
      append(22,'(말해줄게)','sing');
    }
    if (activeChant === 'blueming' && /^track-(396|097)-/.test(id)) {
      opening(5000, '지.은.이.아.이.유.의.블.루.밍');
      opening(81000, '지.은.이.아.이.유.의.러.브.포.엠', 14);
      opening(0, '(응, 아이유를 생각 중)', 8, 'sing');
      opening(0, '(함성)', 8);
      [[21,'(러.브.포.엠)'],[31,'(예.쁘.다)'],[37,'(함성)']].forEach(([i,t,k]) => append(i,t,k));
    }
    if (activeChant === 'boo' && /^track-(209|285)-/.test(id)) {
      opening(8000, '아이유 아이유 아이유 아이유 아이유 아이유 아.이.유.짱', 2);
      for (const i of [12,13,31,32,43,44]) {
        const target = lines[i]; if (!target) continue;
        const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT); let node;
        while ((node = walker.nextNode())) {
          if (node.parentElement.closest('small,.chant-extra') || !node.data.includes('(Boo)')) continue;
          const parts = node.data.split('(Boo)'); const span = document.createElement('span'); span.className = 'chant-extra chant-chant'; span.textContent = ' (아이유)';
          node.replaceWith(document.createTextNode(parts[0] + '(Boo)'), span, document.createTextNode(parts.slice(1).join('(Boo)'))); break;
        }
      }
    }
    if (activeChant === 'well-rock-ver' && /^track-308-/.test(id)) {
      opening(116000, '아.이.유 아.이.유 아.이.유 아.이.유\n아.이.유 아.이.유 아.이.유 아.이.유', 20);
      [[2,'있잖아','(있잖아)'],[3,'있잖아','(있잖아)'],[10,'이별에','(이별에)'],[11,'사랑에','(사랑에)']].forEach(([i,p,t]) => insertAfter(i,p,t));
      [[2,'(몰.라)'],[3,'(좋.아)'],[10,'(정.말)'],[11,'(항.상)']].forEach(([i,t]) => append(i,t));
    }
    if (activeChant === 'well-rock-ver' && /^track-222-/.test(id)) {
      opening(116000, '아.이.유 아.이.유 아.이.유 아.이.유\n아.이.유 아.이.유 아.이.유 아.이.유', 19);
      [[1,'있잖아','(있잖아)'],[2,'있잖아','(있잖아)'],[9,'이별에','(이별에)'],[10,'사랑에','(사랑에)']].forEach(([i,p,t]) => insertAfter(i,p,t));
      [[1,'(몰.라)'],[2,'(좋.아)'],[9,'(정.말)'],[10,'(항.상)']].forEach(([i,t]) => append(i,t));
    }
    if (activeChant === 'love-attack' && /^track-375-/.test(id)) {
      opening(10000, '아이유 아이유 아이유 아이유\n아이유 아이유 러.브.어.택', 3);
      opening(112000, '아이유 아이유 아이유 아이유\n러브어택 아이유 아.이.유.짱', 31);
    }
    if (activeChant === 'every-end-of-the-day' && /^track-168-/.test(id)) {
      opening(10000, '하루 끝엔 아이유');
      opening(85000, '하루 끝에 하는말 아이유만 사랑해\n하루 끝엔 아이유 아.이.유.짱', 15);
      opening(184000, '함.께.가.자.아.이.유', 32);
      [[1,'(아.이.유)'],[3,'(아.이.유)'],[7,'(하.루.끝)'],[10,'(아.이.유)'],[16,'(아.이.유)'],[18,'(아.이.유)'],[21,'(하.루.끝)'],[24,'(아.이.유)'],[28,'(아.이.유)'],[29,'(거짓말)'],[30,'(말)'],[33,'(아.이.유)']].forEach(([i,t]) => append(i,t));
    }
    if (activeChant === 'you-and-i' && /^track-229-/.test(id)) {
      opening(15000, '너!랑!나!랑!'); opening(44000, '아.이.유', 5);
      opening(78000, '아이유를 불러줘!', 12); opening(84000, '아이유 아이유 아이유\n아이유 아이유 아이유 너.랑.나.', 12);
      opening(118000, '아.이.유', 17); opening(154000, '아이유 아이유 아이유를 불러줘', 24);
      opening(170000, 'YOU!', 27);
      [[0,'(너랑 나의 비밀들)'],[1,'(아.이.유.짱)'],[12,'(너랑 나의 시간들)'],[13,'(아.이.유.짱)'],[27,'(아이유 참 좋다)','sing'],[33,'(너)'],[34,'(랑)'],[35,'(나)']].forEach(([i,t,k]) => append(i,t,k));
    }
    if (activeChant === 'good-day' && /^track-385-/.test(id)) {
      opening(8000, '아.이.유.의.좋.은.날.레.알.대.박.아.이.유');
      for (const i of [10,21,29]) { insertAfter(i,'나는요','(우리는)'); insertAfter(i,'오빠가','(아이유가)'); }
      opening(83000, '아이유의 좋은 날 너와 나의 좋은 날\n우리들도 좋은 날 함께하자 아이유 함께 있어 좋은 날', 11);
      opening(153000, '아이유 위주로만 가는 날\n오늘은 기쁜 날 좋은 날 아.이.유.짱', 22);
      [[0,'(리.얼.대.세.아.이.유)'],[1,'(리.얼.대.박.아.이.유)'],[4,'(좋은 날)'],[6,'(아이유)'],[8,'(아이유)'],[11,'(미.소.천.사.아.이.유)'],[12,'(레.알.대.박.아.이.유)'],[15,'(좋은 날)'],[17,'(아이유)'],[19,'(아이유)'],[27,'(아이유)']].forEach(([i,t]) => append(i,t));
    }
    if (activeChant === 'twenty-three' && /^track-393-/.test(id)) {
      opening(2000, '아이유');
      opening(80000, '아.이.유.의.스.물.셋', 36);
      [[2,'(아이유!)'],[14,'아이유 좋아요','sing'],[66,'(아이유)'],[68,'(스물셋)']].forEach(([i,t,k]) => append(i,t,k));
    }
    if (activeChant === 'dlwlrma' && /^track-270-/.test(id)) {
      opening(7000, '아이유', 2); opening(23000, '아이유', 7);
      [[4,'How',' (아)',1],[4,'wow',' (이)',1],[4,'wow',' (유)',2],[8,'fly',' (아)',1],[8,'fly',' (이)',2],[8,'fly',' (유)',3],[12,'now',' (이)',1],[12,'now',' (지)',2],[12,'now',' (금)',3],[20,'Blue',' (아)',1],[20,'blue',' (이)',1],[20,'blue',' (유)',2],[28,'cool',' (아)',1],[28,'cool',' (이)',2],[28,'cool',' (유)',3]].forEach(([i,p,t,n]) => insertAfter(i,p,t,n));
      opening(148000, '아이유 아이유 아이유 아이유', 39);
      opening(156000, '아.이.유.의 이.지.금', 40);
    }
    if (activeChant === 'the-red-shoes' && /^track-(243|257)-/.test(id)) {
      opening(15000, '아이유의 분홍신');
      [[0,'길을 잃었다',' (리얼 대박 아이유)'],[0,'어딜 가야 할까',' (모! 던! 타임! 즈!)'],[3,'운명으로 친다면',' (운명으로 친다면)'],[3,'내 운명을 고르자면',' (내 운명은 아이유)'],[16,'길을 찾아 떠난',' (길을 찾아 떠났던)'],[16,'갈색머리 아가씨는',' (갈색 머리 아이유)']].forEach(([i,p,t]) => insertAfter(i,p,t));
      opening(185000, '아이유! 아이유! 아이유! 아이유! 아이유의 분홍신! 모! 던! 타임! 즈!', 38);
      [[2,'(분홍신)'],[4,'(나 나나 나 나)'],[5,'(분.홍.신)'],[18,'(분홍신)'],[19,'(좋은 구두 신으면)'],[20,'(함께 가자 아이유)'],[21,'(나 나나 나 나)'],[22,'(분.홍.신)'],[35,'(분홍신)'],[37,'(Yah Yah 좀 더 빠르게)']].forEach(([i,t]) => append(i,t));
    }
    const breakBefore = (index, phrase) => {
      const target = lines[index]; if (!target) return;
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT); let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement.closest('small,.chant-extra')) continue;
        const at = node.data.indexOf(phrase); if (at < 0) continue;
        const br = document.createElement('br'); br.className = 'chant-break';
        node.replaceWith(document.createTextNode(node.data.slice(0,at)), br, document.createTextNode(node.data.slice(at))); return;
      }
    };
    const strike = (index, phrase) => {
      const target = lines[index]; if (!target) return;
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT); let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement.closest('small,.chant-extra')) continue;
        const at = node.data.indexOf(phrase); if (at < 0) continue;
        const mark = document.createElement('s'); mark.className = 'chant-strike'; mark.textContent = phrase;
        node.replaceWith(document.createTextNode(node.data.slice(0,at)), mark, document.createTextNode(node.data.slice(at+phrase.length))); return;
      }
    };
    if (activeChant === 'marshmallow' && /^track-(286|379)-/.test(id)) {
      for (const i of [11,25,33]) breakBefore(i,'달콤해서');
      for (const i of [12,26,34]) breakBefore(i,'사랑이란');
    }
    if (activeChant === 'lilac' && /^track-279-/.test(id)) {
      strike(20,'더 바람은 또 완벽한 건지');
      strike(21,'오늘따라 내 모습 맘에 들어');
    }
    if (activeChant === 'palette' && /^track-(274|288)-/.test(id)) {
      opening(212000, '스물 다섯 아이유의 팔 레 트', lines.length);
      [[2,'(좋아해)'],[4,'(아이유)'],[6,'(좋아해)'],[10,'(팔레트)'],[13,'(아이유)'],[15,'(좋아해)'],[17,'(예쁘다)'],[19,'(좋아해)'],[22,'(팔레트)'],[25,'(아이유)'],[46,'(팔레트)'],[49,'(아이유)'],[51,'(팔레트)'],[54,'(아이유)']].forEach(([i,t]) => append(i,t));
    }
    if (activeChant === 'palette' && /^track-029-/.test(id)) {
      [[0,'(좋아해)'],[2,'(아이유)'],[7,'(좋아해)'],[11,'(팔레트)'],[14,'(아이유)'],[16,'(좋아해)'],[18,'(예쁘다)'],[23,'(좋아해)'],[26,'(팔레트)'],[29,'(아이유)'],[50,'(팔레트)'],[53,'(아이유)'],[54,'(팔레트)'],[57,'(아이유)'],[58,'(팔레트)'],[61,'(아이유)'],[62,'(팔레트)'],[65,'(아이유)']].forEach(([i,t]) => append(i,t));
    }
    if (activeChant === 'bbibbi' && /^track-153-/.test(id)) {
      [[9,'아'],[10,'이'],[11,'유'],[30,'아'],[31,'이'],[32,'유']].forEach(([i,t]) => {
        const target = lines[i]; if (!target) return; const span = document.createElement('span'); span.className = 'chant-extra chant-chant'; span.textContent = t + ' '; target.prepend(span);
      });
      [[12,'(beep beep)'],[13,'(beep beep)'],[16,'(beep beep)'],[17,'(beep beep)'],[33,'(beep beep)'],[34,'(beep beep)'],[37,'(beep beep)'],[38,'(beep beep)'],[52,'(함성)'],[53,'(beep beep beep)'],[54,'(beep beep)'],[57,'(beep beep beep)'],[58,'(beep beep)'],[61,'(함성)']].forEach(([i,t]) => append(i,t));
      opening(69000, '(아. 이. 유. 삐. 삐)', 21);
    }

  }
  // Standalone calls get display-only positions between original lyric timestamps.
  // They never alter the underlying LRC data or the original verse timestamps.
  function syncStandaloneCalls(seconds) {
    const container = document.querySelector('#lyrics');
    if (!container) return;
    const verses = [...container.querySelectorAll('.verse')];
    const calls = verses.filter(el => el.classList.contains('chant-intro'));
    if (!calls.length) return;
    const elapsed = seconds * 1000 + (window.UAENA_PLAYER?.lyricOffset() || 0);
    let active = null;
    for (let i = 0; i < verses.length;) {
      if (!verses[i].classList.contains('chant-intro')) { i++; continue; }
      const start = i;
      while (i < verses.length && verses[i].classList.contains('chant-intro')) i++;
      const previous = verses.slice(0, start).reverse().find(el => el.hasAttribute('data-time'));
      const next = verses.slice(i).find(el => el.hasAttribute('data-time'));
      const left = previous ? Number(previous.dataset.time) : 0;
      const duration = Number(currentAudio?.duration) * 1000;
      const right = next ? Number(next.dataset.time) : (Number.isFinite(duration) && duration > left ? duration : left + 12000);
      if (!Number.isFinite(left) || !Number.isFinite(right) || right <= left) continue;
      const count = i - start;
      for (let j = 0; j < count; j++) {
        const inferredStart = left + (right - left) * (j + 1) / (count + 1);
        const explicit = Number(verses[start + j].dataset.chantTime);
        const following = j + 1 < count ? Number(verses[start + j + 1].dataset.chantTime) : NaN;
        const cueStart = Number.isFinite(explicit) && explicit > left && explicit < right ? explicit : inferredStart;
        const inferredEnd = j + 1 < count ? left + (right - left) * (j + 2) / (count + 1) : right;
        const cueEnd = Number.isFinite(following) && following > cueStart && following < right ? following : (inferredEnd > cueStart ? inferredEnd : right);
        if (elapsed >= cueStart && elapsed < cueEnd) { active = verses[start + j]; active._chantCueStart = cueStart; active._chantCueEnd = cueEnd; }
      }
    }
    calls.forEach(el => el.classList.toggle('is-active', el === active));
    if (active) {
      verses.filter(el => !el.classList.contains('chant-intro')).forEach(el => el.classList.remove('is-active'));
      const lyricsBox = container;
      const scroller = lyricsBox.scrollHeight > lyricsBox.clientHeight + 2 ? lyricsBox : document.querySelector('#side');
      if (scroller && getComputedStyle(document.querySelector('#side')).display !== 'none' && active !== syncStandaloneCalls.lastActive) {
        const top = scroller.scrollTop + active.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientHeight * .24;
        scroller.scrollTo({top: Math.max(0, top), behavior:'smooth'});
      }
    }
    syncStandaloneCalls.lastActive = active;
  }
  const originalSyncLyrics = syncLyricsAt;
  syncLyricsAt = function(seconds, force) {
    // Restore original active verse when leaving a standalone call.
    const prior = syncStandaloneCalls.lastActive;
    const elapsed = seconds * 1000 + (window.UAENA_PLAYER?.lyricOffset() || 0);
    const leftCall = prior && (elapsed < prior._chantCueStart || elapsed >= prior._chantCueEnd);
    originalSyncLyrics(seconds, force || Boolean(leftCall));
    syncStandaloneCalls(seconds);
  };
  fetch('./data/fanchant-marks.json?v=20261108-audited-2').then(response => response.ok ? response.json() : {}).then(data => { marks = data; applyMarks(); }).catch(() => {});
  const legend = document.createElement('div'); legend.className = 'chant-lyrics-legend'; legend.innerHTML = '<span><i class="sing"></i>跟唱</span><span><i class="chant"></i>喊应援</span>'; document.querySelector('#lyrics').before(legend);
  const oldChoose = choose;
  choose = async function(index, ...rest) { syncChant(tracks[(index + tracks.length) % tracks.length]); const result = await oldChoose(index, ...rest); applyMarks(); return result; };
  const button = document.querySelector('[data-tab="fanchants"]');
  button.onclick = () => {
    mode = 'fanchants'; query = ''; document.querySelector('#searchInput').value = '';
    libraryCategory = ''; libraryAlbum = ''; libraryRows = 4; libraryGridSignature = '';
    document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b === button));
    document.querySelector('#side').classList.remove('open');
    syncChant(tracks[selected]); applyMarks(); renderShelf(); render();
  };
})();
