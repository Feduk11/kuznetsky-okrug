import './characterViews.css';
const images=import.meta.glob(['./scene-*.jpg','./map-*.jpg','./map-*.png'],{eager:true,import:'default'});
const roles=new Map([
 ['жора','zhora'],['дон потник','don'],['джорданио быхулиос','jordan'],['джорданио бахулиус','jordan'],
 ['туз','tuz'],['святослав','svyat'],['паша','pasha'],['вано','vanya'],['ваня','vanya'],
 ['химик','himik'],['фёдор','fedor'],['карпуха','karpuha'],['дима черен','cheren'],
 ['серёга авиаторы','sergey'],['саботёр','saboteur'],['чеша','chesha'],['наркоман','baryga'],['барыга','baryga'],['крипто','crypto']
]);
const teams=[
 ['Команда Жоры','zhora vanya karpuha pasha svyat saboteur'],
 ['Окружение Дона','don tuz chesha cheren himik fedor baryga'],
 ['Сторона Джорданио','jordan sergey crypto']
];
const modes=[
 ['cinema','Кино','M3 5h18v14H3z M10 9l5 3-5 3z'],
 ['file','Досье','M2 6h8l2 3h10v11H2z M6 13h8m-8 3h5'],
 ['original','Оригинал','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z']
];
const key='okrug.characters.view';
const serial=i=>String(i+1).padStart(2,'0');
const icon=d=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;

export function mountCharacterViews(view,escape){
 const cards=view.querySelector('.cards');
 if(!cards)return;
 // Reuse the original escaped catalogue, including live actor assignments and casting links.
 const list=Array.from(cards.querySelectorAll('.character'),card=>{
   const name=card.querySelector('h2').textContent;
   const id=roles.get(name.trim().toLowerCase().replace(/^федор$/, 'фёдор').replace(/^серега /,'серёга '));
   const portrait=images['./map-'+id+'.jpg']||images['./map-'+id+'.png'];
   return {card,name:escape(name),letter:escape(name.charAt(0)),portrait,id,
    team:teams.find(([,keys])=>keys.split(' ').includes(id))?.[0]||'Кузнецкий округ',
    scene:images['./scene-'+id+'.jpg']||portrait,
    desc:card.querySelector(':scope > p:not(.character-actor):not(:has(a))')?.innerHTML||'',
    actor:card.querySelector('.character-actor')?.outerHTML||'',
    apply:card.querySelector('.text-link')?.outerHTML||'',
    status:card.querySelector('.chip').textContent,
    bio:Array.from(card.querySelectorAll('.detail-line'),el=>el.outerHTML).join('')};
 });
 const bar=document.createElement('div'),stage=document.createElement('div');
 bar.className='cv-switch';
 bar.innerHTML='<span id="cv-label">Вид страницы</span><div role="group" aria-labelledby="cv-label">'+modes.map(([id,label,d])=>
  `<button type="button" data-mode="${id}">${icon(d)}${label}</button>`).join('')+'</div>';
 view.querySelector('.heading').append(bar);
 stage.className='cv';
 cards.before(stage);
 let mode='cinema',index=0,chosen=false,paused=false,timer,queue=[],scrollFrame;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function centerPortrait(active,automatic){
  cancelAnimationFrame(scrollFrame);
  const rail=active.parentNode;
  const target=active.offsetLeft-(rail.clientWidth-active.offsetWidth)/2;
  if(!automatic||reduced.matches||mode!=='cinema'){
   rail.scrollTo({left:target,top:active.offsetTop-(rail.clientHeight-active.offsetHeight)/2,behavior:reduced.matches?'instant':'smooth'});
   return;
  }
  const start=rail.scrollLeft;
  const delta=Math.max(0,Math.min(target,rail.scrollWidth-rail.clientWidth))-start;
  if(!delta)return;
  const begin=performance.now();
  function slide(now){
   const t=Math.max(0,Math.min(1,(now-begin)/950));
   rail.scrollLeft=start+delta*t*t*(3-2*t);
   if(t<1)scrollFrame=requestAnimationFrame(slide);
  }
  scrollFrame=requestAnimationFrame(slide);
 }
 function changeText(node,html,fade){
  if(!fade){node.innerHTML=html;return}
  const old=node.cloneNode(true);
  old.inert=true;
  old.setAttribute('aria-hidden','true');
  old.classList.add('cv-previous');
  old.style.width=node.offsetWidth+'px';
  old.style.top=node.offsetTop+'px';
  old.style.left=node.offsetLeft+'px';
  node.after(old);
  node.innerHTML=html;
  old.animate([{opacity:1},{opacity:0}],{duration:420,fill:'forwards',easing:'ease-in-out'}).onfinish=()=>old.remove();
  node.animate([{opacity:0},{opacity:1}],{duration:680,delay:350,fill:'backwards',easing:'ease-in-out'});
 }
 try{const saved=localStorage.getItem(key);if(modes.some(([id])=>id===saved))mode=saved}catch{}
 const face=(c,wide=false)=>{
  const src=wide?c.scene:c.portrait;
  if(c.id==="baryga")return `<span class="pic hood-portrait"><img src="${src}" alt=""></span>`;
  return src?`<img class="pic cv-${c.id}" src="${src}" alt="">`:`<span class="pic blank">${c.letter}</span>`;
 };
 function controls(){
  return '<div class="arrows"><button data-step="-1" aria-label="Предыдущий герой">←</button>'+
   (mode==='cinema'?'<button data-play></button>':'')+'<button data-step="1" aria-label="Следующий герой">→</button></div>';
 }
 function syncPlay(){
  const btn=stage.querySelector('[data-play]');
  if(!btn)return;
  btn.innerHTML=icon(paused?'M7 4l12 8-12 8z':'M8 5v14M16 5v14');
  btn.title=paused?'Возобновить автосмену':'Остановить автосмену';
  btn.setAttribute('aria-label',btn.title);
 }
 function schedule(){
  clearTimeout(timer);
  if(mode!=='cinema'||paused||document.hidden||list.length<2)return;
  timer=setTimeout(()=>{
   if(!queue.length)queue=list.map((_,i)=>i).filter(i=>i!==index);
   const next=queue.splice(Math.floor(Math.random()*queue.length),1)[0];
   select(next,true);
  },3000);
 }
 function pause(){
  paused=true;clearTimeout(timer);syncPlay();
 }
 function select(i,automatic=false){
  stage.querySelectorAll('.cv-previous').forEach(el=>el.remove());
  if(!automatic){pause();chosen=true;queue=[]}
  index=i;
  const c=list[index],cinema=mode==='cinema';
  const area=stage.querySelector('.cv-info');
  const prev=stage.querySelector('.shot .pic:not(.old)');
  if(cinema){
   const shot=stage.querySelector('.shot');
   shot.querySelector('.old')?.remove();
   if(prev){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)prev.remove();
    else{prev.classList.add('old');prev.addEventListener('animationend',()=>prev.remove(),{once:true})}
   }
   shot.insertAdjacentHTML('beforeend',face(c,true));
   shot.querySelector('small').textContent=serial(index)+' / '+list.length;
   stage.querySelector('.railtitle span').textContent=c.status;
  }
  const intro=`<div><small>${c.team}</small><h2>${c.name}</h2>${c.actor}<p class="lead">${c.desc}</p>${c.apply}</div>`;
  const fade=cinema&&prev&&automatic&&!reduced.matches;
  changeText(area,cinema?intro:`<div class="record"><div class="print">${face(c)}<small>${c.status}</small></div>${intro}</div>`,fade);
  const bio=stage.querySelector('.cv-bio');
  changeText(bio,c.bio,fade);
  stage.querySelectorAll('[data-hero]').forEach((el,k)=>el.setAttribute('aria-pressed',k===index));
  centerPortrait(stage.querySelector('[data-hero][aria-pressed=true]'),automatic);
  schedule();
 }
 function render(){
  cancelAnimationFrame(scrollFrame);
  clearTimeout(timer);
  bar.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===mode));
  cards.hidden=mode!=='original';
  stage.hidden=!cards.hidden;stage.replaceChildren();
  if(!cards.hidden){
   if(chosen){
    const card=list[index].card;
    card.querySelector('details').open=true;
    if(card.getBoundingClientRect().top>innerHeight-120)card.scrollIntoView({block:'start'});
   }
   return;
  }
  const cinema=mode==='cinema';
  const buttons=list.map((c,i)=>`<button data-hero="${i}">${cinema?'':'<span>'+serial(i)+'</span>'}${face(c)}${c.name}</button>`).join('');
  stage.innerHTML=cinema?
   `<div class="screen"><div class="shot"><small></small></div><article><div class="cv-info"></div><div class="bottom"><button class="action">О герое ↓</button>${controls()}</div></article></div>
    <div class="railtitle"><h3>Все герои</h3><span></span></div><div class="rail">${buttons}</div><div class="cv-bio notes" tabindex="-1"></div>`:
   `<div class="folder"><aside><div class="directory"><h3>Указатель</h3><small>${list.length}</small></div><div class="list">${buttons}</div></aside>
    <article class="paper"><div class="directory"><small class="number"></small>${controls()}</div><div class="cv-info"></div><div class="cv-bio sheets"></div></article></div>`;
  if(!cinema)stage.querySelector('.number').textContent='Личное дело № '+serial(index);
  syncPlay();select(index,true);
 }
 bar.onclick=event=>{
  const btn=event.target.closest('button');
  if(!btn||mode===btn.dataset.mode)return;
  mode=btn.dataset.mode;
  try{localStorage.setItem(key,mode)}catch{}
  render();
 };
 cards.addEventListener('toggle',event=>{
  if(event.target.open&&mode==='original'){
   const i=list.findIndex(c=>c.card.contains(event.target));
   if(i>=0){index=i;chosen=true;queue=[];pause()}
  }
 },true);
 stage.onclick=event=>{
  const b=event.target.closest('button');
  if(!b){
   if(mode==='cinema'&&event.target.closest('.screen,.cv-bio')){pause();chosen=true}
   return;
  }
  if(b.hasAttribute('data-play')){paused=!paused;syncPlay();schedule();return}
  if(b.classList.contains('action')){
   pause();chosen=true;
   const bio=stage.querySelector('.cv-bio');bio.focus({preventScroll:true});bio.scrollIntoView({block:'center'});return;
  }
  if(b.hasAttribute('data-hero'))select(+b.dataset.hero);
  if(b.hasAttribute('data-step'))select((index+list.length+Number(b.dataset.step))%list.length);
  const number=stage.querySelector('.number');
  if(number)number.textContent='Личное дело № '+serial(index);
 };
 document.addEventListener('visibilitychange',schedule);
 render();
 return ()=>{clearTimeout(timer);cancelAnimationFrame(scrollFrame);document.removeEventListener('visibilitychange',schedule)};
}
