// Kept: pages, photos and simulated months of care. No accounts; the maker's browser holds the edit key.
const J=(o,s=200)=>Response.json(o,{status:s,headers:{'cache-control':'no-store'}});
const id=n=>{const a='abcdefghjkmnpqrstuvwxyz23456789';return [...crypto.getRandomValues(new Uint8Array(n))].map(v=>a[v%a.length]).join('')};
const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e]/g,'').trim().slice(0,n):'';
const FREE=4,EDITION=12,MAX_PHOTO=400_000,MAX_MONTHS=60;
async function hash(k){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k)))].map(b=>b.toString(16).padStart(2,'0')).join('')}
function jpeg(s){if(typeof s!=='string'||!s.startsWith('data:image/jpeg;base64,'))return null;try{const b=Uint8Array.from(atob(s.slice(23)),c=>c.charCodeAt(0));return b.length<=MAX_PHOTO&&b[0]===0xff&&b[1]===0xd8?b:null}catch{return null}}
// What the maker's own device read from their words. Each sentence must really be in the page's text.
const KINDS=['shy','affectionate','playful','calm','clever','loyal','sociable'];
const reading=(v,text)=>JSON.stringify((Array.isArray(v)?v:[]).slice(0,7).filter(x=>x&&KINDS.includes(x.k)&&x.p>0&&x.p<=1&&typeof x.s==='string'&&x.s&&text.includes(x.s)).map(x=>({k:x.k,p:+x.p,s:x.s})));
async function view(db,p){const[ph,mo]=await db.batch([db.prepare('SELECT n,caption FROM photos WHERE page=? ORDER BY n').bind(p.id),db.prepare('SELECT giver,note,pet,made FROM months WHERE page=? ORDER BY n').bind(p.id)]);
 return{id:p.id,name:p.name,a:p.a,b:p.b,kind:p.kind,text:p.text,pet:p.pet,edition:!!p.edition,remind:!!p.remind,read:p.read?JSON.parse(p.read):null,photos:ph.results.map(r=>({src:`/api/pages/${p.id}/photo/${r.n}`,c:r.caption})),months:mo.results}}
export default{async fetch(req,env){
 const u=new URL(req.url),s=u.pathname.split('/').filter(Boolean),m=req.method,db=env.DB;
 if(s[0]==='p'){const r=await env.ASSETS.fetch(new Request(new URL('/',u)));const h=new Headers(r.headers);h.set('x-robots-tag','noindex');h.set('referrer-policy','no-referrer');return new Response(r.body,{status:r.status,headers:h})}
 // The model is compressed ahead of time: compressing 25 MB on the fly took the edge over a minute.
 if(s[0]==='models'){if(!/\bbr\b/.test(req.headers.get('accept-encoding')||''))return env.ASSETS.fetch(req);
  const r=await env.ASSETS.fetch(new Request(u+'.br'));if(!r.ok||/html/.test(r.headers.get('content-type')))return env.ASSETS.fetch(req);
  return new Response(r.body,{encodeBody:'manual',headers:{'content-encoding':'br','content-type':'application/octet-stream','cache-control':'public,max-age=604800,no-transform',vary:'accept-encoding'}})}
 if(s[0]!=='api')return env.ASSETS.fetch(req);
 try{
  if(m!=='GET'){const o=req.headers.get('origin');if(o&&new URL(o).host!==u.host)return J({error:'origin'},403);
   if(env.WRITES&&!(await env.WRITES.limit({key:req.headers.get('cf-connecting-ip')||'local'})).success)return J({error:'slow down'},429);
   if(+req.headers.get('content-length')>7_000_000)return J({error:'too large'},413)}
  if(s[1]!=='pages')return J({error:'not found'},404);
  const body=m==='GET'||m==='DELETE'?{}:await req.json();
  if(!s[2]){if(m!=='POST')return J({error:'method'},405);
   const name=str(body.name,24);if(!name)return J({error:'name'},400);
   const ph=(Array.isArray(body.photos)?body.photos:[]).slice(0,FREE).map(x=>({b:jpeg(x.src),c:str(x.c,80)}));if(ph.some(x=>!x.b))return J({error:'photo'},400);
   const i=id(10),k=id(24);await db.batch([db.prepare('INSERT INTO pages(id,key,name,a,b,kind,text,made)VALUES(?,?,?,?,?,?,?,?)').bind(i,await hash(k),name,str(body.a,4),str(body.b,4),body.kind===1?1:2,str(body.text,600),Date.now()),
    ...ph.map((x,n)=>db.prepare('INSERT INTO photos VALUES(?,?,?,?)').bind(i,n,x.c,x.b))]);return J({id:i,key:k},201)}
  const p=await db.prepare('SELECT * FROM pages WHERE id=? AND hidden=0').bind(s[2]).first();if(!p)return J({error:'not found'},404);
  if(m==='GET'&&s[3]==='photo'){const r=await db.prepare('SELECT body FROM photos WHERE page=? AND n=?').bind(p.id,+s[4]).first();return r?new Response(new Uint8Array(r.body),{headers:{'content-type':'image/jpeg','cache-control':'private,max-age=3600','x-content-type-options':'nosniff'}}):J({error:'not found'},404)}
  if(m==='GET'&&!s[3])return J(await view(db,p));
  if(m==='POST'&&s[3]==='months'){const pet=str(body.pet,12);if(!/^[0-9a-f]{9}$/.test(pet))return J({error:'pet'},400);
   const r=await db.prepare('INSERT INTO months SELECT ?1,COUNT(*),?2,?3,?4,?5 FROM months WHERE page=?1 HAVING COUNT(*)<?6').bind(p.id,str(body.giver,24),str(body.note,140),pet,Date.now(),MAX_MONTHS).run();
   if(!r.meta.changes)return J({error:'full'},409);if(!p.pet)await db.prepare('UPDATE pages SET pet=? WHERE id=? AND pet IS NULL').bind(pet,p.id).run();
   return J(await view(db,await db.prepare('SELECT * FROM pages WHERE id=?').bind(p.id).first()),201)}
  // Anyone can report a page. A person decides; set pages.hidden=1 to take it down.
  if(m==='POST'&&s[3]==='report'){await db.prepare('INSERT INTO reports SELECT ?1,?2 WHERE (SELECT COUNT(*) FROM reports WHERE page=?1)<20').bind(p.id,Date.now()).run();return J({ok:true},201)}
  // the rest needs the maker's key
  if(await hash(req.headers.get('x-key')||'')!==p.key)return J({error:'key'},403);
  if(m==='DELETE'&&!s[3]){await db.batch(['photos','months','reports'].map(t=>db.prepare(`DELETE FROM ${t} WHERE page=?`).bind(p.id)).concat(db.prepare('DELETE FROM pages WHERE id=?').bind(p.id)));return J({ok:true})}
  if(m==='PATCH'&&!s[3]){await db.prepare('UPDATE pages SET read=?,remind=?,edition=? WHERE id=?').bind('read'in body?reading(body.read,p.text):p.read,'remind'in body?+!!body.remind:p.remind,'edition'in body?+!!body.edition:p.edition,p.id).run();return J({ok:true})}
  if(m==='POST'&&s[3]==='photo'){if(!p.edition)return J({error:'edition'},402);const b=jpeg(body.src);if(!b)return J({error:'photo'},400);
   const r=await db.prepare('INSERT INTO photos SELECT ?1,COUNT(*),?2,?3 FROM photos WHERE page=?1 HAVING COUNT(*)<?4').bind(p.id,str(body.c,80),b,EDITION).run();return r.meta.changes?J({ok:true},201):J({error:'full'},409)}
  return J({error:'method'},405)
 }catch(e){return e instanceof SyntaxError?J({error:'json'},400):(console.error(e),J({error:'server'},500))}
}}
