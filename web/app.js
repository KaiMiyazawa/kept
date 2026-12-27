import{L,langs}from'./i18n.js';import{traits,load,read as readWith,split}from'./traits.js';
const $=i=>document.getElementById(i),show=(i,v=true)=>{$(i).hidden=!v};
const store={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const go=i=>$(i).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
let lang=new URLSearchParams(location.search).get('lang')||store.get('lang')||(/^(zh|ms)/.exec(navigator.language)||['en'])[0];if(!L[lang])lang='en';
let t=L[lang];

const EXAMPLE={example:true,name:'Tompok',read:[{k:'shy',p:.98,s:'She hid under the sofa whenever visitors came, and stayed there until the last shoe had left the door.'}],a:'2012',b:'2026',kind:2,months:[],
 text:'She hid under the sofa whenever visitors came, and stayed there until the last shoe had left the door.\n\nIt took her a year to sleep on my feet. After that she never slept anywhere else.',
 photos:[['hero',''],['kitten','The week she came home, 2012.'],['window','Rain was her favourite programme.'],['sofa','Coming out, once the shoes had gone.'],['bed','My side of the bed.']].map(([f,c])=>({src:`/img/tompok-${f}.jpg`,c}))};
let P=EXAMPLE,key=null,cur=null,ahead=false,read=null;const seen=new Set();
const petsReady=fetch('/pets.json').then(r=>r.json());let pets=[];petsReady.then(d=>{pets=d;if(P.months.length)ledger()});
const petOf=i=>pets.find(p=>p.id===i);

/* The page takes its ground colour from the photo: the most common hue, darkened until light text passes 7:1. */
const lum=c=>{const f=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]};
function tint(img){
 let r=[70,82,75];
 if(img)try{const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d');x.drawImage(img,0,0,24,24);const d=x.getImageData(0,0,24,24).data,bins=Array.from({length:12},()=>[0,0,0,0]);
  for(let i=0;i<d.length;i+=4){const p=[d[i],d[i+1],d[i+2]],M=Math.max(...p),m=Math.min(...p),s=M-m;if(s<6||M<40||m>225)continue;
   const h=M===p[0]?((p[1]-p[2])/s+6)%6:M===p[1]?(p[2]-p[0])/s+2:(p[0]-p[1])/s+4,b=bins[Math.floor(h*2)%12];p.forEach((v,j)=>b[j]+=v);b[3]++}
  const top=bins.sort((a,b)=>b[3]-a[3])[0];if(top[3]){r=top.slice(0,3).map(v=>v/top[3]);const mid=(r[0]+r[1]+r[2])/3;r=r.map(v=>Math.max(0,Math.min(255,mid+(v-mid)*1.7)))}}catch{}
 while(1.05/(lum(r)+.05)<7.6)r=r.map(v=>v*.95);
 const css=a=>`rgb(${a.map(Math.round)})`,s=document.body.style;s.setProperty('--g',css(r));s.setProperty('--g2',css(r.map(v=>v*1.2)))}

const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const pic=(src,alt)=>{const i=new Image;i.src=src;i.alt=alt;return i};

function words(){document.documentElement.lang=lang;document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t[e.dataset.t]);document.querySelectorAll('[data-p]').forEach(e=>e.placeholder=t[e.dataset.p]);$('fpl').textContent=$('fimg').hidden?t.fphoto:t.fchange}
function draw(){
 const[first,...rest]=P.photos;document.title=`${P.name} · Kept`;$('view').querySelector('.page').classList.toggle('nophoto',!first);
 if(first){$('photo').onload=()=>tint($('photo'));$('photo').src=first.src;$('photo').alt=t.photoOf(P.name)}else tint();
 $('name').textContent=P.name;$('name').classList.toggle('long',P.name.length>9);$('dates').textContent=[P.a,P.b].filter(Boolean).join(` ${t.to} `);show('dates',!!(P.a||P.b));
 $('mem').textContent=P.text;show('mem',!!P.text);$('keep').textContent=t.care(P.name);show('example',!!P.example);show('ai',!!P.example);
 show('album',!!rest.length);$('al').replaceChildren(...rest.map(p=>{const f=el('figure'),i=pic(p.src,p.c||t.photoOf(P.name));i.loading='lazy';f.append(i);if(p.c)f.append(el('figcaption',p.c));return f}));
 $('count').textContent=P.months.length?t.count(P.months.length,P.name):t.none();
 show('own',!!key);show('report',!!P.id&&!key);$('report').textContent=t.report;$('report').disabled=false;show('edtools',!!P.edition);show('buy',!P.edition);$('remind').checked=!!P.remind;$('oerr').textContent='';ledger()}

/* Choose by character. The first match is remembered for the page so friends care for the same animal. */
async function choose(next){
 if(read?.of!==P)read={of:P,list:P.read||await traits(P.text||'')};
 const mine=new Map(read.list.map(x=>[x.k,x])),pool=pets.filter(p=>p.k===P.kind);
 if(!next&&P.pet&&petOf(P.pet))return hit(petOf(P.pet),mine);
 let c=pool.filter(p=>!seen.has(p.id));if(!c.length){seen.clear();c=pool}
 // likeness first; among near ties, those who waited past 100 days come first
 const score=p=>Object.keys(p.q).reduce((n,k)=>n+(mine.get(k)?.p||0),0)/Math.sqrt(Object.keys(p.q).length)+(p.w===4?.12:0);
 const p=c.reduce((a,b)=>score(b)>score(a)?b:a);seen.add(p.id);return hit(p,mine)}
const hit=(p,mine)=>({p,m:Object.keys(p.q).filter(k=>mine.has(k)).map(k=>mine.get(k)).sort((a,b)=>b.p-a.p)[0]});
function drawMeet({p,m}){cur=p;$('pimg').src=`/pets/${p.id}.jpg`;$('pimg').alt=t.photoOf(p.n);$('ph').textContent=t.meet(p.n);
 const s=m&&m.s.replace(/[.。!！]$/,'');$('why').textContent=m?`${key||P.example?t.wrote(s):t.wrote3(s,P.name)}${lang==='zh'?'':' '}${t.too[m.k](p.n)}`:t.nolike(p.n);
 $('quote').textContent=`“${m?p.q[m.k]:Object.values(p.q)[0]}”`;$('from').textContent=t.from(p.n)}
let lastMeet=null;
async function meet(next){const b=$(next?'other':'keep'),h=b.textContent;b.disabled=true;b.textContent=t.reading;
 try{await petsReady;lastMeet=await choose(next);drawMeet(lastMeet);show('meet');$('meet').firstElementChild.classList.remove('come');void $('meet').offsetWidth;$('meet').firstElementChild.classList.add('come');if(!next)go('meet')}finally{b.disabled=false;b.textContent=h}}

/* Months given. Today's list is what the page holds; the year ahead is a simulation. */
const PACE=[1,1,2,3,5]; // months until home, from the adoption-speed class of the past listing
function yearAhead(){const givers=P.months.map(m=>m.giver),friends=['Aina','Mei Ling','Uncle Raj','Sofia','Wei Jian','Farah','Kavitha','Jason'];const all=[...P.months];
 for(let i=0;all.length<Math.max(12,P.months.length+4);i++)all.push({giver:friends[i%friends.length],note:''});
 const first=petOf(P.months[0]?.pet)||cur,q=[first,...pets.filter(p=>p!==first&&p.k===P.kind).sort((a,b)=>a.id.localeCompare(b.id))];
 const faces=[];let k=0,left=0;for(const m of all){if(!left){faces.push({p:q[k++%q.length],n:0,home:false});left=PACE[faces.at(-1).p.w]}const f=faces.at(-1);f.n++;m.pet=f.p.id;if(!--left)f.home=true}
 return{all,faces}}
function ledger(){
 const n=P.months.length;show('ledger',n>0);if(!n||!pets.length)return;let all=P.months,faces;
 if(ahead)({all,faces}=yearAhead());else{const by=new Map;for(const m of all){const f=by.get(m.pet)||{p:petOf(m.pet),n:0};f.n++;by.set(m.pet,f)}faces=[...by.values()].filter(f=>f.p)}
 $('lh').textContent=ahead?t.yh(P.name):t.led(P.name);$('ls').textContent=ahead?t.ys(all.length,faces.filter(f=>f.home).length):t.thanks(P.name);
 $('faces').replaceChildren(...faces.map((f,i)=>{const d=el('div',null,`face come${f.home?' home':''}`);d.style.animationDelay=ahead?`${i*.35}s`:'0s';d.append(pic(`/pets/${f.p.id}.jpg`,t.photoOf(f.p.n)),el('b',f.p.n),el('span',`${f.home?t.home:t.now}${lang==='zh'?'，':', '}${t.mon(f.n)}`,'sm'));return d}));
 $('log').replaceChildren(...all.map(m=>{const l=el('li');l.append(el('span',t.by(m.giver)),el('span',m.note||petOf(m.pet)?.n||''));return l}));
 $('ahead').textContent=ahead?t.back:t.ahead;show('sim',ahead)}

async function api(path,method='GET',body){const r=await fetch(`/api/pages${path}`,{method,headers:{...(body&&{'content-type':'application/json'}),...(key&&{'x-key':key})},body:body&&JSON.stringify(body)});if(!r.ok)throw Object.assign(new Error('api'),{status:r.status});return r.json()}
/* Photos are resized on the device; this also drops location data. */
async function shrink(file){const b=await createImageBitmap(file,{imageOrientation:'from-image'});for(const[max,q]of[[1400,.82],[1200,.72],[900,.65]]){const s=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',q);if(u.length<520_000)return u}throw new Error('photo')}

function making(on){show('make',on);show('view',!on);show('new',!on);if(on){tint($('fimg').hidden?null:$('fimg'));document.title='Kept';scrollTo(0,0);$('fn').focus({preventScroll:true})}else draw()}
$('new').onclick=()=>{making(true);load()}; // the model is fetched only by someone writing a page
$('x').onclick=()=>making(false);
$('fp').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const i=$('fimg');i.onload=()=>tint(i);i.src=await shrink(f);i.hidden=false;$('make').querySelector('.pic').classList.add('has');words();$('err').textContent=''}catch{$('err').textContent=t.fail}};
$('make').onsubmit=async e=>{e.preventDefault();const name=$('fn').value.trim();if(!name){$('err').textContent=t.fname;$('fn').focus();return}
 const b=$('save');b.disabled=true;b.textContent=t.saving;$('err').textContent='';
 try{const d={name,a:$('fa').value.trim(),b:$('fb').value.trim(),kind:+new FormData($('make')).get('k'),text:$('ft').value.trim(),photos:$('fimg').hidden?[]:[{src:$('fimg').src,c:''}]};key=null;const r=await api('','POST',d);
  store.set(`key:${r.id}`,r.key);history.pushState({},'',`/p/${r.id}`);await open(r.id);making(false);
  if(P.text){const p=P;load().then(m=>m&&readWith(m,split(p.text))).then(list=>{if(!list)return;p.read=list;if(read?.of===p)read=null;return api(`/${p.id}`,'PATCH',{read:list})}).catch(()=>{})}
 document.querySelector('.txt').classList.add('come');scrollTo(0,0)}
 catch{$('err').textContent=t.fail}finally{b.disabled=false;b.textContent=t.fkeep}};

$('keep').onclick=()=>meet(false);$('other').onclick=()=>meet(true);$('no').onclick=()=>{show('meet',false);scrollTo({top:0,behavior:'smooth'})};
$('give').onclick=()=>{$('dh').textContent=t.dlg(P.name);$('gtl').textContent=t.gnote(P.name);$('dlg').returnValue='';$('dlg').showModal()};
$('dlg').onclose=async()=>{if($('dlg').returnValue!=='ok')return;const m={giver:$('gn').value.trim(),note:$('gt').value.trim(),pet:cur.id};ahead=false;
 if(P.example){P.months.push(m);P.pet=cur.id}else try{Object.assign(P,await api(`/${P.id}/months`,'POST',m))}catch{alertLine(t.fail);return}
 $('gt').value='';show('meet',false);draw();go('ledger');$('ledger').focus({preventScroll:true})};
const alertLine=s=>{const p=el('p',s);p.setAttribute('role','alert');$('meet').querySelector('.stack').append(p);setTimeout(()=>p.remove(),6000)};
$('ahead').onclick=()=>{ahead=!ahead;ledger();go('ledger')};

$('share').onclick=async()=>{const u=location.origin+location.pathname;show('url');$('url').value=u;$('url').select();try{if(navigator.share&&matchMedia('(pointer:coarse)').matches)await navigator.share({title:P.name,url:u});else{await navigator.clipboard.writeText(u);$('share').textContent=t.copied;setTimeout(()=>$('share').textContent=t.share,2500)}}catch{}};
const oerr=()=>{$('oerr').textContent=t.fail};
$('buy').onclick=()=>api(`/${P.id}`,'PATCH',{edition:true}).then(()=>{P.edition=true;draw()}).catch(oerr);
$('addp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{await api(`/${P.id}/photo`,'POST',{src:await shrink(f),c:$('cap').value.trim()});$('cap').value='';await open(P.id);draw()}catch{oerr()}};
$('print').onclick=async()=>{const page=(...n)=>{const d=el('div');d.append(...n);return d},B=[page(el('h1',P.name),el('p',$('dates').textContent))];
 P.photos.forEach((p,i)=>{B.push(page(pic(p.src,''),...(p.c?[el('p',p.c)]:[])));if(!i&&P.text)B.push(page(el('p',P.text,'m')))});if(P.months.length)B.push(page(el('p',t.count(P.months.length,P.name)),...P.months.filter(m=>m.note).map(m=>el('p',`${m.note}\n${t.by(m.giver)}`))));
 $('book').replaceChildren(...B);await Promise.all([...$('book').querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));print()};
$('remind').onchange=e=>api(`/${P.id}`,'PATCH',{remind:e.target.checked}).then(()=>{P.remind=e.target.checked}).catch(()=>{e.target.checked=!e.target.checked;oerr()});
$('report').onclick=()=>{$('report').disabled=true;api(`/${P.id}/report`,'POST',{}).then(()=>$('report').textContent=t.reported,()=>{$('report').textContent=t.fail;$('report').disabled=false})};
let armed=false;$('del').onclick=async()=>{if(!armed){armed=true;$('del').textContent=t.del2;setTimeout(()=>{armed=false;$('del').textContent=t.del},5000);return}try{await api(`/${P.id}`,'DELETE')}catch{return oerr()}localStorage.removeItem(`key:${P.id}`);location.href='/'};

async function open(id){key=store.get(`key:${id}`);P=await api(`/${id}`);read=null;lastMeet=null;ahead=false;seen.clear();show('meet',false)}
for(const[k,v]of Object.entries(langs))$('lang').append(new Option(v,k,false,k===lang));
$('lang').onchange=e=>{lang=e.target.value;t=L[lang];store.set('lang',lang);words();if($('make').hidden)draw();if(lastMeet)drawMeet(lastMeet)};
addEventListener('popstate',()=>location.reload());
words();const m=/^\/p\/([a-z0-9]{10})$/.exec(location.pathname);
if(m)try{await open(m[1]);draw()}catch{P={...EXAMPLE,months:[]};draw();$('example').textContent=t.gone}else draw();
