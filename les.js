const rot=document.documentElement,knapper=document.querySelectorAll('.valg button');
function vis(v){rot.dataset.vis=v;knapper.forEach(k=>k.setAttribute('aria-pressed',k.dataset.v===v));try{localStorage.setItem('vis',v)}catch(e){}}
knapper.forEach(k=>k.addEventListener('click',()=>vis(k.dataset.v)));
try{const v=localStorage.getItem('vis');if(['begge','latin','norsk'].includes(v))vis(v)}catch(e){}
