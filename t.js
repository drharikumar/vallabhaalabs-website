try{(function(){const h=location.hostname;if(h!=='vallabhaa.com'&&h!=='www.vallabhaa.com'||!navigator.sendBeacon)return;try{if(localStorage.getItem('vl-owner'))return}catch(e){}
let t0=document.visibilityState==='visible'?Date.now():0,acc=0,first=1;
const flush=()=>{if(t0){acc+=Date.now()-t0;t0=0}const s=Math.round(acc/1000);if(s<1)return;acc=0;
navigator.sendBeacon('/api/t',new Blob([JSON.stringify({p:location.pathname,s:Math.min(s,3600),n:first})],{type:'text/plain'}));first=0};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();else t0=Date.now()});
addEventListener('pagehide',flush)})()}catch(e){}
