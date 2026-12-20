  const tour = 'https://en.wikipedia.org/wiki/IU_HEREH_World_Tour';
  window.IU_EARTH_PLACES = [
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
  // City-centre coordinates are approximate; the sources identify the venue.
  const cityCoordinates={首尔:[37.5665,126.978],釜山:[35.1796,129.0756],光州:[35.1595,126.8526],大邱:[35.8714,128.6014],蔚山:[35.5384,129.3114],全州:[35.8242,127.148],水原:[37.2636,127.0286],东京:[35.6762,139.6503],札幌:[43.0618,141.3545],名古屋:[35.1815,136.9066],大阪:[34.6937,135.5023],福冈:[33.5904,130.4017],香港:[22.3193,114.1694],台北:[25.033,121.5654],新北:[25.0169,121.4628],新加坡:[1.3521,103.8198],曼谷:[13.7563,100.5018],济州:[33.4996,126.5312],清州:[36.6424,127.489],上海:[31.2304,121.4737],北京:[39.9042,116.4074],广州:[23.1291,113.2644],长沙:[28.2282,112.9388],南京:[32.0603,118.7969],重庆:[29.563,106.5516],武汉:[30.5928,114.3055],成都:[30.5728,104.0668],深圳:[22.5431,114.0579]};
  const history='https://zh.wikipedia.org/wiki/IU%E6%BC%94%E5%94%B1%E6%9C%83%E5%88%97%E8%A1%A8';
  const archive=[
    ['首尔','2012.06.02–03 · REAL FANTASY · 庆熙大学和平殿堂'],['蔚山','2012.06.09–10 · REAL FANTASY · 蔚山 KBS 展演中心'],['全州','2012.06.16 · REAL FANTASY · 全北大学体育场'],['水原','2012.06.30–07.01 · REAL FANTASY · 京畿艺术中心'],['釜山','2012.07.07–08 · REAL FANTASY · 釜山 KBS 大厅'],['大邱','2012.07.14–15 · REAL FANTASY · 岭南大学艺术中心'],['首尔','2012.09.22–23 · REAL FANTASY Encore · 战争纪念馆和平广场'],['东京','2012.09.17 · Friendship Special Concert · 东京国际论坛 A 厅'],
    ['首尔','2013.11.23–24 · Modern Times · 庆熙大学和平殿堂'],['釜山','2013.11.30–12.01 · Modern Times · 釜山 KBS 大厅'],['首尔','2014.05.22–25、05.29–06.01 · 小剧场演唱会 · 西江大学 Mary Hall'],
    ['首尔','2015.11.21–22 · CHAT-SHIRE · 奥林匹克厅'],['釜山','2015.11.29 · CHAT-SHIRE · BEXCO'],['大邱','2015.12.06 · CHAT-SHIRE · EXCO'],['光州','2015.12.13 · CHAT-SHIRE · 金大中会展中心'],['首尔','2015.12.30–31 · CHAT-SHIRE Encore · 蚕室学生体育馆'],
    ['首尔','2016.12.03–04 · 24 STEPS · SK 奥林匹克手球竞技场'],['香港','2016.12.16 · 24 STEPS · 香港会议展览中心'],['新北','2017.01.07 · 24 STEPS · 新庄体育馆'],
    ['釜山','2017.11.03 · Palette · 社稷室内体育馆'],['光州','2017.11.11 · Palette · 光州女子大学体育馆'],['香港','2017.11.25 · Palette · 亚洲国际博览馆 10 号馆'],['清州','2017.12.03 · Palette · 清州大学石隅文化体育馆'],['首尔','2017.12.09–10 · Palette · 蚕室室内体育馆'],
    ['釜山','2018.10.28 · dlwlrma · 社稷室内体育馆'],['光州','2018.11.10 · dlwlrma · 光州女子大学体育馆'],['首尔','2018.11.17–18 · dlwlrma · 奥林匹克体操竞技场'],['香港','2018.12.08 · dlwlrma · 亚洲国际博览馆 10 号馆'],['新加坡','2018.12.15 · dlwlrma · The Star Theatre'],['曼谷','2018.12.16 · dlwlrma · IMPACT 展览中心 4 号馆'],['台北','2018.12.24–25 · dlwlrma · 南港展览馆'],['济州','2019.01.05 · dlwlrma Curtain Call · 济州国际会议中心'],
    ['东京','2012.01.24 · Japan Premium Special Live · Orchard Hall'],['东京','2012.04.21 · Friendship Showcase · 东京国际论坛'],['札幌','2012.04.23 · Friendship Showcase · Cube Garden'],['名古屋','2012.04.24 · Friendship Showcase · Club Quattro'],['大阪','2012.05.02 · Friendship Showcase · Umeda Club Quattro'],['福冈','2012.05.03 · Friendship Showcase · Imuzu Hall'],['首尔','2013.10.07 · Modern Times Showcase · The K 艺术厅'],['香港','2014.03.23 · Modern Times Showcase · Star Hall'],['首尔','2015.10.23 · CHAT-SHOW · Understage'],['首尔','2017.04.21 · Palette Showcase · FAN-Square Live Hall'],
    ['首尔','2011.06.18 · 出道 1004 天粉丝见面会 · AX-KOREA'],['东京','2012.03.27 · 日本粉丝见面会 · 东京国际论坛'],['大阪','2012.05.22 · 日本粉丝见面会 · NHK 大阪 Hall'],['名古屋','2012.05.31 · 日本粉丝见面会 · 刈谷市综合文化中心'],['首尔','2014.09.18 · 出道六周年粉丝见面会 · 乐天 Card 艺术中心'],['首尔','2015.09.20 · 2015 IU Award 粉丝见面会 · 梨花女子大学 Samsung Hall'],['香港','2015.10.21 · I & U 粉丝见面会 · Star Hall'],['上海','2015.11.08 · I & U 粉丝见面会 · 上海大舞台'],['北京','2015.12.20 · I & U 粉丝见面会 · 五棵松汇源空间'],['台北','2016.01.10 · I & U 粉丝见面会 · 台北国际会议中心'],['东京','2016.01.23 · A Happy IU Year · Differ Ariake'],
    ['广州','2016.07.09 · IU Good Day 粉丝见面会 · 中山纪念堂'],['长沙','2016.07.16 · IU Good Day 粉丝见面会 · 中南林业科技大学'],['南京','2016.07.23 · IU Good Day 粉丝见面会 · 南京太阳宫剧场'],['重庆','2016.07.30 · IU Good Day 粉丝见面会 · 重庆市人民大礼堂'],['武汉','2016.07.31 · IU Good Day 粉丝见面会 · 湖北洪山体育馆'],['成都','2016.08.20 · IU Good Day 粉丝见面会 · 电子科技大学'],['深圳','2016.08.27 · IU Good Day 粉丝见面会 · 深圳体育馆'],
    ['首尔','2016.09.18 · 出道八周年粉丝见面会 · The K 艺术厅'],['首尔','2017.09.24 · 九个书签粉丝见面会 · 梨花女子大学 Samsung Hall'],['首尔','2018.09.15 · IU+ 十周年见面会 · Universal Art Center'],['首尔','2019.09.21 · PLAY, PAUSE AND U · 庆熙大学和平殿堂'],['首尔','2023.09.23–24 · I+UN1VER5E 粉丝演唱会 · KSPO DOME']
  ];
  window.IU_EARTH_PLACES.push(...archive.map(([city,detail])=>[city,...cityCoordinates[city],detail,history]));
  window.IU_EARTH_PLACES.push(
    ['首尔',37.5665,126.978,'2022.05.10 · 电影《掮客》制作发布会 · CGV 龙山','https://www.dipe.co.kr/2199587'],
    ['戛纳',43.5528,7.0174,'2022.05.26 · 戛纳电影节《掮客》首映红毯','https://www.festival-cannes.com/en/medialibrary/ji-eun-lee-song-kang-ho-hirokazu-kore-eda-red-carpet-entrance-of-broker/'],
    ['首尔',37.5665,126.978,'2023.05.16 · Gucci Cruise 2024 时装秀 · 景福宫','https://www.vogue.com.tw/article/gucci-2024-pre-fall-seoul'],
    ['首尔',37.5665,126.978,'2025.05.05 · 第 61 届百想艺术大赏 · COEX D Hall','https://www.mk.co.kr/en/entertain/11314379'],
    ['首尔',37.5665,126.978,'2025.08.28 · K-Expo Awards · 首尔乐天酒店','https://www.tenasia.com/tv/2025082901894'],
    ['仁川',37.4563,126.7052,'2025.07.18 · 第四届青龙系列大奖 · Paradise City','https://www.allkpop.com/article/2025/07/iu-shares-behind-the-scenes-photos-from-the-4th-blue-dragon-series-awards'],
    ['首尔',37.5665,126.978,'2025.12.29 · SEOULCON APAN Star Awards · 东大门设计广场','https://biz.chosun.com/en/en-photo-ent/2025/12/29/7I63RHCKTVBR7IEEHKPTKEEO2Y/']
  );

  window.IU_EARTH_PLACES.push(...[["曼谷 · A Known Person", 13.7563, 100.5018, "2027.01.16–17 · A Known Person · Rajamangala National Stadium", "https://berriz.in/ko/iu/notice/2850/"], ["布拉干 · A Known Person", 14.8433, 120.8114, "2027.01.30–31 · A Known Person · Philippine Sports Stadium", "https://berriz.in/ko/iu/notice/2850/"], ["高雄 · A Known Person", 22.6273, 120.3014, "2027.02.13–14 · A Known Person · Kaohsiung National Stadium", "https://berriz.in/ko/iu/notice/2850/"], ["悉尼 · A Known Person", -33.8688, 151.2093, "2027.02.27 · A Known Person · ENGIE Stadium", "https://berriz.in/ko/iu/notice/2850/"], ["新加坡 · A Known Person", 1.3521, 103.8198, "2027.03.06–07 · A Known Person · National Stadium", "https://berriz.in/ko/iu/notice/2850/"], ["吉隆坡 · A Known Person", 3.139, 101.6869, "2027.03.27–28 · A Known Person · TM Stadium Nasional", "https://berriz.in/ko/iu/notice/2850/"], ["东京 · A Known Person", 35.6762, 139.6503, "2027.04.07–08 · A Known Person · Tokyo Dome", "https://berriz.in/ko/iu/notice/2850/"], ["台北 · A Known Person", 25.033, 121.5654, "2027.04.17–18 · A Known Person · Taipei Dome", "https://berriz.in/ko/iu/notice/2850/"], ["香港 · A Known Person", 22.3193, 114.1694, "2027.04.24–25 · A Known Person · Kai Tak Stadium", "https://berriz.in/ko/iu/notice/2850/"], ["雅加达 · A Known Person", -6.2088, 106.8456, "2027.05.08–09 · A Known Person · Jakarta International Stadium", "https://berriz.in/ko/iu/notice/2850/"]]);
