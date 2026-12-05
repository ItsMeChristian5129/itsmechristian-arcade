// This gain sits after the Scratch mixer. It silences a background tab without
// pausing the game, resetting sounds, or changing the game's own volume.
(() => {
  'use strict';
  let handoff=false, hostHidden=false, focusLost=false, timer;
  let mixer=null, gate=null;
  const mutedMedia=new WeakMap();
  function hidden(){
    try{return document.hidden||window.top.document.hidden;}catch{return document.hidden;}
  }
  function setMedia(media,mute){
    if(mute){
      if(!mutedMedia.has(media))mutedMedia.set(media,media.muted);
      media.muted=true;
    }else if(mutedMedia.has(media)){
      media.muted=mutedMedia.get(media);
      mutedMedia.delete(media);
    }
  }
  function shouldMute(){return handoff||hostHidden||focusLost||hidden();}
  function setupGate(mute){
    const engine=window.Scratch?.audioEngine||window.vm?.runtime?.audioEngine;
    const context=engine?.audioContext, input=engine?.getInputNode?.()||engine?.inputNode;
    if(!context||!input||mixer===input)return;
    try{
      const gain=context.createGain();gain.gain.value=mute?0:1;
      input.disconnect(context.destination);
      try{input.connect(gain);gain.connect(context.destination);}
      catch(error){input.connect(context.destination);throw error;}
      mixer=input;gate=gain;
    }catch{}
  }
  function update(){
    const mute=shouldMute();
    setupGate(mute);
    if(gate)gate.gain.value=mute?0:1;
    document.documentElement.dataset.arcadeAudio=mute?'muted':'active';
    for(const media of document.querySelectorAll('audio,video'))setMedia(media,mute);
  }
  window.arcadeGameAudio={
    setHostState(state){
      handoff=Boolean(state.handoff);
      hostHidden=Boolean(state.hidden);
      update();
    }
  };
  document.addEventListener('play',event=>{
    if(event.target instanceof HTMLMediaElement)setMedia(event.target,shouldMute());
  },true);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pagehide',()=>{hostHidden=true;update();});
  window.addEventListener('pageshow',()=>{hostHidden=false;focusLost=false;update();});
  window.addEventListener('focus',()=>{clearTimeout(timer);focusLost=false;update();});
  window.addEventListener('pointerdown',()=>{focusLost=false;update();},{passive:true,capture:true});
  if(window===window.top)window.addEventListener('blur',()=>{
    clearTimeout(timer);timer=setTimeout(()=>{focusLost=!document.hasFocus();update();},0);
  });
  document.addEventListener('DOMContentLoaded',update,{once:true});
  window.addEventListener('load',update,{once:true});
  update();
})();
