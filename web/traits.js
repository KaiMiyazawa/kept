// 学習したモデル(端末の中で動く)。読み込めないときは下の単語の一致に戻る
const RX={shy:/\bshy|timid|scared|\bhid\b|hiding|under the (sofa|bed)|visitors? came|trust|takut|menyorok|怕|躲/i,affectionate:/cuddl|manja|\blap\b|on my (feet|chest|pillow)|followed me|next to me|dipeluk|黏|被窝/i,playful:/playful|naughty|chas(ed|ing)|stole|toy|ball|kejar|玩/i,calm:/\bcalm|gentle|quiet|patient|never (once )?(scratched|bit)|lembut|安静/i,clever:/smart|clever|learn(ed|t)|open(ed)? the|knew the|pandai|聪明/i,loyal:/loyal|guard|protect|waited (at|by)|jaga|守/i,sociable:/friendly|everyone|neighbou?rs?|other (cats|dogs)|children|budak|小孩/i};
const NEG={shy:/not (at all )?shy|never shy/i,affectionate:/never a lap|(did not|didn't|never) (like|cared)[^.]*(held|carried)/i};
function traitsKw(t){return Object.keys(RX).filter(k=>RX[k].test(t)&&!(NEG[k]&&NEG[k].test(t)))}

let ready=null;
function load(){return ready??=(async()=>{const[{pipeline,env},W]=await Promise.all([import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.1'),fetch('/traits.json').then(r=>r.json())]);
 env.allowRemoteModels=false;env.allowLocalModels=true;env.localModelPath='/models/';
 return{W,e:await pipeline('feature-extraction','kept-minilm',{dtype:'q8'})}})().catch(x=>{console.warn('model unavailable',x);return null})}
// 文ごとに読み、いちばん自信のある順に [{k,p,s}] を返す。s は根拠になった飼い主の文
export async function traits(t){const S=t.split(/(?<=[.!?。！？])\s*|\n+/).map(s=>s.trim()).filter(s=>s.length>3).slice(0,12);if(!S.length)return[];
 // 端末が遅いときは待たせず、この1回だけ単語の一致で答える
 const m=await Promise.race([load(),new Promise(r=>setTimeout(r,8000))]);if(!m)return traitsKw(t).map(k=>({k,p:.5,s:S.find(s=>RX[k].test(s))||''}));
 const E=(await m.e(S,{pooling:'mean',normalize:true})).tolist(),o={};
 E.forEach((v,i)=>m.W.forEach(c=>{const p=1/(1+Math.exp(-(c.b+c.w.reduce((a,w,j)=>a+w*v[j],0))));if(p>c.t&&p>(o[c.k]?.p||0))o[c.k]={k:c.k,p,s:S[i]}}));return Object.values(o).sort((a,b)=>b.p-a.p)}
addEventListener('load',()=>setTimeout(load,800));
