'use strict';
const el=id=>document.getElementById(id);
const grid=el('grid'),stage=el('stage'),backdrop=el('player-backdrop'),coverArt=el('player-cover'),standalone=el('standalone'),catalog=window.ARCADE_GAMES||[];
const player=el('player'),fullscreen=el('fullscreen');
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
for(const [index,game] of catalog.entries()){
  const button=document.createElement('button');button.type='button';button.className='game';
  button.setAttribute('aria-label',game.title);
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
  if(leaving){setExpanded(false);if(document.fullscreenElement===player)document.exitFullscreen().catch(()=>{});}
  stage.replaceChildren();
  el('library').hidden=Boolean(active);el('player').hidden=!active;
  backdrop.hidden=!active?.cover;
  if(!active){coverArt.removeAttribute('src');standalone.removeAttribute('href');if(leaving){window.scrollTo(0,scrollYBefore);previousFocus?.focus({preventScroll:true});}return;}
  if(active.cover)coverArt.src=active.cover;else coverArt.removeAttribute('src');
  standalone.href=active.build;
  el('game-title').setAttribute('aria-label',active.title);
  el('game-title').replaceChildren(titleFor(active));
  const frame=document.createElement('iframe');
  frame.title=active.title;frame.src=active.build;frame.allow='autoplay; fullscreen; gamepad';frame.allowFullscreen=true;
  stage.append(frame);
  el('game-title').focus();window.scrollTo(0,0);
}
function fromLocation(){show(catalog.find(g=>location.hash==='#play-'+g.slug));}
el('back').onclick=()=>{if(history.state?.arcadeGame)history.back();else{history.replaceState(null,'',location.pathname+location.search);show(null);}};
// Prefer the native API, but fill the viewport when the browser or an embedding app blocks it.
function syncFullscreen(){
  const expanded=document.fullscreenElement===player||player.classList.contains('is-expanded');
  fullscreen.textContent=expanded?'Exit fullscreen':'Fullscreen';
  fullscreen.setAttribute('aria-pressed',String(expanded));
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

// The secrets stay in the lobby and never intercept the games' controls.
const library=el('library'),secret=el('arcade-secret'),invader=el('pixel-invader');
let messageTimer=0;
function reveal(text){
  clearTimeout(messageTimer);
  secret.textContent=text;
  messageTimer=setTimeout(()=>{secret.textContent='';},4000);
}
let nameTaps=0,lastTap=0;
el('arcade-name').onclick=()=>{
  if(active)return;
  const now=performance.now();
  nameTaps=now-lastTap<1800?nameTaps+1:1;
  lastTap=now;
  if(nameTaps<5)return;
  nameTaps=0;
  const on=library.classList.toggle('party-mode');
  reveal(on?'♪ Party mode unlocked':'Party mode off');
};
invader.onclick=()=>{
  const on=library.classList.toggle('invader-found');
  invader.setAttribute('aria-pressed',String(on));
  reveal(on?'👾 Secret visitor found!':'The visitor went home.');
};
const code=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
let sequence=0;
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&player.classList.contains('is-expanded')){setExpanded(false);fullscreen.focus();return;}
  if(active||event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))return;
  const key=event.key.length===1?event.key.toLowerCase():event.key;
  sequence=(key===code[sequence]?sequence+1:key===code[0]?1:0);
  if(sequence===code.length){
    sequence=0;
    const on=library.classList.toggle('crt-mode');
    reveal(on?'CRT mode unlocked':'CRT mode off');
  }
});
window.addEventListener('popstate',fromLocation);
window.addEventListener('hashchange',fromLocation);
fromLocation();
