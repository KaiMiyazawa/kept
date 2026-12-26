"""Student (.pt from training) -> small browser model: vocabulary cut to English/Malay/Chinese, int8, classifier inside the graph.
usage: export.py <student.pt> <student.json> <outdir> [vocab=40000]"""
import sys,json,re,os,torch,torch.nn as nn
from transformers import AutoTokenizer,AutoModel
from onnxruntime.quantization import quantize_dynamic,QuantType
pt,js,out=sys.argv[1:4];N=int(sys.argv[4]) if len(sys.argv)>4 else 40000;os.makedirs(out+'/onnx',exist_ok=True)
c=json.load(open(js));SN='sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2';tok=AutoTokenizer.from_pretrained(SN)
e=AutoModel.from_pretrained(SN,attn_implementation='eager');e.encoder.layer=nn.ModuleList([e.encoder.layer[i] for i in c['layers']]);e.config.num_hidden_layers=len(c['layers'])
class Net(nn.Module):
    def __init__(s):super().__init__();s.e=e;s.o=nn.Linear(e.config.hidden_size,7)
    def forward(s,input_ids,attention_mask):
        x=s.e(input_ids=input_ids,attention_mask=attention_mask).last_hidden_state;m=attention_mask.unsqueeze(-1).float();return s.o((x*m).sum(1)/m.sum(1).clamp(min=1))
n=Net();n.load_state_dict(torch.load(pt,map_location='cpu'));n.eval()
t=json.loads(tok.backend_tokenizer.to_str());V=t['model']['vocab'];ok=re.compile(r"^[▁\x20-\x7e\u4e00-\u9fff\u3001\u3002\uff01\uff0c\uff1f\uff1a\uff1b“”‘’…]+$")
good=[i for i,(w,_) in enumerate(V) if ok.match(w)];keep=sorted({a['id'] for a in t['added_tokens']}|set(good[:N])|{i for i in good if len(V[i][0])==1});new={o:k for k,o in enumerate(keep)}
W=n.e.embeddings.word_embeddings.weight.data[keep].clone();n.e.embeddings.word_embeddings=nn.Embedding.from_pretrained(W,padding_idx=new[1]);n.e.embeddings.padding_idx=new[1]
t['model']['vocab']=[V[i] if i<len(V) else ['<mask>',0.0] for i in keep];t['model']['unk_id']=new[t['model']['unk_id']]
for a in t['added_tokens']:a['id']=new[a['id']]
for s in (t.get('post_processor') or {}).get('special_tokens',{}).values():s['ids']=[new[i] for i in s['ids']]
t['truncation']=None;t['padding']=None;json.dump(t,open(out+'/tokenizer.json','w'),ensure_ascii=False,separators=(',',':'))
tok.save_pretrained(out+'/_t');os.replace(out+'/_t/tokenizer_config.json',out+'/tokenizer_config.json');[os.remove(out+'/_t/'+f) for f in os.listdir(out+'/_t')];os.rmdir(out+'/_t')
json.dump(dict(model_type='bert',architectures=['BertForSequenceClassification'],hidden_size=384,num_attention_heads=12,num_hidden_layers=len(c['layers']),vocab_size=len(keep),id2label={i:k for i,k in enumerate(c['K'])},label2id={k:i for i,k in enumerate(c['K'])},problem_type='multi_label_classification',thresholds=c['th']),open(out+'/config.json','w'))
x=(torch.ones(1,8,dtype=torch.long),torch.ones(1,8,dtype=torch.long));dy={'input_ids':{0:'b',1:'s'},'attention_mask':{0:'b',1:'s'},'logits':{0:'b'}}
torch.onnx.export(n,x,'/tmp/kept.onnx',input_names=['input_ids','attention_mask'],output_names=['logits'],dynamic_axes=dy,opset_version=17,dynamo=False)
quantize_dynamic('/tmp/kept.onnx',out+'/onnx/model_quantized.onnx',weight_type=QuantType.QUInt8);os.remove('/tmp/kept.onnx')
print(len(keep),'tokens',{f:round(os.path.getsize(f'{out}/{f}')/1e6,2) for f in('tokenizer.json','onnx/model_quantized.onnx')})
