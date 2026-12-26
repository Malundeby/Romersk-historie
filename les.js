const rot=document.documentElement,knapper=document.querySelectorAll('.valg button');
function vis(v){rot.dataset.vis=v;knapper.forEach(k=>k.setAttribute('aria-pressed',k.dataset.v===v));try{localStorage.setItem('vis',v)}catch(e){}}
knapper.forEach(k=>k.addEventListener('click',()=>vis(k.dataset.v)));
try{const v=localStorage.getItem('vis');if(['begge','latin','norsk'].includes(v))vis(v)}catch(e){}

// Sorterer både oversikten og selve brevene. Nye brev trenger bare data-forfatter og data-tid (år.månedDag, f.Kr. med minus).
const LEVDE={'Cicero':'106 til 43 f.Kr.','Plinius den yngre':'omkring 61 til 113 e.Kr.','Trajan':'53 til 117 e.Kr.'};
const liste=document.getElementById('brevliste'),brevene=document.getElementById('brevene'),rader=[...liste.children],sorter=document.querySelectorAll('.sorter button');
const tall=t=>{const [aar,dag='0']=t.split('.');return Number(aar)*1e4+Number(dag.padEnd(4,'0'))};
const eldst=(a,b)=>tall(a.dataset.tid)-tall(b.dataset.tid);
function sorterBrev(s){
  const per=s==='forfatter',ut=[];let sist;
  for(const r of rader.sort((a,b)=>(per?a.dataset.forfatter.localeCompare(b.dataset.forfatter,'nb'):0)||eldst(a,b))){
    const f=r.dataset.forfatter;
    if(per&&f!==sist){
      const g=document.createElement('li'),n=document.createElement('b'),l=document.createElement('span');
      g.className='gruppe';n.textContent=f;l.textContent=LEVDE[f]||'';l.className='nar';g.append(n,l);ut.push(g);sist=f;
    }
    ut.push(r);
  }
  liste.replaceChildren(...ut);liste.classList.toggle('per',per);
  brevene.append(...rader.map(r=>document.getElementById(r.firstElementChild.hash.slice(1))));
  sorter.forEach(k=>k.setAttribute('aria-pressed',k.dataset.s===s));
  try{localStorage.setItem('sorter',s)}catch(e){}
}
sorter.forEach(k=>k.addEventListener('click',()=>sorterBrev(k.dataset.s)));
let valgt='tid';try{if(localStorage.getItem('sorter')==='forfatter')valgt='forfatter'}catch(e){}
sorterBrev(valgt);
