// Blind comparison: for each memory, the animal chosen by the model, by the word list, and at random.
// node analysis/blind.mjs <memories.jsonl> <modeldir's parent> <out.json> <transformers module>
import fs from'fs';const[,,mem,mdl,out,lib]=process.argv;
const{AutoTokenizer,AutoModelForSequenceClassification,env}=await import(lib);env.allowRemoteModels=false;env.localModelPath=mdl;
const{words,split}=await import('../web/traits.js');const tok=await AutoTokenizer.from_pretrained('kept'),net=await AutoModelForSequenceClassification.from_pretrained('kept',{dtype:'q8'}),K=Object.values(net.config.id2label),th=net.config.thresholds;
const read=async t=>{const S=split(t);if(!S.length)return[];const{logits}=await net(tok(S,{padding:true,truncation:true})),o={};logits.tolist().forEach((r,i)=>r.forEach((v,j)=>{const p=1/(1+Math.exp(-v));if(p>th[j]&&p>(o[K[j]]?.p||0))o[K[j]]={k:K[j],p,s:S[i]}}));return Object.values(o)};
let seed=20270115;const R=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;const pets=JSON.parse(fs.readFileSync('web/pets.json'));
const pick=(L,pool)=>{const m=new Map(L.map(x=>[x.k,x]));if(!pool.some(p=>Object.keys(p.q).some(k=>m.has(k))))return null;const sc=p=>Object.keys(p.q).reduce((n,k)=>n+(m.get(k)?.p||0),0)/Math.sqrt(Object.keys(p.q).length)+(p.w===4?.12:0);const p=pool.reduce((a,b)=>sc(b)>sc(a)?b:a);const k=Object.keys(p.q).filter(k=>m.has(k)).sort((a,b)=>m.get(b).p-m.get(a).p)[0];return{id:p.id,n:p.n,q:p.q[k]}};
const rnd=pool=>{const p=pool[Math.floor(R()*pool.length)],q=Object.values(p.q);return{id:p.id,n:p.n,q:q[Math.floor(R()*q.length)]}};
const rows=fs.readFileSync(mem,'utf8').trim().split('\n').map(JSON.parse).filter(r=>r.y.length),items=[],key=[];
for(const[i,r]of rows.entries()){const kind=/\b(dog|puppy|bark|anjing)|狗|吠/i.test(r.t)?1:/\b(cat|kitten|meow|purr|kucing)|猫/i.test(r.t)?2:i%2+1,pool=pets.filter(p=>p.k===kind);
 const arms={model:pick(await read(r.t),pool)||rnd(pool),words:pick(words(split(r.t)),pool)||rnd(pool),random:rnd(pool)};
 const cand=[...new Map(Object.values(arms).map(a=>[a.id+a.q,a])).values()].sort(()=>R()-.5);items.push({i,memory:r.t,options:cand.map((c,j)=>({o:'ABC'[j],name:c.n,says:c.q}))});key.push({i,l:r.l,arms:Object.fromEntries(Object.entries(arms).map(([k,a])=>[k,'ABC'[cand.findIndex(c=>c.id===a.id&&c.q===a.q)]]))})}
fs.writeFileSync(out+'.items.json',JSON.stringify(items,null,1));fs.writeFileSync(out+'.key.json',JSON.stringify(key));console.log(items.length,'items; three different',items.filter(x=>x.options.length===3).length)
