(() => {
  const box=document.querySelector('.homeAudio'), panel=box.querySelector('.homeAudioPanel'), frame=document.querySelector('#musicAppFrame');
  const ids=['track-162-3431697106-iu-3431697106-flac','track-131-dear-my-crazy-soulmate-3431697108-dear-my-crazy-soulma'];
  const names=['이 별로부터 (Unknown Planet)','Dear my crazy soulmate'];
  const audio=new Audio();audio.preload='none';audio.volume=.8;let index=0;
  const find=s=>box.querySelector(s), play=find('[data-audio-play]'),toggle=find('[data-audio-toggle]'),progress=find('.homeAudioProgress input'),error=find('.homeAudioError');
  function format(n){if(!Number.isFinite(n))return '0:00';return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
  function update(){find('[data-audio-title]').textContent=names[index];find('[data-audio-time]').textContent=format(audio.currentTime)+' / '+format(audio.duration);progress.value=Number.isFinite(audio.duration)&&audio.duration?Math.round(audio.currentTime/audio.duration*1000):0;box.querySelectorAll('[data-audio-track]').forEach((b,i)=>b.classList.toggle('active',i===index));play.textContent=toggle.textContent=audio.paused?'▶':'Ⅱ';play.setAttribute('aria-label',audio.paused?'播放':'暂停');toggle.setAttribute('aria-label',audio.paused?'播放':'暂停');}
  function source(){const entry=window.IU_AUDIO_SOURCES?.[ids[index]];if(!entry?.url){error.textContent='音源暂时不可用，请稍后再试';return false;}const url=new URL(entry.url,location.href);if(audio.src!==url.href)audio.src=url.href;return true;}
  async function start(){frame.contentWindow?.UAENA_PLAYER?.pause?.();error.textContent='';if(!source())return;try{await audio.play()}catch{error.textContent='播放失败，请检查网络后重试'}update()}
  function togglePlay(){audio.paused?start():audio.pause()}
  function choose(i){index=(i+ids.length)%ids.length;audio.pause();audio.removeAttribute('src');audio.load();update();start()}
  function open(show){panel.hidden=!show;find('[data-audio-open]').setAttribute('aria-expanded',String(show));}
  find('[data-audio-open]').onclick=()=>open(panel.hidden);find('[data-audio-close]').onclick=()=>open(false);play.onclick=toggle.onclick=togglePlay;
  find('[data-audio-prev]').onclick=()=>choose(index-1);find('[data-audio-next]').onclick=()=>choose(index+1);box.querySelectorAll('[data-audio-track]').forEach((button,i)=>button.onclick=()=>choose(i));
  progress.oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(progress.value)/1000};find('[data-audio-volume]').oninput=e=>audio.volume=Number(e.target.value);
  ['timeupdate','durationchange','play','pause'].forEach(event=>audio.addEventListener(event,update));audio.addEventListener('ended',()=>choose(index+1));audio.addEventListener('error',()=>{error.textContent='音源加载失败，请检查网络';update()});
  new MutationObserver(()=>{if(document.body.dataset.activeView!=='home')audio.pause()}).observe(document.body,{attributes:true,attributeFilter:['data-active-view']});update();
})();
