// Some original Scratch games detect phones by checking for “Mobile” in the
// user agent. In particular, a touch-enabled iPad can report a desktop UA.
// Normalize the signals inside the game only, before its extensions start.
(() => {
  'use strict';
  const requested=new URLSearchParams(location.search).get('arcade-input');
  const ua=navigator.userAgent;
  const points=navigator.maxTouchPoints||0;
  const detected=points>0||/Mobile|Android|iPhone|iPad/i.test(ua);
  const mobile=requested==='mobile'||(requested!=='desktop'&&detected);
  function expose(name,value){
    try{Object.defineProperty(navigator,name,{configurable:true,get:()=>value});}catch{}
  }
  if(mobile){
    if(!/Mobile|Android/i.test(ua))expose('userAgent',ua+' Mobile');
    if(points===0&&requested==='mobile')expose('maxTouchPoints',1);
  }else if(requested==='desktop'){
    if(points)expose('maxTouchPoints',0);
    if(/Mobile|Android/i.test(ua))expose('userAgent',ua.replace(/Mobile|Android/gi,''));
  }
  document.documentElement.dataset.arcadeMobile=String(mobile);
})();
