# 語彙を英語・マレー語・中国語でよく使う分に絞り、ブラウザ用に小さくする
import json,sys,re,os,shutil,numpy as np,onnx
from onnx import numpy_helper as H
src,dst,N=sys.argv[1],sys.argv[2],int(sys.argv[3]);os.makedirs(dst+'/onnx',exist_ok=True)
t=json.load(open(src+'/tokenizer.json'));V=t['model']['vocab'];sp={a['id'] for a in t['added_tokens']}
ok=re.compile(r"^[▁\x20-\x7e\u4e00-\u9fff\u3001\u3002\uff01\uff0c\uff1f\uff1a\uff1b“”‘’…]+$")
keep=sorted(sp|{i for i in [i for i,(w,_) in enumerate(V) if ok.match(w)][:N]}|{i for i,(w,_) in enumerate(V) if len(w)==1 and ok.match(w)})
new={o:n for n,o in enumerate(keep)}
m=onnx.load(src+'/onnx/model_quantized.onnx');hit=0
for k in m.graph.initializer:
    if len(k.dims)==2 and k.dims[0]>200000:
        a=H.to_array(k);assert max(keep)<a.shape[0];k.CopyFrom(H.from_array(np.ascontiguousarray(a[keep]),k.name));hit+=1
assert hit==1,hit
onnx.save(m,dst+'/onnx/model_quantized.onnx')
t['model']['vocab']=[V[i] if i<len(V) else ['<mask>',0.0] for i in keep];t['model']['unk_id']=new[t['model']['unk_id']]
for a in t['added_tokens']:a['id']=new[a['id']]
for s in (t.get('post_processor') or {}).get('special_tokens',{}).values(): s['ids']=[new[i] for i in s['ids']]
json.dump(t,open(dst+'/tokenizer.json','w'),ensure_ascii=False,separators=(',',':'))
c=json.load(open(src+'/config.json'));c['vocab_size']=len(keep);json.dump(c,open(dst+'/config.json','w'));shutil.copy(src+'/tokenizer_config.json',dst)
print(len(keep),{f:round(os.path.getsize(dst+'/'+f)/1e6,1) for f in['tokenizer.json','onnx/model_quantized.onnx']})
