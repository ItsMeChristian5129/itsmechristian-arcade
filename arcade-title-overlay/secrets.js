// Brief visual cameos in the lobby and player. These never change game state.
(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const library=get('library'), player=get('player'), heading=get('game-title');
  const overlay=get('secret-effect'), announcement=get('secret-announcement');
  const cube='games/super-falling-cubes-2-demo/assets/e5c774a231eab7c64275776c2a2e8e7a.svg';
  const blob='games/ultra-blobs-1v1/assets/b58d1418aade9c77f4bf1fdb1cd6d3c0.svg';
  const circle='games/circle-battles-beta/assets/ab8ee4064c0b267426f875bedfa09c40.svg';
  let timer=0;
  function img(src,cls=''){
    const n=new Image();n.src=src;n.alt='';n.decoding='async';n.className=cls;return n;
  }
  function clear(){
    clearTimeout(timer);
    overlay.replaceChildren();
    overlay.className='';
    announcement.textContent='';
  }
  function cameo(name,label,origin,items,duration=1500){
    clear();
    overlay.className=name;
    if(origin){
      const rect=origin.getBoundingClientRect();
      const y=name==='runner'?rect.bottom:rect.top+rect.height/2;
      overlay.style.setProperty('--egg-x',Math.max(44,Math.min(innerWidth-44,rect.left+rect.width/2))+'px');
      overlay.style.setProperty('--egg-y',Math.max(48,Math.min(innerHeight-54,y))+'px');
    }
    overlay.append(...items);
    announcement.textContent=label;
    timer=setTimeout(clear,duration);
  }
  function rapid(count,filter,fire){
    let taps=0,last=0;
    return event=>{
      if(!filter(event)){taps=0;return;}
      const now=performance.now();
      taps=now-last<750?taps+1:1;last=now;
      if(taps===count){taps=0;fire(event);}
    };
  }
  get('arcade-name').addEventListener('click',rapid(5,()=>!library.hidden,()=>{
    const sprites=Array.from({length:8},(_,i)=>{
      const n=img(cube);
      n.style.setProperty('--x',7+i*12+'%');n.style.setProperty('--delay',i%3*95+'ms');
      n.style.setProperty('--spin',i%2?'210deg':'-210deg');n.style.setProperty('--hue',i%3*98+'deg');
      return n;
    });
    cameo('cube-shower','A shower of Super Falling Cubes.',null,sprites,1650);
  }));

  const svg='http://www.w3.org/2000/svg';
  function paw(){
    const shape=document.createElementNS(svg,'svg');shape.setAttribute('viewBox','0 0 22 23');
    for(const [x,y,r] of [[4,8,2.3],[9,5,2.4],[14,5,2.4],[19,8,2.3],[11.5,15,5.2]]){
      const pad=document.createElementNS(svg,'circle');
      pad.setAttribute('cx',x);pad.setAttribute('cy',y);pad.setAttribute('r',r);shape.append(pad);
    }
    return shape;
  }
  const cards={
    'ultra-blobs-1v1':cover=>cameo('blobs-meet','A blue blob and a red blob bump into each other.',cover,[img(blob,'blue'),img(blob,'red')]),
    'bear-hunter-rehunted':cover=>cameo('bear-tracks','Bear tracks cross the Bear Hunter cover.',cover,[paw(),paw(),paw()])
  };
  for(const [slug,reveal] of Object.entries(cards)){
    const button=document.querySelector('.game[data-game="'+slug+'"]');
    const cover=button?.querySelector('.cover-shell');
    if(!cover)continue;
    cover.classList.add('hold-cover');
    let press=null,suppressUntil=0;
    const cancel=()=>{
      if(!press)return;
      clearTimeout(press.timeout);press=null;
    };
    cover.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0)return;
      cancel();suppressUntil=0;
      press={id:event.pointerId,x:event.clientX,y:event.clientY,fired:false,timeout:setTimeout(()=>{
        if(!press||library.hidden)return;
        press.fired=true;reveal(cover);
      },670)};
    });
    window.addEventListener('pointermove',event=>{
      if(press&&!press.fired&&event.pointerId===press.id&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>11)cancel();
    });
    window.addEventListener('pointerup',event=>{
      if(press&&event.pointerId===press.id){
        if(press.fired)suppressUntil=performance.now()+550;
        cancel();
      }
    });
    window.addEventListener('pointercancel',event=>{if(press?.id===event.pointerId)cancel();});
    window.addEventListener('blur',cancel);
    cover.addEventListener('dragstart',event=>event.preventDefault());
    cover.addEventListener('contextmenu',event=>{if(press)event.preventDefault();});
    button.addEventListener('click',event=>{
      if(event.detail>0&&cover.contains(event.target)&&performance.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation();suppressUntil=0;}
    },true);
  }

  const titles={
    'endless-minesweeper':()=>cameo('mine-tile','A Minesweeper tile marked one.',heading,[img('secret-art/number-one.png')]),
    'block-ultimate':()=>cameo('shield-charm','The Block Ultimate shield charm.',heading,[img('secret-art/shield.png')]),
    'run-from-the-guy-2':()=>cameo('runner','Red Ball makes a run for it.',get('stage'),[img('secret-art/red-ball.png')],1700)
  };
  let titleTap=()=>{},backdropTap=()=>{};
  function setPlayer(){
    clear();
    const slug=player.dataset.game;
    titleTap=rapid(3,()=>!player.hidden&&!document.fullscreenElement&&!player.classList.contains('is-expanded')&&Boolean(titles[slug]),()=>titles[slug]());
    backdropTap=rapid(3,event=>{
      if(slug!=='circle-battles-beta'||player.hidden||document.fullscreenElement||player.classList.contains('is-expanded'))return false;
      return [document.documentElement,document.body,document.querySelector('.profile'),player].includes(event.target);
    },()=>cameo('circles-combine','Two Circle Battles circles combine, then split.',heading,[img(circle,'first'),img(circle,'second')],1700));
  }
  new MutationObserver(setPlayer).observe(player,{attributeFilter:['data-game']});
  setPlayer();
  heading.addEventListener('click',event=>titleTap(event));
  heading.addEventListener('keydown',event=>{if(!event.repeat&&(event.key==='Enter'||event.key===' ')){event.preventDefault();titleTap(event);}});
  document.addEventListener('click',event=>backdropTap(event));
  document.addEventListener('fullscreenchange',clear);
  get('fullscreen').addEventListener('click',clear);
})();
