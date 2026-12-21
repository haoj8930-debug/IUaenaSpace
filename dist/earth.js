(() => {
  // Coordinates are approximate city centres, not verified venue coordinates.
  const tour = 'https://www.nme.com/news/music/iu-h-e-r-world-tour-3571739';
  const places = [
    ['首尔',37.5665,126.978,'2024.03.02–03、09–10 · KSPO DOME；2024.09.21–22 · Seoul World Cup Stadium',tour],
    ['横滨',35.4437,139.638,'2024.03.23–24 · Yokohama Arena',tour],
    ['台北',25.033,121.5654,'2024.04.06–07 · Taipei Arena',tour],
    ['新加坡',1.3521,103.8198,'2024.04.20–21 · Singapore Indoor Stadium',tour],
    ['雅加达 / 坦格朗',-6.2088,106.8456,'2024.04.27–28 · Indonesia Convention Exhibition',tour],
    ['香港',22.3193,114.1694,'2024.05.25–26 · AsiaWorld-Arena',tour],
    ['马尼拉 / 布拉干',14.5995,120.9842,'2024.06.01 · Philippine Arena',tour],
    ['吉隆坡',3.139,101.6869,'2024.06.08–09 · Axiata Arena',tour],
    ['伦敦',51.5072,-0.1276,'2024.06.21 · OVO Arena Wembley',tour],
    ['柏林',52.52,13.405,'2024.06.23 · Uber Arena',tour],
    ['曼谷',13.7563,100.5018,'2024.06.29–30 · IMPACT Challenger Hall 1',tour],
    ['大阪',34.6937,135.5023,'2024.07.06–07 · Asue Arena Osaka',tour],
    ['纽瓦克',40.7357,-74.1724,'2024.07.15 · Prudential Center',tour],
    ['亚特兰大',33.749,-84.388,'2024.07.19 · State Farm Arena',tour],
    ['华盛顿',38.9072,-77.0369,'2024.07.22 · Capital One Arena',tour],
    ['罗斯蒙特',41.9953,-87.8842,'2024.07.25 · Allstate Arena',tour],
    ['奥克兰',37.8044,-122.2712,'2024.07.30 · Oakland Arena',tour],
    ['洛杉矶 / 英格尔伍德',34.0522,-118.2437,'2024.08.02 · Kia Forum',tour],
    ['首尔 · 粉丝见面会',37.52,127.12,'2025.09.13–14 · Bye, Summer · KSPO DOME','https://ticket.melon.com/csoon/detail.htm?csoonId=10736'],
    ['首尔 · The Golden Hour',37.5665,126.978,'2022.09.17–18 · Seoul Olympic Stadium','https://en.wikipedia.org/wiki/The_Golden_Hour:_Under_the_Orange_Sun'],
    ...[
      ['光州',35.1595,126.8526,'2019.11.02–03 · 光州女子大学 Universiade Gymnasium'],
      ['仁川',37.4563,126.7052,'2019.11.09 · Namdong Gymnasium'],
      ['釜山',35.1796,129.0756,'2019.11.16 · Sajik Arena'],
      ['首尔',37.5665,126.978,'2019.11.23–24 · KSPO DOME'],
      ['桃园',24.9936,121.301,'2019.11.30–12.01 · NTSU Arena'],
      ['新加坡',1.3521,103.8198,'2019.12.06–07 · The Star Theatre'],
      ['马尼拉',14.5995,120.9842,'2019.12.13 · Araneta Coliseum'],
      ['吉隆坡',3.139,101.6869,'2019.12.21 · Axiata Arena'],
      ['曼谷',13.7563,100.5018,'2019.12.24 · Thunder Dome'],
      ['雅加达',-6.2088,106.8456,'2019.12.28–29 · Tennis Indoor Senayan']
    ].map(([city,lat,lng,detail])=>[city+' · Love, Poem',lat,lng,detail,'https://en.wikipedia.org/wiki/List_of_IU_concert_tours#Love,_Poem'])
  ];
  const map=L.map('earthMap',{worldCopyJump:true}).setView([25,80],2);
  // A local overview remains available when external tiles are unreachable.
  L.imageOverlay('./assets/earth-map-nasa.png',[[-85,-180],[85,180]],{opacity:.8,interactive:false}).addTo(map);
  map.attributionControl.addAttribution('底图备用影像：<a href="https://svs.gsfc.nasa.gov/2915/">NASA</a>');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
  const list=document.getElementById('places');
  places.forEach(([city,lat,lng,detail,source]) => {
    const marker=L.circleMarker([lat,lng],{radius:7,color:'#fff',weight:1,fillColor:'#d59df4',fillOpacity:.9}).addTo(map);
    const popup=document.createElement('div');
    const title=document.createElement('strong'); title.textContent=city;
    const description=document.createElement('p'); description.textContent=detail;
    const link=document.createElement('a');link.href=source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='查看资料来源 ↗';
    popup.append(title,description,link);marker.bindPopup(popup);
    const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed','false');
    const label=document.createElement('strong');label.textContent=city;const subtitle=document.createElement('small');subtitle.textContent=detail;
    button.append(label,subtitle);list.append(button);
    function select(){list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));button.setAttribute('aria-pressed','true');map.flyTo([lat,lng],Math.max(map.getZoom(),5),{duration:1.1});marker.openPopup();}
    button.addEventListener('click',select);marker.on('click',()=>{list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));button.setAttribute('aria-pressed','true');});
  });
})();
