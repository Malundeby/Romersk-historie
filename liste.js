// Adressene er offentlige. Tilgangen styres av innlogging og regler i databasen.
const VERT='ep-quiet-wave-bhve8iog', SONE='c-10.eu-central-1.aws.neon.tech/neondb';
// På VMscheduler går innloggingen via samme domene, slik at Safari godtar informasjonskapselen.
const VM=location.hostname==='vmscheduler.vercel.app';
const AUTH=VM?'/romerskhistorie/auth':`https://${VERT}.neonauth.${SONE}/auth`, DATA=`https://${VERT}.apirest.${SONE}/rest/v1/bok`;
const NAVN={lest:'Lest',leser:'Leser nå',vil_lese:'Vil lese'};
const $=id=>document.getElementById(id);
let boker=[], filter='alle', token='', utloper=0;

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
function vis(inne){$('innlogging').hidden=inne;$('innhold').hidden=!inne;if(!inne)$('status').textContent='Leselista di'}
function feil(e,tekst){
  if(e instanceof Utlogget){vis(false);meld('Du er logget ut. Logg inn igjen.')}
  else{console.error(e);meld(tekst)}
}
const el=(navn,egenskaper={},...barn)=>{const e=Object.assign(document.createElement(navn),egenskaper);e.append(...barn);return e};

function tegn(){
  const antall=s=>boker.filter(b=>b.status===s).length;
  const n=antall('lest'), f=new Set(boker.filter(b=>b.status==='lest').map(b=>b.forfatter)).size;
  $('status').textContent=n?`${n} ${n===1?'bok':'bøker'} lest av ${f} ${f===1?'forfatter':'forfattere'}`:'Ingen bøker lest ennå';
  document.querySelectorAll('.filter button').forEach(k=>{
    const s=k.dataset.f; k.setAttribute('aria-pressed',s===filter);
    k.textContent=`${s==='alle'?'Alle':NAVN[s]} (${s==='alle'?boker.length:antall(s)})`;
  });
  const grupper=new Map();
  for(const b of [...boker].sort((a,b)=>a.forfatter.localeCompare(b.forfatter,'nb')||a.tittel.localeCompare(b.tittel,'nb')))
    (grupper.get(b.forfatter)||grupper.set(b.forfatter,[]).get(b.forfatter)).push(b);
  $('forfattere').replaceChildren(...[...grupper.keys()].map(v=>el('option',{value:v})));
  const ut=[];
  for(const [forfatter,liste] of grupper){
    const synlige=liste.filter(b=>filter==='alle'||b.status===filter);
    if(!synlige.length) continue;
    ut.push(el('section',{className:'forfatter'},
      el('h2',{},forfatter),
      el('ul',{},...synlige.map(rad))));
  }
  if(!ut.length) ut.push(el('p',{className:'tom'},boker.length?'Ingen bøker her.':'Lista er tom. Legg til den første boka over.'));
  $('boker').replaceChildren(...ut);
}
function rad(b){
  const valg=el('select',{},...Object.entries(NAVN).map(([v,t])=>el('option',{value:v,textContent:t,selected:v===b.status})));
  valg.setAttribute('aria-label',`Status for ${b.tittel}`);
  valg.onchange=async()=>{
    try{const [ny]=await api(`?id=eq.${b.id}`,'PATCH',{status:valg.value});if(!ny)throw new Error('ingen rad');b.status=ny.status;meld('')}
    catch(e){feil(e,'Endringen ble ikke lagret. Prøv igjen.')}
    tegn();
  };
  const fjern=el('button',{type:'button',className:'lenke',textContent:'Fjern'});
  fjern.setAttribute('aria-label',`Fjern ${b.tittel}`);
  fjern.onclick=async()=>{
    if(!fjern.dataset.sikker){fjern.dataset.sikker=1;fjern.textContent='Fjern for godt?';fjern.removeAttribute('aria-label');return}
    try{await api(`?id=eq.${b.id}`,'DELETE');boker=boker.filter(x=>x!==b);meld(`${b.tittel} er fjernet.`)}
    catch(e){feil(e,'Boka ble ikke fjernet. Prøv igjen.')}
    tegn();
  };
  fjern.onblur=()=>{delete fjern.dataset.sikker;fjern.textContent='Fjern';fjern.setAttribute('aria-label',`Fjern ${b.tittel}`)};
  return el('li',{className:b.status},el('span',{className:'tittel'},b.tittel),valg,fjern);
}
async function last(){boker=await api('?select=id,forfatter,tittel,status');meld('');vis(true);tegn()}

$('innlogging').onsubmit=async e=>{
  e.preventDefault();
  const ny=e.submitter?.value==='ny', d=Object.fromEntries(new FormData(e.target));
  meld(ny?'Lager konto …':'Logger inn …');
  try{
    const r=await auth(ny?'sign-up/email':'sign-in/email',ny?{...d,name:d.email.split('@')[0]}:d);
    if(!r.ok){
      const {code=''}=await r.json().catch(()=>({}));
      return meld(ny?(/EXIST/.test(code)?'Det finnes allerede en konto med denne adressen. Logg inn.':/SIGN_?UP|DISABLED/.test(code)?'Nye kontoer er slått av.':'Kontoen ble ikke laget. Passordet må ha minst åtte tegn.')
        :r.status===401?'Feil e-post eller passord.':'Innloggingen virket ikke. Prøv igjen.');
    }
  }catch(x){console.error(x);return meld('Får ikke kontakt med serveren. Sjekk nettet og prøv igjen.')}
  try{await last();e.target.reset()}
  catch(x){
    if(x instanceof Utlogget) meld('Nettleseren blokkerer informasjonskapselen som holder deg innlogget. Tillat tredjepartskapsler for denne siden.');
    else feil(x,'Klarte ikke å hente lista. Prøv igjen.');
  }
};
$('ny').onsubmit=async e=>{
  e.preventDefault();
  const d=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));
  if(!d.forfatter||!d.tittel) return meld('Skriv både forfatter og tittel.');
  try{const [b]=await api('','POST',d);boker.push(b);filter='alle';e.target.reset();e.target.forfatter.focus();meld(`${b.tittel} er lagt til.`);tegn()}
  catch(x){feil(x,'Boka ble ikke lagret. Prøv igjen.')}
};
document.querySelectorAll('.filter button').forEach(k=>k.onclick=()=>{filter=k.dataset.f;tegn()});
$('ut').onclick=async()=>{
  try{const r=await auth('sign-out',{});if(!r.ok)throw new Error('ut '+r.status);token='';boker=[];vis(false);meld('Du er logget ut.')}
  catch(e){feil(e,'Utloggingen virket ikke. Prøv igjen.')}
};
meld('Henter lista …');
last().catch(e=>{vis(false);if(e instanceof Utlogget)meld('');else{console.error(e);meld('Får ikke kontakt med databasen. Last siden på nytt om litt.')}});
