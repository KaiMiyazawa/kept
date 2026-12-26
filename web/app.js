{
const $=i=>document.getElementById(i), show=(i,v=true)=>{$(i).hidden=!v};
const TOO={shy:'needs time to trust people too',affectionate:'wants to be near people too',playful:'is full of mischief too',calm:'is a gentle one too',clever:'is a quick learner too',loyal:'looks out for people too',sociable:'gets along with others too'};
let P={name:'Tompok',photo:'img/tompok-hero.jpg',a:'2012',b:'2026',kind:2,text:'She hid under the sofa whenever visitors came, and stayed there until the last shoe had left the door.\n\nIt took her a year to sleep on my feet. After that she never slept anywhere else.',album:[['tompok-kitten','The week she came home, 2012.'],['tompok-window','Rain was her favourite programme.'],['tompok-sofa','Coming out, once the shoes had gone.'],['tompok-bed','My side of the bed.']]};
let pets=[],months=[],seen=new Set(),cur=null,year=0;
const count=()=>{const n=months.length;$('count').textContent=n?`${n} ${n>1?'months':'month'} of care given in ${P.name}'s name.`:`Somewhere, another one is still waiting to be known.`};
// ground colour: the photo's average, pulled dark enough for light text (contrast >= 7:1)
const lum=c=>{const f=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]};
function tint(img){try{const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d');x.drawImage(img,0,0,24,24);const d=x.getImageData(0,0,24,24).data;// widest hue family in the photo, so a bright cloth in a corner does not decide the page
 const b=Array.from({length:12},()=>[0,0,0,0]);for(let i=0;i<d.length;i+=4){const p=[d[i],d[i+1],d[i+2]],M=Math.max(...p),m=Math.min(...p),s=M-m;if(s<6||M<40||m>225)continue;
 let h=M===p[0]?((p[1]-p[2])/s+6)%6:M===p[1]?(p[2]-p[0])/s+2:(p[0]-p[1])/s+4;const q=b[Math.floor(h*2)%12];p.forEach((v,j)=>q[j]+=v);q[3]++}
 const t=b.sort((x,y)=>y[3]-x[3])[0];let r=t[3]?t.slice(0,3).map(v=>v/t[3]):[90,96,92];const mid=(r[0]+r[1]+r[2])/3;r=r.map(v=>Math.max(0,Math.min(255,mid+(v-mid)*1.7)));while(1.05/(lum(r)+.05)<7.6)r=r.map(v=>v*.95);const h=a=>`rgb(${a.map(Math.round)})`;document.body.style.setProperty('--g',h(r));document.body.style.setProperty('--g2',h(r.map(v=>v*1.2)))}catch(e){}}
function draw(){$('photo').onload=()=>tint($('photo'));$('photo').src=P.photo;$('photo').alt=`Photo of ${P.name}`;$('name').textContent=P.name;$('dates').textContent=[P.a,P.b].filter(Boolean).join(' to ');$('mem').textContent=P.text;$('keep').textContent=`Care for one in ${P.name}'s name`;const al=P.album||[];show('album',!!al.length);show('ai',!!al.length);$('al').replaceChildren(...al.map(([f,c])=>{const g=document.createElement('figure'),i=new Image,t=document.createElement('figcaption');i.src=`img/${f}.jpg`;i.alt=c;i.loading='lazy';t.textContent=c;g.append(i,t);return g}));count();document.title=`${P.name} · Kept`}
let T=null,TP=null;
async function pick(){if(TP!==P){T=await traits(P.text);TP=P}const t=new Map(T.map(x=>[x.k,x]));let c=pets.filter(p=>p.k===P.kind&&!seen.has(p.id));if(!c.length){seen.clear();c=pets.filter(p=>p.k===P.kind)}
 const s=p=>p.y.reduce((n,v)=>n+(t.get(v)?.p||0),0)/Math.sqrt(p.y.length||1)+.1*(p.w>=3);c.sort((a,b)=>s(b)-s(a));const p=c[0];seen.add(p.id);return{p,m:p.y.filter(v=>t.has(v)).sort((a,b)=>t.get(b).p-t.get(a).p).map(v=>t.get(v))}}
async function meet(){if(!pets.length)return;const B=$('keep'),h=B.textContent;B.disabled=true;B.textContent='Reading your words';let g;try{g=await pick()}finally{B.disabled=false;B.textContent=h}const{p,m}=g;cur=p;$('pimg').src=p.img;$('pimg').alt=`Photo of ${p.n}`;$('ph').textContent=`This is ${p.n}.`;
 $('why').textContent=m.length?`You wrote “${m[0].s.replace(/[.。]$/,'')}”. ${p.n} ${TOO[m[0].k]}.`:`We could not find a likeness in your words, so here is one who was waiting.`;
 $('quote').textContent=`“${p.q}”`;$('note').textContent=`From ${p.n}'s listing. RM30 is about one month of food and shelter, shared among all the animals still waiting.`;$('credit').textContent='Photo: PetFinder.my, past listing';
 $('give').textContent=`Give one month, RM30`;show('meet');$('meet').scrollIntoView({behavior:'smooth'})}
function log(){const L=[];let p=null,left=0;const pool=[cur,...pets.filter(q=>q!==cur&&q.k===P.kind)];let k=0;
 months.forEach((m,i)=>{if(!left){p=pool[k++%pool.length];left=[1,1,2,3,5][p.w]}left--;L.push([`Month ${i+1}`,m==='you'?`Your month cared for ${p.n}.`:`${m}'s month cared for ${p.n}.`]);if(!left&&year)L.push([`Month ${i+1}`,`${p.n} went home.`,1])});return L}
function yr(){show('year');const L=log(),h=L.filter(l=>l[2]).length;$('yh').textContent=year?`One year on, ${P.name}'s page is still here.`:`Thank you. ${P.name}'s name is on this month.`;
 $('ys').textContent=year?`${months.length} months of care. ${h} ${h===1?'animal':'animals'} went home along the way, and each time the next month passed to another.`:`We will write when there is news. We will only write on the anniversary if you ask us to.`;
 const o=$('log');o.replaceChildren(...(year?L:L.slice(0,1)).map(l=>{const e=document.createElement('li');if(l[2])e.className='home';const a=document.createElement('span'),b=document.createElement('span');a.textContent=l[0];b.textContent=l[1];e.append(a,b);return e}));count();show('adv',!year)}
$('keep').onclick=meet;$('other').onclick=meet;$('no').onclick=()=>{show('meet',false);scrollTo({top:0,behavior:'smooth'})};
$('give').onclick=()=>{months.push('you');yr();$('year').scrollIntoView({behavior:'smooth'})};
const F=['Aina','Mei Ling','Uncle Raj','Sofia','Wei Jian'];$('friend').onclick=()=>{months.push(F[(months.length-1)%F.length]);yr()};
$('adv').onclick=()=>{while(months.length<6)months.push(F[(months.length-1)%F.length]);year=1;yr();$('year').scrollIntoView({behavior:'smooth'})};
$('new').onclick=()=>{show('make');$('make').scrollIntoView({behavior:'smooth'});$('fn').focus({preventScroll:true})};$('x').onclick=()=>{show('make',false);scrollTo({top:0})};
$('f').onsubmit=e=>{e.preventDefault();const g=$('fp').files[0];P={name:$('fn').value.trim(),photo:g?URL.createObjectURL(g):'img/empty.jpg',a:$('fa').value,b:$('fb').value,kind:+$('fk').value,text:$('ft').value.trim()};months=[];year=0;seen.clear();['make','meet','year'].forEach(i=>show(i,false));draw();scrollTo({top:0})};
fetch('pets.json').then(r=>r.json()).then(d=>{pets=d});draw();
}
