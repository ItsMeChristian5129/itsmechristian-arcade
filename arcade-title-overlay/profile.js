'use strict';
const el=id=>document.getElementById(id);
const grid=el('grid'),stage=el('stage'),standalone=el('standalone'),catalog=window.ARCADE_GAMES||[];
const player=el('player'),fullscreen=el('fullscreen'),mobileMode=el('mobile-mode'),inputConfirm=el('input-confirm');
// These seven original exports use a 480×360 stage. The other six use 640×360.
const classicStage=new Set(['bear-hunter','bear-hunter-rehunted','haddie-forever','i-wanna-be-the-balls','run-from-the-guy-2','ultra-blobs-1v1','weapon-ball-battles-the-remake']);
const titleStyles={
  'super-falling-cubes-2-demo':{art:true,tag:'Demo'},
  'ultra-blobs-1v1':{art:true},
  'weapon-ball-battles-the-remake':{art:true,tag:'The Remake'},
  'i-wanna-be-the-balls':{font:'anton'},
  'bear-hunter-rehunted':{font:'pixel'},
  'haddie-forever':{font:'pixel'},
  'endless-minesweeper':{font:'sweeper'},
  'circle-battles-beta':{art:true},
  'super-falling-cubes-v100':{art:true},
  'weapon-ball-battle':{art:true,ground:true},
  'block-ultimate':{art:true},
  'bear-hunter':{font:'curly'},
  'run-from-the-guy-2':{art:true}
};
function titleFor(game){
  const style=titleStyles[game.slug]||{};
  const box=document.createElement('span');
  box.className='game-caption';
  if(style.art){
    if(style.ground)box.classList.add('caption-ground');
    const image=document.createElement('img');
    image.className='game-logo';image.alt='';image.decoding='async';
    image.src='titles/'+game.slug+'.webp';
    image.onerror=()=>box.replaceChildren(document.createTextNode(game.title));
    box.append(image);
    if(style.tag){
      const tag=document.createElement('small');tag.textContent=style.tag;box.append(tag);
    }
  }else{
    if(style.font)box.classList.add('font-'+style.font);
    box.textContent=game.title;
  }
  return box;
}
let active=null,previousFocus=null,scrollYBefore=0;
const requestedInput=new Map();
function isMobile(){
  return requestedInput.get(active?.slug)??Boolean(navigator.maxTouchPoints||matchMedia('(pointer: coarse)').matches||/Mobile|Android|iPhone|iPad/i.test(navigator.userAgent));
}
function syncInput(){
  const on=isMobile();
  mobileMode.textContent=on?'Mobile mode: on':'Mobile mode';
  mobileMode.setAttribute('aria-pressed',String(on));
  player.dataset.mobileMode=String(on);
}
function buildURL(game){
  const url=new URL(game.build,document.baseURI);
  const chosen=requestedInput.get(game.slug);
  if(chosen!==undefined)url.searchParams.set('arcade-input',chosen?'mobile':'desktop');
  return url.href;
}
function mountGame(){
  syncInput();
  const frame=document.createElement('iframe');
  frame.title=active.title;frame.src=buildURL(active);frame.allow='autoplay; fullscreen; gamepad';frame.allowFullscreen=true;
  standalone.href=frame.src;
  frame.addEventListener('load',syncStageSize);
  stage.replaceChildren(frame);
}
mobileMode.onclick=()=>{
  inputConfirm.hidden=!inputConfirm.hidden;
  mobileMode.setAttribute('aria-expanded',String(!inputConfirm.hidden));
  if(!inputConfirm.hidden){
    el('input-message').textContent=(isMobile()?'Turn mobile mode off?':'Turn mobile mode on?')+' Switching restarts this game.';
    el('cancel-input').focus();
  }
};
function closeInput(){
  inputConfirm.hidden=true;
  mobileMode.setAttribute('aria-expanded','false');
}
el('cancel-input').onclick=()=>{closeInput();mobileMode.focus();};
el('apply-input').onclick=()=>{
  if(!active)return;
  requestedInput.set(active.slug,!isMobile());
  closeInput();mountGame();mobileMode.focus();
};
for(const [index,game] of catalog.entries()){
  const button=document.createElement('button');button.type='button';button.className='game';
  button.setAttribute('aria-label',game.title);button.dataset.game=game.slug;
  const cover=document.createElement('img');cover.className='game-cover';cover.src=game.cover;cover.alt='';cover.loading='lazy';cover.decoding='async';
  const shell=document.createElement('span');shell.className='cover-shell';
  const glow=cover.cloneNode();glow.className='cover-glow';glow.setAttribute('aria-hidden','true');
  shell.append(glow,cover);
  button.style.setProperty('--arrive',Math.min(index,5)*34+'ms');
  button.append(shell,titleFor(game));
  button.onclick=()=>{previousFocus=button;scrollYBefore=window.scrollY;history.pushState({arcadeGame:true},'', '#play-'+game.slug);show(game);};
  grid.append(button);
}
function show(game){
  if(active?.slug===game?.slug)return;
  const leaving=Boolean(active);active=game||null;
  player.dataset.game=active?.slug||'';
  closeInput();
  if(leaving){setExpanded(false);if(document.fullscreenElement===player)document.exitFullscreen().catch(()=>{});}
  stage.replaceChildren();
  el('library').hidden=Boolean(active);el('player').hidden=!active;
  const hasCover=Boolean(active?.cover&&/^[a-z0-9-]+$/.test(active.slug));
  document.body.classList.toggle('has-game-cover',hasCover);
  if(hasCover)document.body.style.setProperty('--game-wallpaper','url("backdrops/'+active.slug+'.webp")');
  else document.body.style.removeProperty('--game-wallpaper');
  if(!active){standalone.removeAttribute('href');if(leaving){window.scrollTo(0,scrollYBefore);previousFocus?.focus({preventScroll:true});}return;}
  stage.style.setProperty('--game-aspect',String(classicStage.has(active.slug)?4/3:16/9));
  el('game-title').setAttribute('aria-label',active.title);
  el('game-title').replaceChildren(titleFor(active));
  mountGame();
  el('game-title').focus();window.scrollTo(0,0);
}
function fromLocation(){show(catalog.find(g=>location.hash==='#play-'+g.slug));}
el('back').onclick=()=>{if(history.state?.arcadeGame)history.back();else{history.replaceState(null,'',location.pathname+location.search);show(null);}};
// Prefer the native API, but fill the viewport when the browser or an embedding app blocks it.
function isExpanded(){return document.fullscreenElement===player||player.classList.contains('is-expanded');}
function syncStageSize(){
  const frame=stage.querySelector('iframe');
  const mode=isExpanded()&&document.documentElement.dataset.fill!=='off'?'stretch':'preserve-ratio';
  try{
    const game=frame?.contentWindow?.scaffolding;
    if(game&&game.resizeMode!==mode){game.resizeMode=mode;game.relayout();}
  }catch{}
}
window.addEventListener('arcade-settings-change',syncStageSize);
function syncFullscreen(){
  const expanded=isExpanded();
  fullscreen.textContent=expanded?'Exit fullscreen':'Fullscreen';
  fullscreen.setAttribute('aria-pressed',String(expanded));
  syncStageSize();
}
function setExpanded(expanded){
  player.classList.toggle('is-expanded',expanded);
  document.body.classList.toggle('arcade-expanded',expanded);
  syncFullscreen();
}
let fullscreenPending=false;
fullscreen.onclick=async()=>{
  if(!active||fullscreenPending)return;
  if(player.classList.contains('is-expanded')){setExpanded(false);return;}
  if(document.fullscreenElement===player){try{await document.exitFullscreen();}catch{}return;}
  const slug=active.slug;
  fullscreenPending=true;
  try{
    if(!document.fullscreenEnabled||!player.requestFullscreen)throw new Error('Native fullscreen unavailable');
    await player.requestFullscreen();
  }catch{
    if(active?.slug===slug)setExpanded(true);
  }finally{
    fullscreenPending=false;
    syncFullscreen();
  }
};
document.addEventListener('fullscreenchange',syncFullscreen);

document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!inputConfirm.hidden){closeInput();mobileMode.focus();return;}
  if(event.key==='Escape'&&player.classList.contains('is-expanded')){setExpanded(false);fullscreen.focus();}
});
window.addEventListener('popstate',fromLocation);
window.addEventListener('hashchange',fromLocation);
fromLocation();
