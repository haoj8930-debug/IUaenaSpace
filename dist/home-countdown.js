(() => {
  const key = 'uaena-home-days-v1';
  const list = document.getElementById('homeDaysList');
  const add = document.getElementById('addHomeDay');
  if (!list || !add) return;
  const defaults = [
    {id:'iu-birthday', name:'IU 生日', date:'1993-05-16', repeat:'yearly', pinned:true},
    {id:'iu-debut', name:'IU 出道纪念日', date:'2008-09-18', repeat:'yearly', pinned:true}
  ];
  let events;
  try { const saved=localStorage.getItem(key); events=saved===null?defaults:JSON.parse(saved); if(!Array.isArray(events)) events=defaults; }
  catch { events=defaults; }
  const fixedIds = new Set(defaults.map(item => item.id));
  events = [...defaults.map(item => ({...item})), ...events.filter(item => item && !fixedIds.has(item.id))];
  const dialog=document.createElement('dialog');
  dialog.className='homeDayDialog';
  dialog.innerHTML=`<form method="dialog" class="homeDayForm"><div class="homeDayFormHead"><h2 id="homeDayFormTitle">添加纪念日</h2><button type="button" class="dayCancel" aria-label="关闭">×</button></div><label>名称<input name="name" required maxlength="30" placeholder="例如：生日"></label><label>日期<input name="date" type="date" required></label><label>重复<select name="repeat"><option value="none">不重复</option><option value="yearly">每年</option></select></label><label class="dayPin"><input name="pinned" type="checkbox">置顶</label><div class="homeDayFormActions"><button class="dayDelete" type="button" hidden>删除</button><button type="submit">保存</button></div></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'); let editing=null;
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(events));return true}catch{alert('保存失败，请检查浏览器存储设置。');return false}};
  const dayNumber=(y,m,d)=>Date.UTC(y,m-1,d)/86400000;
  function difference(item){
    const parts=/^(\d{4})-(\d{2})-(\d{2})$/.exec(item.date); if(!parts)return null;
    const y=+parts[1],m=+parts[2],d=+parts[3],now=new Date();
    const today=dayNumber(now.getFullYear(),now.getMonth()+1,now.getDate());
    let target=dayNumber(y,m,d);
    if(item.repeat==='yearly'){
      const annual=year=>dayNumber(year,m,Math.min(d,new Date(year,m,0).getDate()));
      target=annual(now.getFullYear()); if(target<today)target=annual(now.getFullYear()+1);
    }
    return target-today;
  }
  function open(item){
    if (item && fixedIds.has(item.id)) return;
    editing=item?.id || null; form.reset();
    dialog.querySelector('#homeDayFormTitle').textContent=item?'编辑纪念日':'添加纪念日';
    form.elements.name.value=item?.name || '';form.elements.date.value=item?.date || '';
    form.elements.repeat.value=item?.repeat || 'none';form.elements.pinned.checked=!!item?.pinned;
    dialog.querySelector('.dayDelete').hidden=!item; dialog.showModal();
  }
  function render(){
    list.replaceChildren();
    const ordered=events.slice().sort((a,b)=>Number(fixedIds.has(b.id))-Number(fixedIds.has(a.id)) || Number(!!b.pinned)-Number(!!a.pinned));
    if(!ordered.length){const p=document.createElement('p');p.className='homeDaysEmpty';p.textContent='添加一个重要的日子';list.append(p);return}
    for(const item of ordered){
      const delta=difference(item);if(delta===null)continue;
      const button=document.createElement('button');button.type='button';button.className='homeDayCard';button.setAttribute('aria-label',`${item.name}，${delta===0?'就是今天':delta>0?'还有 '+delta+' 天':'已过 '+Math.abs(delta)+' 天'}${fixedIds.has(item.id) ? '' : '，点击编辑'}`);
      const details=document.createElement('span'); details.className='homeDayInfo';
      const title=document.createElement('strong');title.textContent=item.name;
      const date=document.createElement('small');date.textContent=item.date+(item.repeat==='yearly'?' · 每年':'');
      details.append(title,date);
      const count=document.createElement('span');count.className='homeDayCount';
      const number=document.createElement('b');number.textContent=delta===0?'今天':String(Math.abs(delta));
      const unit=document.createElement('small');unit.textContent=delta===0?'':delta>0?'天后':'天前';count.append(number,unit);
      button.append(details,count);if(!fixedIds.has(item.id))button.addEventListener('click',()=>open(item));list.append(button);
    }
  }
  add.addEventListener('click',()=>open());
  dialog.querySelector('.dayCancel').addEventListener('click',()=>dialog.close());
  dialog.querySelector('.dayDelete').addEventListener('click',()=>{if(fixedIds.has(editing))return;const old=events;events=events.filter(x=>x.id!==editing);if(save()){dialog.close();render()}else events=old});
  form.addEventListener('submit',e=>{e.preventDefault();if(fixedIds.has(editing))return;if(!form.reportValidity())return;const item={id:editing || ('day-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)),name:form.elements.name.value.trim(),date:form.elements.date.value,repeat:form.elements.repeat.value,pinned:form.elements.pinned.checked};if(!item.name){form.elements.name.focus();return}const old=events;events=editing?events.map(x=>x.id===editing?item:x):[...events,item];if(save()){dialog.close();render()}else events=old});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  render();
  function refreshAtMidnight(){const n=new Date(),next=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1);setTimeout(()=>{render();refreshAtMidnight()},next-n+100)}
  refreshAtMidnight(); document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
})();
