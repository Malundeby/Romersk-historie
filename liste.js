// Adressene er offentlige. Tilgangen styres av innlogging og regler i databasen.
const VERT='ep-quiet-wave-bhve8iog', SONE='c-10.eu-central-1.aws.neon.tech/neondb';
// På VMscheduler går innloggingen via samme domene, slik at Safari godtar informasjonskapselen.
const VM=location.hostname==='vmscheduler.vercel.app';
const AUTH=VM?'/romerskhistorie/auth':`https://${VERT}.neonauth.${SONE}/auth`, DATA=`https://${VERT}.apirest.${SONE}/rest/v1/bok`;
const NAVN={lest:'Lest',leser:'Leser nå',vil_lese:'Vil lese'};
const $=id=>document.getElementById(id);
let boker=[], filter='alle', sorter='tittel', token='', utloper=0, redigerer=null;
try{if(localStorage.getItem('boksortering')==='forfatter')sorter='forfatter'}catch(e){}

async function auth(sti,data){
  return fetch(`${AUTH}/${sti}${VM?'/':''}`,{method:data?'POST':'GET',credentials:'include',
    headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
}
class Utlogget extends Error{}
async function hentToken(){
  if(token&&Date.now()<utloper) return token;
  const r=await auth('token');
  if(r.status===401) throw new Utlogget();
  if(!r.ok) throw new Error('token '+r.status);
  token=(await r.json()).token; utloper=Date.now()+10*60e3;   // varer i 15 minutter
  return token;
}
async function api(sok='',method='GET',data){
  const r=await fetch(DATA+sok,{method,headers:{Authorization:`Bearer ${await hentToken()}`,
    'Content-Type':'application/json',Prefer:'return=representation'},body:data?JSON.stringify(data):undefined});
  if(r.status===401){token='';throw new Utlogget()}
  if(!r.ok) throw new Error('data '+r.status);
  return r.json();
}
const meld=t=>{$('melding').textContent=t};
function vis(inne){
  $('innlogging').hidden=inne;$('innhold').hidden=$('leggtil').hidden=!inne;
  if(!inne){$('status').textContent='';$('skjema').close()}
}
function feil(e,tekst){
  if(e instanceof Utlogget){vis(false);meld('Du er logget ut. Logg inn igjen.')}
  else{console.error(e);meld(tekst)}
}
const el=(navn,egenskaper={},...barn)=>{const e=Object.assign(document.createElement(navn),egenskaper);e.append(...barn);return e};

const nb=(a,b)=>a.localeCompare(b,'nb',{sensitivity:'base',numeric:true});
const tell=n=>`${n} ${n===1?'bok':'bøker'}`;
function tegn(){
  const antall=s=>boker.filter(b=>b.status===s).length;
  $('status').textContent=boker.length?`${tell(boker.length)}, ${antall('lest')} lest`:'';
  document.querySelectorAll('.filter button').forEach(k=>{
    const s=k.dataset.f; k.setAttribute('aria-pressed',s===filter);
    k.textContent=`${s==='alle'?'Alle':NAVN[s]} (${s==='alle'?boker.length:antall(s)})`;
  });
  document.querySelectorAll('.sorter button').forEach(k=>k.setAttribute('aria-pressed',k.dataset.s===sorter));
  $('forfattere').replaceChildren(...[...new Set(boker.map(b=>b.forfatter).filter(Boolean))].sort(nb).map(v=>el('option',{value:v})));
  const synlige=boker.filter(b=>filter==='alle'||b.status===filter).sort((a,b)=>nb(a.tittel,b.tittel));
  if(!synlige.length) return $('boker').replaceChildren(el('p',{className:'tom'},boker.length?'Ingen bøker her.':'Lista er tom. Trykk Legg til bok for å begynne.'));
  if(sorter==='tittel') return $('boker').replaceChildren(el('ul',{},...synlige.map(b=>rad(b,true))));
  // Store og små bokstaver regnes som samme forfatter. Bøker uten forfatter havner sist.
  const grupper=new Map();
  for(const b of synlige){const n=(b.forfatter||'').toLocaleLowerCase('nb');grupper.has(n)?grupper.get(n).push(b):grupper.set(n,[b])}
  $('boker').replaceChildren(...[...grupper.keys()].sort((a,b)=>!a-!b||nb(a,b)).map(n=>{
    const l=grupper.get(n);
    return el('section',{className:'forfatter'},el('h2',{},l[0].forfatter||'Uten forfatter',el('span',{},tell(l.length))),el('ul',{},...l.map(b=>rad(b,false))));
  }));
}
function rad(b,medForfatter){
  const valg=el('select',{},...Object.entries(NAVN).map(([v,t])=>el('option',{value:v,textContent:t,selected:v===b.status})));
  valg.setAttribute('aria-label',`Status for ${b.tittel}`);
  valg.onchange=async()=>{
    try{const [ny]=await api(`?id=eq.${b.id}`,'PATCH',{status:valg.value});if(!ny)throw new Error('ingen rad');b.status=ny.status;meld('')}
    catch(e){feil(e,'Endringen ble ikke lagret. Prøv igjen.')}
    tegn();
  };
  const endre=el('button',{type:'button',className:'lenke',textContent:'Endre',onclick:()=>apne(b)});
  endre.setAttribute('aria-label',`Endre ${b.tittel}`);
  return el('li',{className:`bok ${b.status}`},el('span',{className:'tittel'},b.tittel),...(medForfatter?[el('span',{className:'av'},b.forfatter||'')]:[]),valg,endre);
}
// Samme skjema brukes til å legge til (b=null) og endre
function apne(b){
  redigerer=b; const s=$('bokskjema'); s.reset(); $('skjemafeil').textContent='';
  if(b){s.tittel.value=b.tittel;s.forfatter.value=b.forfatter||'';s.elements.status.value=b.status}
  $('skjematittel').textContent=b?'Endre bok':'Legg til bok'; $('lagre').textContent=b?'Lagre':'Legg til';
  $('fjern').hidden=!b; $('fjern').textContent='Fjern boka'; delete $('fjern').dataset.sikker;
  $('skjema').showModal(); s.tittel.focus();
}
function skjemafeil(e,tekst){
  if(e instanceof Utlogget) return feil(e);
  console.error(e); $('skjemafeil').textContent=tekst;
}
async function last(){boker=await api('?select=id,forfatter,tittel,status');meld('');vis(true);tegn()}

$('innlogging').onsubmit=async e=>{
  e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));
  meld('Logger inn …');
  try{
    const r=await auth('sign-in/email',d);
    if(!r.ok) return meld(r.status===401?'Feil e-post eller passord.':'Innloggingen virket ikke. Prøv igjen.');
  }catch(x){console.error(x);return meld('Får ikke kontakt med serveren. Sjekk nettet og prøv igjen.')}
  try{await last();e.target.reset()}
  catch(x){
    if(x instanceof Utlogget) meld('Nettleseren blokkerer informasjonskapselen som holder deg innlogget. Tillat tredjepartskapsler for denne siden.');
    else feil(x,'Klarte ikke å hente lista. Prøv igjen.');
  }
};
$('leggtil').onclick=()=>apne(null);
$('avbryt').onclick=()=>$('skjema').close();
$('bokskjema').onsubmit=async e=>{
  e.preventDefault();
  const d=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));
  if(!d.tittel){$('skjemafeil').textContent='Skriv en tittel.';return}
  d.forfatter||=null; $('lagre').disabled=true;
  try{
    const [b]=await api(redigerer?`?id=eq.${redigerer.id}`:'',redigerer?'PATCH':'POST',d);
    if(!b) throw new Error('ingen rad');
    if(redigerer) Object.assign(redigerer,b); else{boker.push(b);filter='alle'}
    meld(`${b.tittel} er ${redigerer?'lagret':'lagt til'}.`); $('skjema').close(); tegn();
  }catch(x){skjemafeil(x,'Boka ble ikke lagret. Prøv igjen.')}
  finally{$('lagre').disabled=false}
};
$('fjern').onclick=async()=>{
  const k=$('fjern'), b=redigerer;
  if(!k.dataset.sikker){k.dataset.sikker=1;k.textContent='Fjern for godt?';return}
  try{await api(`?id=eq.${b.id}`,'DELETE');boker=boker.filter(x=>x!==b);meld(`${b.tittel} er fjernet.`);$('skjema').close();tegn()}
  catch(x){skjemafeil(x,'Boka ble ikke fjernet. Prøv igjen.')}
};
document.querySelectorAll('.sorter button').forEach(k=>k.onclick=()=>{sorter=k.dataset.s;try{localStorage.setItem('boksortering',sorter)}catch(e){}tegn()});
document.querySelectorAll('.filter button').forEach(k=>k.onclick=()=>{filter=k.dataset.f;tegn()});
$('ut').onclick=async()=>{
  try{const r=await auth('sign-out',{});if(!r.ok)throw new Error('ut '+r.status);token='';boker=[];vis(false);meld('Du er logget ut.')}
  catch(e){feil(e,'Utloggingen virket ikke. Prøv igjen.')}
};
meld('Henter lista …');
last().catch(e=>{vis(false);if(e instanceof Utlogget)meld('');else{console.error(e);meld('Får ikke kontakt med databasen. Last siden på nytt om litt.')}});
