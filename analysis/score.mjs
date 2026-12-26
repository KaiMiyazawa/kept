// The shipped model through the shipped code: node analysis/score.mjs <test.jsonl> <transformers module> [added threshold]
import fs from'fs';const[,,file,lib,add='0']=process.argv;
const{AutoTokenizer,AutoModelForSequenceClassification,env}=await import(lib);env.allowRemoteModels=false;env.localModelPath=new URL('../web/models/',import.meta.url).pathname;
const{split,words,read}=await import('../web/traits.js');const tok=await AutoTokenizer.from_pretrained('kept'),net=await AutoModelForSequenceClassification.from_pretrained('kept',{dtype:'q8'});
const m={tok,net,K:Object.values(net.config.id2label),th:net.config.thresholds.map(t=>Math.min(.92,t+ +add))},rows=fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse),K=m.K;
async function run(f){const out=[];for(const r of rows)out.push(await f(r.t));return out}
function score(P,I=rows.map((_,i)=>i)){let s=0;for(const k of K){let tp=0,fp=0,fn=0;for(const i of I){const y=rows[i].y.includes(k),p=P[i].some(x=>x.k===k);tp+=y&&p;fp+=!y&&p;fn+=y&&!p}s+=tp?2*tp/(2*tp+fp+fn):0}return s/K.length}
for(const[n,f]of[['word list',async t=>words(split(t))],['Kept',async t=>{const S=split(t);return S.length?read(m,S):[]}]]){const P=await run(f);let x=1;const R=()=>(x=(x*48271)%2147483647)/2147483647;
 const b=Array.from({length:500},()=>score(P,rows.map(()=>Math.floor(R()*rows.length)))).sort((a,b)=>a-b),none=rows.map((r,i)=>[r,P[i]]).filter(([r])=>!r.y.length),hit=rows.map((r,i)=>[r,P[i][0]]).filter(([,p])=>p);
 let tp=0,np=0,ny=0;rows.forEach((r,i)=>{tp+=P[i].filter(p=>r.y.includes(p.k)).length;np+=P[i].length;ny+=r.y.length});
 console.log(`${n.padEnd(10)} macro F1 ${score(P).toFixed(3)} [${b[12].toFixed(2)}, ${b[487].toFixed(2)}]  P ${(tp/np).toFixed(2)} R ${(tp/ny).toFixed(2)}  trait on none ${(none.filter(([,p])=>p.length).length/none.length).toFixed(2)} (${none.length})  first trait right ${(hit.filter(([r,p])=>r.y.includes(p.k)).length/hit.length).toFixed(2)} (${hit.length})`);
 if(rows[0].l)for(const l of['en','ms','zh']){const I=rows.flatMap((r,i)=>r.l===l?[i]:[]);console.log('  ',l,I.length,score(P,I).toFixed(2))}}
