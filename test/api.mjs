// node test/api.mjs [base]  : checks every API rule against a running server
const B=(process.argv[2]||'http://127.0.0.1:8765')+'/api/pages';let bad=0;
const q=async(m,p,b,h={})=>{const r=await fetch(B+p,{method:m,headers:{'content-type':'application/json',...h},body:b===undefined?undefined:typeof b==='string'?b:JSON.stringify(b)});let j=null;try{j=await r.json()}catch{}return{s:r.status,j,r}};
const ok=(n,c)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n)};
const px='data:image/jpeg;base64,'+Buffer.concat([Buffer.from([255,216,255,224]),Buffer.alloc(200)]).toString('base64');
const c=await q('POST','',{name:'<b>Té\u202e</b>',a:'20121',kind:1,text:'x'.repeat(900),photos:[{src:px,c:'one'}]});ok('create',c.s===201&&c.j.key);const{id,key}=c.j,k={'x-key':key};
let g=await q('GET','/'+id);ok('trim and clean',g.j.text.length===600&&g.j.a==='2012'&&!g.j.name.includes('\u202e')&&g.j.kind===1);ok('key never returned',!JSON.stringify(g.j).includes(key));
const ph=await fetch(B.replace('/api/pages','')+g.j.photos[0].src);ok('photo served',ph.status===200&&ph.headers.get('content-type')==='image/jpeg'&&(await ph.arrayBuffer()).byteLength===204);
ok('empty name',(await q('POST','',{name:' '})).s===400);ok('bad json',(await q('POST','','{')).s===400);ok('not a jpeg',(await q('POST','',{name:'a',photos:[{src:'data:image/svg+xml;base64,AAAA'}]})).s===400);
ok('other origin',(await q('POST','',{name:'a'},{origin:'https://evil.test'})).s===403);
const m=await q('POST',`/${id}/months`,{giver:'Aina',note:'hi',pet:'7ada9a854'});ok('month',m.s===201&&m.j.months.length===1&&m.j.pet==='7ada9a854');
await q('POST',`/${id}/months`,{pet:'15721ae3c'});g=await q('GET','/'+id);ok('friends join, first animal stays',g.j.months.length===2&&g.j.pet==='7ada9a854');ok('bad pet',(await q('POST',`/${id}/months`,{pet:'<x>'})).s===400);
await q('PATCH','/'+id,{read:[{k:'shy',p:.9,s:'xxx'},{k:'shy',p:.9,s:'not in the text'},{k:'evil',p:.9,s:'x'}]},k);g=await q('GET','/'+id);ok('reading kept only if it quotes the page',g.j.read.length===1&&g.j.read[0].s==='xxx');ok('anyone can report',(await q('POST',`/${id}/report`,{})).s===201);ok('delete without key',(await q('DELETE','/'+id)).s===403);ok('patch without key',(await q('PATCH','/'+id,{edition:true})).s===403);ok('extra photo needs keepsake',(await q('POST',`/${id}/photo`,{src:px},k)).s===402);
ok('keepsake',(await q('PATCH','/'+id,{edition:true},k)).s===200);ok('extra photo',(await q('POST',`/${id}/photo`,{src:px,c:'two'},k)).s===201);
const h=await fetch(B.replace('/api/pages','')+'/p/'+id);ok('page is not indexed',h.status===200&&h.headers.get('x-robots-tag')==='noindex');
ok('delete',(await q('DELETE','/'+id,undefined,k)).s===200);ok('gone',(await q('GET','/'+id)).s===404);console.log(bad?`${bad} failed`:'all passed');process.exit(bad?1:0)
