'use strict';
const el=id=>document.getElementById(id);
const grid=el('grid'),stage=el('stage'),backdrop=el('player-backdrop'),coverArt=el('player-cover'),standalone=el('standalone'),catalog=window.ARCADE_GAMES||[];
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
for(const game of catalog){
  const button=document.createElement('button');button.type='button';button.className='game';
  button.setAttribute('aria-label',game.title);
  const cover=document.createElement('img');cover.className='game-cover';cover.src=game.cover;cover.alt='';cover.loading='lazy';cover.decoding='async';
  button.append(cover,titleFor(game));
  button.onclick=()=>{previousFocus=button;scrollYBefore=window.scrollY;history.pushState({arcadeGame:true},'', '#play-'+game.slug);show(game);};
  grid.append(button);
}
function show(game){
  if(active?.slug===game?.slug)return;
  const leaving=Boolean(active);active=game||null;stage.replaceChildren();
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
  el('fullscreen').hidden=!(document.fullscreenEnabled&&frame.requestFullscreen);
  el('game-title').focus();window.scrollTo(0,0);
}
function fromLocation(){show(catalog.find(g=>location.hash==='#play-'+g.slug));}
el('back').onclick=()=>{if(history.state?.arcadeGame)history.back();else{history.replaceState(null,'',location.pathname+location.search);show(null);}};
el('fullscreen').onclick=()=>stage.querySelector('iframe')?.requestFullscreen().catch(()=>{});
window.addEventListener('popstate',fromLocation);
window.addEventListener('hashchange',fromLocation);
fromLocation();
