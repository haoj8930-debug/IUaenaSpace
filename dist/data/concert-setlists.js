window.UAENA_CONCERT_SETLISTS = [
  {
    id: 'love-poem-seoul-2019',
    title: '2019 IU Tour Concert <Love, Poem>',
    subtitle: 'Seoul · KSPO DOME',
    date: '2019-11-24',
    cover: 'assets/screen-landscape/concert-love-poem-original.jpg',
    source: 'https://www.setlist.fm/setlist/iu/2019/kspo-dome-seoul-south-korea-139bc1b9.html',
    songs: [
      ['unlucky', ['unlucky']],
      ['Palette（Acoustic ver.）', ['팔레트'], '正式版'],
      ['Autumn Morning', ['가을 아침']],
      ['Friday', ['금요일에 만나요']],
      ['The Secret Garden', ['비밀의 화원']],
      ['The Visitor', ['그 사람']],
      ['Red Queen（New arrangement）', ['Red Queen'], '正式版'],
      ['Jam Jam', ['잼잼']],
      ['Twenty-three', ['스물셋']],
      ['BBIBBI', ['삐삐']],
      ['Hold My Hand', ['내 손을 잡아']],
      ['Blueming', ['Blueming']],
      ['Meaning of You', ['너의 의미']],
      ['Knees', ['무릎']],
      ['Bad Day', ['싫은 날']],
      ['Child Searching for a Star', ['별을 찾는 아이']],
      ['Lullaby', ['자장가']],
      ['Through the Night', ['밤편지']],
      ['Sogyeok-dong', ['소격동']],
      ['The Red Shoes', ['분홍신']],
      ['Above the Time', ['시간의 바깥']],
      ['YOU&I', ['너랑 나']],
      ['Good Day', ['좋은 날']],
      ['Love poem', ['Love poem']]
    ]
  },
  {
    id: 'golden-hour-seoul-2022',
    title: 'The Golden Hour: Under the Orange Sun（2023 蓝光）',
    subtitle: 'Seoul · Olympic Stadium',
    date: '2022-09-18',
    cover: 'assets/screen-landscape/concert-golden-hour.jpg',
    source: 'https://en.wikipedia.org/wiki/The_Golden_Hour:_Under_the_Orange_Sun#Set_list',
    songs: [
      ['eight', ['eight']], ['Celebrity', ['Celebrity']], ['Dlwlrma', ['이 지금']],
      ['Every End of the Day', ['하루 끝']], ['Meaning of You', ['너의 의미']],
      ['Friday', ['금요일에 만나요']], ['Palette', ['Palette (Feat. G-DRAGON)']],
      ['strawberry moon', ['strawberry moon']], ['Hold My Hand', ['내 손을 잡아']],
      ['Blueming', ['Blueming']], ['Last Night Story', ['어젯밤 이야기']],
      ['Good Day', ['좋은 날']], ['LILAC', ['라일락']], ['Knees', ['무릎']],
      ['Winter Sleep', ['Winter Sleep']], ['The Story Only I Didn’t Know', ['나만 몰랐던 이야기']],
      ['Through the Night', ['밤편지']], ['Last Fantasy', ['Last Fantasy']],
      ['Above the Time', ['시간의 바깥']], ['YOU&I', ['너랑 나']],
      ['Love poem', ['Love poem']], ['My Sea', ['My sea']], ['Ah puh', ['어푸']],
      ['Heart', ['마음']], ['Drama', ['Drama (Live)']], ['Epilogue', ['에필로그']]
    ]
  },
  {
    id: 'hereh-seoul-2024',
    title: '2024 IU HEREH WORLD TOUR CONCERT',
    subtitle: 'Seoul · KSPO DOME',
    date: '2024-03-10',
    cover: 'assets/screen-landscape/concert-hereh.jpg',
    source: 'https://www.setlist.fm/setlist/iu/2024/kspo-dome-seoul-south-korea-2baa9056.html',
    songs: [
      ['Holssi', ['홀씨']], ['Jam Jam', ['잼잼']], ['Ah puh', ['어푸']],
      ['BBIBBI', ['삐삐']], ['Obliviate', ['Obliviate']], ['Celebrity', ['Celebrity']],
      ['Blueming', ['Blueming']], ['Coin', ['Coin']], ['eight', ['eight']],
      ['Hold My Hand', ['내 손을 잡아']], ['I stan U', ['관객이 될게 (I stan U)']],
      ['Havana', ['Havana']], ['Meaning of You', ['너의 의미']],
      ['Friday', ['금요일에 만나요']], ['strawberry moon（Acoustic ver.）', ['strawberry moon'], '正式版'],
      ['Through the Night', ['밤편지']], ['Shopper', ['Shopper']],
      ['Above the Time', ['시간의 바깥']], ['YOU&I', ['너랑 나']], ['Love wins all', ['Love wins all']],
      ['Shh..', ['Shh..']], ['Twenty-three', ['스물셋']], ['Holssi（Rock ver.）', ['홀씨'], '正式版']
    ]
  },
  {
    id: 'the-winning-seoul-2024',
    title: 'HEREH: THE WINNING',
    subtitle: 'Seoul · World Cup Stadium',
    date: '2024-09-21',
    cover: 'assets/screen-landscape/concert-winning.jpg',
    source: 'https://www.setlist.fm/setlist/iu/2024/seoul-world-cup-stadium-seoul-south-korea-3babac28.html',
    songs: [
      ['Holssi', ['홀씨']], ['Jam Jam', ['잼잼']], ['Ah puh', ['어푸']],
      ['BBIBBI', ['삐삐']], ['Obliviate', ['Obliviate']], ['Celebrity', ['Celebrity']],
      ['Blueming', ['Blueming']], ['LILAC', ['라일락']], ['I stan U', ['관객이 될게 (I stan U)']],
      ['Bye, Summer', ['바이, 썸머'], '正式版'], ['Havana', ['Havana']],
      ['Meaning of You', ['너의 의미']], ['Through the Night', ['밤편지']],
      ['Last Fantasy', ['Last Fantasy']], ['Shopper', ['Shopper']], ['Secret', ['비밀']],
      ['YOU&I', ['너랑 나']], ['Love wins all', ['Love wins all']], ['Shh..', ['Shh..']],
      ['Twenty-three', ['스물셋']], ['Holssi（Rock ver.）', ['홀씨'], '正式版'],
      ['Autumn Morning', ['가을 아침']], ['strawberry moon', ['strawberry moon']],
      ['unlucky', ['unlucky']], ['Last Night Story', ['어젯밤 이야기']]
    ]
  }
];

const winningSept21 = window.UAENA_CONCERT_SETLISTS.find(item => item.id === 'the-winning-seoul-2024');
if (winningSept21) window.UAENA_CONCERT_SETLISTS.push({ ...winningSept21, id: 'the-winning-seoul-2024-09-22', date: '2024-09-22', songs: winningSept21.songs.slice(0, 21).map(song => [...song]) });

window.UAENA_CONCERT_SETLISTS = window.UAENA_CONCERT_SETLISTS.filter(item => item.id !== 'the-winning-seoul-2024');

const herehBonus = window.UAENA_CONCERT_SETLISTS.find(item => item.id === 'hereh-seoul-2024');
if (herehBonus) herehBonus.songs.push(['Twenty-three（Bonus）',['스물셋']],['Jam Jam（Bonus）',['잼잼']],['Obliviate（Bonus）',['Obliviate']],['Coin（Bonus）',['Coin']],['Shopper（Bonus）',['Shopper']],['Love wins all（Bonus）',['Love wins all']]);
const winningBonus = window.UAENA_CONCERT_SETLISTS.find(item => item.id === 'the-winning-seoul-2024-09-22');
if (winningBonus) winningBonus.songs.push(['Bye, Summer（Bonus）',['바이, 썸머']],['Meaning of You（Bonus）',['너의 의미']],['Shh..（Bonus）',['Shh..']],['Holssi（Bonus）',['홀씨']],['Autumn Morning（Bonus）',['가을 아침']],['Last Night Story（Bonus）',['어젯밤 이야기']]);
