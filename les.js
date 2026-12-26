const rot=document.documentElement,knapper=document.querySelectorAll('.valg button');
function vis(v){rot.dataset.vis=v;knapper.forEach(k=>k.setAttribute('aria-pressed',k.dataset.v===v));try{localStorage.setItem('vis',v)}catch(e){}}
knapper.forEach(k=>k.addEventListener('click',()=>vis(k.dataset.v)));
try{const v=localStorage.getItem('vis');if(['begge','latin','norsk'].includes(v))vis(v)}catch(e){}

// Sorterer både oversikten og selve brevene. Nye tekster trenger bare data-slag (brev eller tale), data-forfatter og data-tid (år.månedDag, f.Kr. med minus).
const LEVDE={'Cicero':'106 til 43 f.Kr.','Cæsar':'100 til 44 f.Kr.','Servius Sulpicius Rufus':'omkring 105 til 43 f.Kr.','Seneca':'omkring 4 f.Kr. til 65 e.Kr.','Plinius den yngre':'omkring 61 til 113 e.Kr.','Trajan':'53 til 117 e.Kr.'};
const liste=document.getElementById('brevliste'),brevene=document.getElementById('brevene'),rader=[...liste.children],sorter=document.querySelectorAll('.sorter button'),slagvalg=document.querySelectorAll('.slag button');
let slag='alle',orden='tid';
const tall=t=>{const [aar,dag='0']=t.split('.');return Number(aar)*1e4+Number(dag.padEnd(4,'0'))};
const eldst=(a,b)=>tall(a.dataset.tid)-tall(b.dataset.tid);
function sorterBrev(s){
  orden=s;const per=s==='forfatter',ut=[];let sist;
  const med=r=>slag==='alle'||r.dataset.slag===slag;
  for(const r of rader.sort((a,b)=>(per?a.dataset.forfatter.localeCompare(b.dataset.forfatter,'nb'):0)||eldst(a,b))){
    r.hidden=document.getElementById(r.firstElementChild.hash.slice(1)).hidden=!med(r);
    if(r.hidden){ut.push(r);continue}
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
slagvalg.forEach(k=>k.addEventListener('click',()=>{slag=k.dataset.t;slagvalg.forEach(x=>x.setAttribute('aria-pressed',x===k));sorterBrev(orden)}));
let valgt='tid';try{if(localStorage.getItem('sorter')==='forfatter')valgt='forfatter'}catch(e){}
sorterBrev(valgt);
