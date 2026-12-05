(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const root=document.documentElement, dialog=get('settings'), player=get('player'), tip=get('touch-tip');
  const defaults={glow:true,backdrop:true,motion:true,tips:true};
  const key='imc-arcade-settings-v1';
  let saved={...defaults};
  try{
    const value=JSON.parse(localStorage.getItem(key)||'null');
    for(const name of Object.keys(defaults))if(typeof value?.[name]==='boolean')saved[name]=value[name];
  }catch{}
  const inputs=[...dialog.querySelectorAll('input[type=checkbox]')];
  const coarse=matchMedia('(pointer: coarse)'), noHover=matchMedia('(hover: none)');
  const portrait=matchMedia('(orientation: portrait)');
  let sawTouch=false;
  // These original builds have explicit touch detection or on-screen mobile controls.
  const touchInputs=new Set(['bear-hunter','endless-minesweeper','haddie-forever','run-from-the-guy-2','super-falling-cubes-2-demo','ultra-blobs-1v1','weapon-ball-battles-the-remake']);
  function updateMobile(){
    const touch=sawTouch||coarse.matches||(navigator.maxTouchPoints>0&&noHover.matches);
    root.dataset.touchInput=String(touch);
    get('device-check').textContent=touch?'Touch input detected. Touch tips are '+(saved.tips?'on.':'off.'):'Mouse or keyboard mode. Touch tips appear when touch input is detected.';
    const game=player.dataset.game;
    tip.hidden=!touch||!saved.tips||!game||player.hidden;
    if(tip.hidden)return;
    const playTip=touchInputs.has(game)?'This game includes touch inputs. Look for on-screen controls.':'Touch support varies by game. If taps don’t control it, try a keyboard.';
    const text=portrait.matches?playTip+' Rotate to landscape for a larger view.':playTip;
    if(tip.textContent!==text)tip.textContent=text;
  }
  function apply(persist=false){
    for(const input of inputs){
      const on=saved[input.name];input.checked=on;root.dataset[input.name]=on?'on':'off';
    }
    if(persist)try{localStorage.setItem(key,JSON.stringify(saved));}catch{}
    updateMobile();
  }
  dialog.addEventListener('change',event=>{
    const input=event.target;
    if(!inputs.includes(input))return;
    saved[input.name]=input.checked;apply(true);
  });
  get('open-settings').addEventListener('click',()=>{
    if(dialog.open)return;
    updateMobile();dialog.showModal();
  });
  get('reset-settings').addEventListener('click',()=>{saved={...defaults};apply(true);});
  for(const m of [coarse,noHover,portrait])m.addEventListener?.('change',updateMobile);
  document.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'&&!sawTouch){sawTouch=true;updateMobile();}
  },{passive:true});
  new MutationObserver(updateMobile).observe(player,{attributeFilter:['hidden','data-game']});
  apply();

  // Older engines that lack container-height units still fit the original stage.
  if(!CSS.supports('width','1cqh')&&'ResizeObserver' in window){
    const stage=get('stage');
    new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      if(!width||!height)return;
      const ratio=Number(stage.style.getPropertyValue('--game-aspect'))||16/9;
      const fitWidth=Math.min(width,height*ratio);
      stage.style.setProperty('--fit-width',fitWidth+'px');
      stage.style.setProperty('--fit-height',fitWidth/ratio+'px');
    }).observe(stage);
  }
})();
