// Reads character from an owner's words, on their own device. A 6-layer multilingual model (about 25 MB, cached after the
// first visit); if it is not ready in time, a short word list answers instead.
const RX={shy:/\bshy|timid|scared|\bhid\b|hiding|under the (sofa|bed)|trust|takut|menyorok|怕|躲/i,affectionate:/cuddl|manja|\blap\b|on my (feet|chest|pillow)|followed me|next to me|dipeluk|黏|被窝/i,playful:/playful|naughty|chas(ed|ing)|stole|\btoys?\b|\bball\b|kejar|玩/i,calm:/\bcalm|gentle|quiet|patient|lembut|安静/i,clever:/smart|clever|learn(ed|t)|pandai|聪明/i,loyal:/loyal|guard|protect|waited (at|by)|jaga|tunggu|守/i,sociable:/friendly|everyone|neighbou?rs?|budak|小孩/i};
const NO=/\b(not|never|didn't|wasn't|tak|tidak|bukan)\b|不|没/i;
export const words=S=>Object.keys(RX).flatMap(k=>{const s=S.find(s=>RX[k].test(s)&&!NO.test(s));return s?[{k,p:.5,s}]:[]});
export const split=t=>t.split(/(?<=[.!?。！？])\s*|\n+/).map(s=>s.trim()).filter(s=>s.length>3).slice(0,12);
let ready;
export const load=()=>ready??=(async()=>{const{AutoTokenizer,AutoModelForSequenceClassification,env}=await import('/lib/transformers.min.js');
 env.allowRemoteModels=false;env.allowLocalModels=true;env.localModelPath='/models/';env.backends.onnx.wasm.wasmPaths='/lib/';
 const[tok,net]=await Promise.all([AutoTokenizer.from_pretrained('kept'),AutoModelForSequenceClassification.from_pretrained('kept',{dtype:'q8',device:'wasm'})]);
 return{tok,net,K:Object.values(net.config.id2label),th:net.config.thresholds}})().catch(e=>{console.warn('Kept: model unavailable, using the word list.',e);return null});
/* Every sentence is read twice, alone and with its neighbours, so a later "but he never did" can take a trait back. */
export async function read(m,S){const n=S.length,near=S.map((_,i)=>S.slice(Math.max(0,i-1),i+2).join(' '));
 const{logits}=await m.net(m.tok([...S,...near],{padding:true,truncation:true,max_length:128})),L=logits.tolist(),f=v=>1/(1+Math.exp(-v)),o={};
 for(let i=0;i<n;i++)m.K.forEach((k,j)=>{const p=(f(L[i][j])+f(L[n+i][j]))/2;if(p>m.th[j]&&p>(o[k]?.p||0))o[k]={k,p,s:S[i]}});return Object.values(o).sort((a,b)=>b.p-a.p)}
/* [{k: trait, p: confidence, s: the owner's sentence that shows it}], most certain first */
export async function traits(t,wait=8000){const S=split(t);if(!S.length)return[];
 const m=await Promise.race([load(),new Promise(r=>setTimeout(r,wait))]);return m?read(m,S):words(S)}
if(typeof document!=='undefined')addEventListener('load',()=>setTimeout(load,600));
