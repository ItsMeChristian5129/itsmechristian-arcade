// Easter eggs belong to the arcade lobby, not to the self-hosted game builds.
(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const library=byId('library'), hatch=byId('secret-hatch'), room=byId('secret-room');
  const menu=byId('secret-menu'), scene=byId('secret-scene'), notice=byId('arcade-secret'), rain=byId('cube-rain');
  const cubeArt='games/super-falling-cubes-2-demo/assets/e5c774a231eab7c64275776c2a2e8e7a.svg';
  const blobArt='games/ultra-blobs-1v1/assets/b58d1418aade9c77f4bf1fdb1cd6d3c0.svg';
  const circleArt='games/circle-battles-beta/assets/ab8ee4064c0b267426f875bedfa09c40.svg';
  const key='imc-arcade-keepsakes-v1', found=new Set();
  let noticeTimer=0,rainTimer=0,taps=0,lastTap=0;
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'[]');
    if(Array.isArray(saved))for(const id of saved)if(typeof id==='string')found.add(id);
  }catch{}
  const make=(tag,classes,text='')=>{
    const n=document.createElement(tag);n.className=classes;n.textContent=text;return n;
  };
  const action=(label,run,classes='secret-action')=>{
    const b=make('button',classes,label);b.type='button';b.addEventListener('click',run);return b;
  };
  const art=(src,classes='')=>{
    const i=make('img',classes);i.alt='';i.src=src;i.decoding='async';return i;
  };
  const note=(content,text)=>{
    const line=make('p','secret-result',text);line.setAttribute('role','status');line.setAttribute('aria-live','polite');content.append(line);return line;
  };
  const group=(name,cls)=>{const g=make('div',cls);g.setAttribute('role','group');g.setAttribute('aria-label',name);return g;};

  const eggs=[
    {id:'blobs',slot:'Blue / Red',name:'Ultra Blobs 1v1',slug:'ultra-blobs-1v1',render:blobs},
    {id:'mines',slot:'Tile 09',name:'Endless Minesweeper',slug:'endless-minesweeper',render:mines},
    {id:'tracks',slot:'Strange tracks',name:'Bear Hunter Rehunted',slug:'bear-hunter-rehunted',render:tracks},
    {id:'charm',slot:'Charm slot',name:'Block Ultimate',slug:'block-ultimate',render:charm},
    {id:'circles',slot:'Test chamber',name:'Circle Battles V2',slug:'circle-battles-beta',render:circles},
    {id:'chase',slot:'Exit route',name:'Run from the guy 2',slug:'run-from-the-guy-2',render:chase}
  ];
  function updateCount(){
    const total=eggs.length+1;
    const count=eggs.filter(e=>found.has(e.id)).length+Number(found.has('cubes'));
    byId('secret-count').textContent=count+' / '+total+' secrets found';
    for(const b of menu.children)b.classList.toggle('found',found.has(b.dataset.egg));
  }
  function collect(id){
    if(found.has(id))return;
    found.add(id);updateCount();
    try{localStorage.setItem(key,JSON.stringify([...found]));}catch{}
  }
  function announce(text){
    clearTimeout(noticeTimer);notice.textContent=text;
    noticeTimer=setTimeout(()=>{notice.textContent='';},2800);
  }
  byId('arcade-name').addEventListener('click',()=>{
    if(library.hidden)return;
    const now=performance.now();taps=now-lastTap<1800?taps+1:1;lastTap=now;
    if(taps<5)return;
    taps=0;collect('cubes');announce('Super Falling Cubes: cube shower!');
    clearTimeout(rainTimer);
    const cubes=Array.from({length:11},(_,i)=>{
      const img=art(cubeArt,'rain-cube');
      img.style.setProperty('--left',3+i*9+'%');
      img.style.setProperty('--delay',(i%4)*.13+'s');
      img.style.setProperty('--turn',(i%2?-290:300)+'deg');
      img.style.setProperty('--hue',(i%3)*95+'deg');
      img.style.setProperty('--size',32+(i%4)*11+'px');
      return img;
    });
    rain.replaceChildren(...cubes);
    rainTimer=setTimeout(()=>rain.replaceChildren(),2450);
  });
  function openRoom(open){
    room.hidden=!open;hatch.setAttribute('aria-expanded',String(open));
    if(open){clearTimeout(noticeTimer);notice.textContent='';clearTimeout(rainTimer);rain.replaceChildren();updateCount();byId('secret-title').focus({preventScroll:true});room.scrollIntoView({block:'nearest'});}
    else{scene.replaceChildren();scene.hidden=true;hatch.focus();for(const b of menu.children)b.setAttribute('aria-pressed','false');}
  }
  hatch.addEventListener('click',()=>openRoom(room.hidden));
  byId('secret-close').addEventListener('click',()=>openRoom(false));
  room.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();openRoom(false);}});
  for(const egg of eggs){
    const slot=action(egg.slot,()=>show(egg),'secret-slot');slot.dataset.egg=egg.id;slot.setAttribute('aria-pressed','false');menu.append(slot);
  }
  function show(egg){
    for(const b of menu.children)b.setAttribute('aria-pressed',String(b.dataset.egg===egg.id));
    const game=(window.ARCADE_GAMES||[]).find(g=>g.slug===egg.slug);
    const card=make('div','secret-scene-card');
    if(game?.cover)card.append(art(game.cover,'secret-scene-cover'));
    const body=make('div','secret-scene-body');
    const title=make('h3','',egg.name);title.tabIndex=-1;body.append(title);
    egg.render(body);card.append(body);
    scene.replaceChildren(card);scene.hidden=false;
    title.focus({preventScroll:true});scene.scrollIntoView({block:'nearest'});
  }

  function blobs(body){
    const choices=group('Pick a blob','secret-row blob-match');
    const msg=note(body,'Pick a side for a pocket-sized 1v1.');
    function fight(color){
      choices.classList.remove('clash');void choices.offsetWidth;choices.classList.add('clash');
      const winner=Math.random()<.5?'Blue':'Red';
      msg.textContent=winner===color?color+' blob wins. Nice pick!':winner+' blob wins this round. Rematch?';
      collect('blobs');
    }
    for(const color of ['Blue','Red']){
      const b=action(color+' blob',()=>fight(color),'secret-action blob-'+color.toLowerCase());
      b.prepend(art(blobArt));choices.append(b);
    }
    body.insertBefore(choices,msg);
  }
  function mines(body){
    const board=group('Mini minefield','mini-minefield');
    const msg=note(body,'Clear eight safe tiles. There’s one mine hiding here.');
    const reset=action('Reset board',start);
    body.insertBefore(board,msg);body.append(reset);
    function start(){
      board.replaceChildren();
      let safe=0,done=false;
      // One mine in a random corner. Revealed numbers count adjacent mines.
      const mine=[0,2,6,8][Math.floor(Math.random()*4)];
      msg.textContent='Clear eight safe tiles. There’s one mine hiding here.';
      for(let i=0;i<9;i++){
        const cell=action('?',()=>{
          if(done||cell.classList.contains('revealed'))return;
          cell.classList.add('revealed');cell.setAttribute('aria-disabled','true');
          if(i===mine){
            done=true;cell.classList.add('mine');cell.textContent='✹';cell.setAttribute('aria-label','Mine');
            msg.textContent='You found the mine. Reset to try again.';
            for(const tile of board.children)tile.setAttribute('aria-disabled','true');
            return;
          }
          const nearby=Math.abs(i%3-mine%3)<=1&&Math.abs(Math.floor(i/3)-Math.floor(mine/3))<=1?1:0;
          cell.textContent=String(nearby);
          cell.setAttribute('aria-label','Tile '+(i+1)+': '+nearby+' nearby mines');
          if(++safe===8){
            done=true;for(const tile of board.children)tile.setAttribute('aria-disabled','true');
            msg.textContent='Minefield cleared!';
            collect('mines');
          }else msg.textContent=safe+' / 8 safe tiles cleared';
        },'mine-tile');
        cell.setAttribute('aria-label','Tile '+(i+1));board.append(cell);
      }
    }
    start();
  }
  function tracks(body){
    const path=group('Paw-print trail','secret-row paw-trail');
    const msg=note(body,'Follow the three paw prints in order.');
    let next=1;
    for(let i=1;i<=3;i++){
      const b=action(String(i),()=>{
        if(i!==next){if(next<=3)msg.textContent='Try paw print '+next+' next.';return;}
        b.setAttribute('aria-disabled','true');b.classList.add('tracked');
        if(++next===4){msg.textContent='Trail complete. Something big passed through here.';collect('tracks');}
        else msg.textContent='Track '+i+' found. Follow the trail.';
      });
      const paw=document.createElementNS('http://www.w3.org/2000/svg','svg');
      paw.setAttribute('viewBox','0 0 22 22');paw.setAttribute('aria-hidden','true');
      const pads=[[4,8,2.2],[9,5,2.3],[14,5,2.3],[19,8,2.2],[11.5,15,5.2]];
      for(const [x,y,r] of pads){
        const pad=document.createElementNS(paw.namespaceURI,'circle');
        pad.setAttribute('cx',x);pad.setAttribute('cy',y);pad.setAttribute('r',r);pad.setAttribute('fill','currentColor');paw.append(pad);
      }
      b.prepend(paw);b.setAttribute('aria-label','Paw print '+i);path.append(b);
    }
    body.insertBefore(path,msg);
  }
  function charm(body){
    const tray=group('Charm choices','secret-row charm-tray');
    const msg=note(body,'Equip a charm from the Blockman’s stash.');
    for(const [name,icon,detail] of [['Strength','◆','A little more oomph.'],['Hearts','♥','A little more staying power.'],['Shield','⬟','A little more protection.']]){
      const b=action(icon+' '+name,()=>{
        for(const option of tray.children)option.setAttribute('aria-pressed',String(option===b));
        msg.textContent=name+' charm equipped. '+detail;collect('charm');
      });
      b.setAttribute('aria-pressed','false');tray.append(b);
    }
    body.insertBefore(tray,msg);
  }
  function circles(body){
    const stage=make('div','circle-test');
    stage.append(art(circleArt),art(circleArt,'circle-two'));
    const msg=note(body,'The test chamber has a Combine switch.');
    const combine=action('Combine',()=>{
      const on=stage.classList.toggle('combined');
      combine.textContent=on?'Split':'Combine';
      msg.textContent=on?'Combine mode engaged.':'Split mode engaged.';
      if(on)collect('circles');
    });
    body.insertBefore(stage,msg);body.insertBefore(combine,msg);
  }
  function chase(body){
    const track=make('div','escape-track');
    const runner=make('span','escape-runner');track.append(runner);
    track.setAttribute('aria-hidden','true');
    let step=0;
    const msg=note(body,'Three steps to the exit. Don’t wait around for the guy!');
    const run=action('Run!',()=>{
      if(step===3){step=0;run.textContent='Run!';msg.textContent='Ready for another sprint.';}
      else if(++step===3){run.textContent='Run again';msg.textContent='You made it out!';collect('chase');}
      else msg.textContent=step+' / 3 steps to the exit';
      track.style.setProperty('--distance',step*33.33+'%');
    });
    body.insertBefore(track,msg);body.insertBefore(run,msg);
  }
  updateCount();
})();
