// Leseren: bok.html?b=<navn på fil i tekster/>#<kapittel>.<avsnitt>
const $=id=>document.getElementById(id),BOKER=['meditations','suetonius','gallerkrigen'];
const ID=BOKER.find(b=>b===new URLSearchParams(location.search).get('b'))||BOKER[0];
const lager={les(k){try{return JSON.parse(localStorage.getItem('bok.'+k))}catch(e){return null}},skriv(k,v){try{localStorage.setItem('bok.'+k,JSON.stringify(v))}catch(e){}}};
const rolig=matchMedia('(prefers-reduced-motion:reduce)'),GAP=48;
const scene=$('scene');
let bok,fs=lager.les('skrift')||0,mal,sider=[],naa={k:0,s:0},anker={k:0,e:0,f:0},rot,flytter=null,merket=null;
const el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e};

/* ---------- Oppsett: hver bok deles i kapitler, hvert kapittel i sider med CSS-kolonner ---------- */
function maal(){
  const B=scene.clientWidth,H=scene.clientHeight,to=B>=900&&B/H>1.15;
  const ytre=B<700?10:20,hoyde=Math.max(200,Math.min(H-(B<700?6:20),900));
  const bredde=Math.floor(Math.min(B-2*ytre,to?hoyde*1.5:hoyde*.95,to?1240:720)/2)*2;
  const side=to?bredde/2:bredde,px=Math.round(Math.max(20,Math.min(side*.1,64)));
  return{to,hoyde,bredde,side,px,w:Math.floor(side-2*px),h:Math.floor(hoyde-88),x:Math.round((B-bredde)/2),y:Math.round((H-hoyde)/2)};
}
function lagFlyt(k){
  const f=el('div','flyt'),kap=bok.kap[k];f.lang='en';
  f.innerHTML=`<h2 lang="nb"></h2>${kap.html}`;f.firstChild.textContent=kap.navn;
  f.querySelectorAll('.note').forEach(a=>{a.setAttribute('role','button');a.tabIndex=0;a.setAttribute('aria-label','Note '+a.dataset.n)});
  Object.assign(f.style,{width:mal.w+'px',height:mal.h+'px',columnWidth:mal.w+'px',columnGap:GAP+'px'});
  return f;
}
function kapittel(k){
  if(sider[k])return sider[k];
  const f=lagFlyt(k),m=el('div','maaler');m.append(f);scene.append(m);
  const x0=f.getBoundingClientRect().left,steg=mal.w+GAP,omr=[],r=document.createRange();let n=1;
  for(const e of f.children){
    r.selectNodeContents(e);let a=1e9,b=0;
    for(const c of r.getClientRects()){if(!c.width)continue;const s=Math.floor((c.left-x0+1)/steg);a=Math.min(a,s);b=Math.max(b,s)}
    if(a===1e9)a=b=0;omr.push([a,b]);n=Math.max(n,b+1);
  }
  m.remove();return sider[k]={n,omr,flyt:f};
}
const steg=()=>mal.to?2:1;
function ark(k,s,kl){
  const a=el('div','ark '+(kl||'')),K=bok.kap[k]&&kapittel(k);
  if(!K||s>=K.n)return a;
  a.append(el('p','topptekst',s?`${bok.tittel}, ${bok.kap[k].navn}`:''));
  const u=el('div','utsnitt'),f=K.flyt.cloneNode(true);
  Object.assign(u.style,{left:mal.px+'px',top:'44px',width:mal.w+'px',height:mal.h+'px'});
  f.style.transform=`translateX(${-s*(mal.w+GAP)}px)`;
  // Avsnitt på andre sider skjules, så skjermlesere og tastatur bare møter siden som vises.
  [...f.children].forEach((e,i)=>{const[x,y]=K.omr[i];if(s<x||s>y)e.style.visibility='hidden'});
  if(merket&&merket.k===k)f.querySelector(`[data-a="${merket.a}"]`)?.classList.add('mal');
  u.append(f);a.append(u,el('p','sidetall',s+1));return a;
}
function tegn(){
  rot?.remove();rot=el('div','bok3d'+(mal.to?' to':''));
  Object.assign(rot.style,{left:mal.x+'px',top:mal.y+'px',width:mal.bredde+'px',height:mal.hoyde+'px'});
  const v=el('div','halv v');v.append(ark(naa.k,naa.s));rot.append(v);
  if(mal.to){const h=el('div','halv h');h.append(ark(naa.k,naa.s+1));rot.append(h)}
  scene.append(rot);status();
}
function status(){
  const n=kapittel(naa.k).n,siste=Math.min(naa.s+steg(),n);
  $('side').textContent=`${bok.kap[naa.k].navn}, side ${naa.s+1}${siste>naa.s+1?' og '+siste:''} av ${n}`;
  $('forrige').disabled=!mot(-1);$('neste').disabled=!mot(1);
}
function husk(){
  const K=kapittel(naa.k);let e=K.omr.findIndex(([a,b])=>b>=naa.s);if(e<0)e=0;
  const[a,b]=K.omr[e];anker={k:naa.k,e,f:b>a?Math.max(0,naa.s-a)/(b-a):0};lager.skriv(ID+'.sted',anker);
  history.replaceState(anker,'',location.pathname+location.search);
}
function tilAnker(){
  const k=Math.min(Math.max(0,anker.k|0),bok.kap.length-1),K=kapittel(k),[a,b]=K.omr[anker.e]||[0,0];
  let s=a+Math.round((anker.f||0)*(b-a));naa={k,s:s-s%steg()};
}
function legg(){
  avbryt();mal=maal();sider=[];document.documentElement.style.setProperty('--fs',`${(innerWidth<700?1.1875:1.25)+fs*.125}rem`);
  tilAnker();tegn();
}

/* ---------- Blaing ---------- */
function mot(r){
  const s=naa.s+r*steg();
  if(s<0){if(!naa.k)return null;const n=kapittel(naa.k-1).n-1;return{k:naa.k-1,s:n-n%steg()}}
  if(s>=kapittel(naa.k).n)return naa.k+1<bok.kap.length?{k:naa.k+1,s:0}:null;
  return{k:naa.k,s};
}
function start(r){
  if(flytter)ferdig(true);
  const ny=mot(r);if(!ny)return null;
  const b=el('div','blad '+(r>0?'fram':'bak')),gml=naa,A=(p,d,kl)=>ark(p.k,p.s+d,kl),v=rot.querySelector('.v'),h=rot.querySelector('.h');
  let fo,ba;
  if(mal.to){
    if(r>0){fo=A(gml,1,'h');ba=A(ny,0,'v');h.replaceChildren(A(ny,1))}
    else{fo=A(gml,0,'v');ba=A(ny,1,'h');v.replaceChildren(A(ny,0))}
  }else{fo=r>0?A(gml,0):A(ny,0);ba=el('div','ark');if(r>0)v.replaceChildren(A(ny,0))}
  ba.classList.add('bakside');const s1=el('div','skygge'),s2=el('div','skygge');fo.append(s1);ba.append(s2);
  b.append(fo,ba);rot.append(b);
  flytter={r,ny,b,p:0,sk:[s1,s2],raf:0,til:1};vri(0);return flytter;
}
function vri(p){
  const f=flytter;f.p=p;const g=mal.to?(f.r>0?-180*p:180*p):(f.r>0?-180*p:-180*(1-p));
  f.b.style.transform=`rotateY(${g}deg)`;const o=Math.sin(Math.abs(g)*Math.PI/180)*.16;f.sk.forEach(s=>s.style.opacity=o);
}
function gli(til){
  const f=flytter,fra=f.p,t0=performance.now(),tid=Math.max(160,560*Math.abs(til-fra));f.til=til;
  const kjor=t=>{if(flytter!==f)return;const x=Math.min(1,Math.max(0,(t-t0)/tid)),y=x<.5?2*x*x:1-2*(1-x)**2;vri(fra+(til-fra)*(f.drag?1-(1-x)**2:y));x<1?f.raf=requestAnimationFrame(kjor):ferdig()};
  f.raf=requestAnimationFrame(kjor);
}
function ferdig(){
  const f=flytter;if(!f)return;cancelAnimationFrame(f.raf);flytter=null;
  if(f.til===1){naa=f.ny;merket=null;husk();lydKapittel()}
  tegn();
}
function avbryt(){if(flytter){cancelAnimationFrame(flytter.raf);flytter=null}}
function bla(r){
  if(!bok)return;
  if(rolig.matches){const n=mot(r);if(n){naa=n;merket=null;husk();tegn();lydKapittel()}return}
  if(start(r))gli(1);
}
function gaTil(k,a,lagre=true){
  const i=[...kapittel(k).flyt.children].findIndex(e=>e.dataset.a===String(a));
  avbryt();anker={k,e:a===1?0:Math.max(0,i),f:0};
  history[lagre?'pushState':'replaceState'](anker,'',`#${k+1}.${a}`);
  merket=a>1?{k,a}:null;tilAnker();lager.skriv(ID+'.sted',anker);tegn();lydKapittel(a);
}
function fraHash(){
  const m=/^#(\d+)\.(\d+)$/.exec(location.hash);if(!m)return false;
  const k=m[1]-1,a=+m[2];if(!bok.kap[k]?.avs.includes(a))return false;
  gaTil(k,a,false);return true;
}

/* Dra siden med fingeren. Mus får beholde tekstmarkering. */
let pek=null,slapp=0;
scene.addEventListener('pointerdown',e=>{
  if(!bok||e.pointerType==='mouse'||!e.isPrimary){pek=null;return}
  pek={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,f:null};
});
scene.addEventListener('pointermove',e=>{
  if(!pek||e.pointerId!==pek.id)return;const dx=e.clientX-pek.x,dy=e.clientY-pek.y;
  if(!pek.f){
    if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.3)return;
    if(!getSelection().isCollapsed||rolig.matches)return;
    pek.f=start(dx<0?1:-1);if(!pek.f){pek=null;return}pek.f.drag=true;scene.setPointerCapture(e.pointerId);
  }
  if(flytter===pek.f)vri(Math.min(1,Math.max(0,-pek.f.r*dx/(mal.bredde*.9))));
});
function slipp(e){
  if(!pek||e.pointerId!==pek.id)return;const p=pek,dx=e.clientX-p.x,fart=Math.abs(dx)/Math.max(1,e.timeStamp-p.t);pek=null;
  if(p.f){slapp=e.timeStamp;if(flytter===p.f)gli(e.type==='pointerup'&&(p.f.p>.35||(fart>.35&&-p.f.r*dx>20))?1:0);return}
  if(e.type==='pointerup'&&rolig.matches&&Math.abs(dx)>50&&Math.abs(dx)>1.3*Math.abs(e.clientY-p.y)){slapp=e.timeStamp;bla(dx<0?1:-1)}
}
scene.addEventListener('pointerup',slipp);scene.addEventListener('pointercancel',slipp);
scene.addEventListener('click',e=>{
  if(!bok||e.timeStamp-slapp<80)return;
  const n=e.target.closest('.note'),r=e.target.closest('.ref');
  if(n)return visNote(n);
  if(r){e.preventDefault();const[k,a]=r.hash.slice(1).split('.').map(Number);if(bok.kap[k-1]?.avs.includes(a))gaTil(k-1,a);return}
  if(!getSelection().isCollapsed)return;
  const x=e.clientX/innerWidth;if(x<.2)bla(-1);else if(x>.8)bla(1);
});
function visNote(n){$('notetittel').textContent='Note '+n.dataset.n;$('notetekst').innerHTML=bok.kap[naa.k].noter[n.dataset.n];$('notedialog').showModal()}
$('notetekst').addEventListener('click',e=>{const r=e.target.closest('.ref');if(!r)return;e.preventDefault();$('notedialog').close();const[k,a]=r.hash.slice(1).split('.').map(Number);if(bok.kap[k-1]?.avs.includes(a))gaTil(k-1,a)});
$('forrige').onclick=()=>bla(-1);$('neste').onclick=()=>bla(1);
addEventListener('keydown',e=>{
  if(!bok||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target;
  if(t.classList?.contains('note')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return visNote(t)}
  if(t.closest?.('input,select'))return;
  if(e.key==='ArrowRight'||e.key==='PageDown'||(e.key===' '&&!t.closest('button,a')))bla(e.shiftKey?-1:1);
  else if(e.key==='ArrowLeft'||e.key==='PageUp')bla(-1);else return;
  e.preventDefault();
});

/* ---------- Innhold og skrift ---------- */
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-lukk]'))d.close()}));
function lagInnhold(){
  $('kapitler').replaceChildren(...bok.kap.map((kap,k)=>{
    const d=el('details'),s=el('summary','',kap.navn),g=el('div','nr');d.name='kap';
    for(const a of kap.avs){const b=el('button','',a);b.type='button';b.setAttribute('aria-label',`${kap.navn}, avsnitt ${a}`);b.onclick=()=>{$('innholddialog').close();gaTil(k,a)};g.append(b)}
    d.append(s,g);return d;
  }));
  $('om').textContent=bok.om;
}
$('innhold').onclick=()=>{if(!bok)return;[...$('kapitler').children].forEach((d,k)=>{d.open=k===naa.k;d.firstChild.classList.toggle('her',k===naa.k)});$('innholddialog').showModal();$('kapitler').children[naa.k].scrollIntoView({block:'nearest'})};
$('skrift').onclick=()=>$('skriftdialog').showModal();
function skrift(d){fs=Math.min(6,Math.max(-2,fs+d));lager.skriv('skrift',fs);$('mindre').disabled=fs<=-2;$('storre').disabled=fs>=6;if(bok)legg()}
$('mindre').onclick=()=>skrift(-1);$('storre').onclick=()=>skrift(1);

/* ---------- Lydbok fra LibriVox. Opptaket følger kapittelet til du trykker spill, og går deretter videre av seg selv. ---------- */
const au=$('audio');let spor=[],ls=0,onsket=0;
const klokke=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
function lagLyd(){
  spor=bok.kap.flatMap((kap,k)=>kap.lyd.map(l=>({k,navn:l[0],url:l[1],fra:l[2],til:l[3]})));if(!spor.length)return;
  $('lytt').hidden=false;
  $('del').replaceChildren(...bok.kap.flatMap((kap,k)=>{if(!kap.lyd.length)return[];const g=el('optgroup');g.label=kap.navn;spor.forEach((s,i)=>{if(s.k===k){const o=el('option','',kap.lyd.length===1?kap.navn:`${kap.navn}, ${s.navn.toLowerCase()}`);o.value=i;g.append(o)}});return[g]}));
  const a=el('a','','LibriVox');a.href=bok.lydside;const i=$('lydinfo');i.replaceChildren('Lydbok fra ',a,bok.lydom.replace(/^LibriVox/,''));
  const l=lager.les(ID+'.lyd');if(l&&spor[l.i]?.k===naa.k)velgSpor(l.i,l.t);else lydKapittel();
}
function velgSpor(i,t=0){
  ls=i;onsket=t;$('del').value=i;au.removeAttribute('src');au.load();au.src=spor[i].url;
  $('sok').max=1;$('sok').value=0;$('naa').textContent=klokke(t);$('lengde').textContent='';
  if('mediaSession'in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:bok.kap[spor[i].k].navn,artist:bok.forfatter,album:bok.tittel});
}
function lydKapittel(a){
  if(!spor.length||!au.paused||au.dataset.vil)return;
  const K=kapittel(naa.k),vis=a||+([...K.flyt.children].filter((e,i)=>e.dataset.a&&K.omr[i][0]<=naa.s).pop()?.dataset.a||1);
  const kand=spor.map((s,i)=>[s,i]).filter(([s])=>s.k===naa.k);if(!kand.length)return;
  const iKap=spor[ls].k===naa.k,treff=kand.find(([s])=>s.fra&&vis>=s.fra&&vis<=s.til);
  const i=treff?treff[1]:iKap?ls:kand[0][1];
  if(i!==ls||!au.src)velgSpor(i);
}
function spill(){
  if(!au.paused||au.dataset.vil){delete au.dataset.vil;au.pause();knapp();return}
  au.dataset.vil='1';knapp();au.playbackRate=+$('fart').value;au.play().catch(e=>{delete au.dataset.vil;knapp();if(e.name!=='AbortError')lydfeil()});
}
function knapp(){$('spill').textContent=au.paused?(au.dataset.vil?'Henter…':'Spill'):'Pause'}
function lydfeil(){$('side').textContent='Fikk ikke hentet lyden. Sjekk nettet og prøv igjen.'}
$('lytt').onclick=()=>{const a=$('lyd').hidden;$('lyd').hidden=!a;$('lytt').setAttribute('aria-expanded',a)};
$('spill').onclick=spill;
$('bak15').onclick=()=>hopp(-15);$('fram30').onclick=()=>hopp(30);
function hopp(d){if(au.readyState)au.currentTime=Math.min(au.duration||1e9,Math.max(0,au.currentTime+d))}
$('fart').onchange=()=>{au.playbackRate=+$('fart').value};
$('del').onchange=()=>{const gikk=!au.paused||au.dataset.vil;delete au.dataset.vil;au.pause();velgSpor(+$('del').value);if(gikk)spill()};
$('sok').oninput=()=>{const t=+$('sok').value;$('naa').textContent=klokke(t);if(au.readyState)au.currentTime=t};
au.onloadedmetadata=()=>{$('sok').max=Math.floor(au.duration);$('lengde').textContent=klokke(au.duration);if(onsket){au.currentTime=Math.min(onsket,au.duration-1);onsket=0}au.playbackRate=+$('fart').value};
let lagretTid=0;
au.ontimeupdate=()=>{if(onsket||!au.readyState)return;$('sok').value=au.currentTime;$('naa').textContent=klokke(au.currentTime);if(Math.abs(au.currentTime-lagretTid)>4){lagretTid=au.currentTime;lager.skriv(ID+'.lyd',{i:ls,t:Math.floor(lagretTid)})}};
au.onplaying=()=>{delete au.dataset.vil;knapp()};au.onpause=knapp;
au.onerror=()=>{if(au.dataset.vil){delete au.dataset.vil;knapp();lydfeil()}};
au.onended=()=>{if(ls+1<spor.length){velgSpor(ls+1);spill()}else knapp()};
if('mediaSession'in navigator)for(const[n,f]of[['play',spill],['pause',spill],['seekbackward',()=>hopp(-15)],['seekforward',()=>hopp(30)]])try{navigator.mediaSession.setActionHandler(n,f)}catch(e){}

/* ---------- Start ---------- */
(async()=>{
  try{
    const[r]=await Promise.all([fetch(`tekster/${ID}.json?v=1`),...['400 20px Alegreya','600 20px Cinzel','400 16px "Alegreya Sans"','700 16px "Alegreya Sans"'].map(f=>document.fonts.load(f).catch(()=>{}))]);
    if(!r.ok)throw Error(r.status);const d=await r.json();
    $('laster').remove();bok=d;
  }catch(e){$('laster').textContent='Fikk ikke hentet boka. Last siden på nytt for å prøve igjen.';return}
  document.title=`${bok.tittel}, ${bok.forfatter} | Romersk historie`;$('tittel').textContent=bok.tittel;
  anker=lager.les(ID+'.sted')||anker;legg();lagInnhold();fraHash()||history.replaceState(anker,'');lagLyd();
  let w=scene.clientWidth,h=scene.clientHeight,t;
  new ResizeObserver(()=>{if(scene.clientWidth===w&&scene.clientHeight===h)return;w=scene.clientWidth;h=scene.clientHeight;clearTimeout(t);t=setTimeout(legg,120)}).observe(scene);
  addEventListener('popstate',e=>{if(!e.state)return void fraHash();avbryt();anker=e.state;merket=null;tilAnker();lager.skriv(ID+'.sted',anker);tegn();lydKapittel()});
})();
