"""Student from training (its vocabulary is already cut) -> int8 ONNX for the browser, classifier inside the graph.
usage: export.py <training output folder> <name, e.g. 6> <outdir>"""
import sys,json,os,torch,torch.nn as nn
from transformers import AutoModel
from onnxruntime.quantization import quantize_dynamic,QuantType
src,nm,out=sys.argv[1:4];pt,js=f'{src}/{nm}.pt',f'{src}/{nm}.json';os.makedirs(out+'/onnx',exist_ok=True)
c=json.load(open(js));SN='sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'
e=AutoModel.from_pretrained(SN,attn_implementation='eager');e.encoder.layer=nn.ModuleList([e.encoder.layer[i] for i in c['layers']]);e.config.num_hidden_layers=len(c['layers'])
nv=len(json.load(open(src+'/tok/tokenizer.json'))['model']['vocab']);e.embeddings.word_embeddings=nn.Embedding(nv,384,padding_idx=1)
class Net(nn.Module):
    def __init__(s):super().__init__();s.e=e;s.o=nn.Linear(e.config.hidden_size,7)
    def forward(s,input_ids,attention_mask):
        x=s.e(input_ids=input_ids,attention_mask=attention_mask).last_hidden_state;m=attention_mask.unsqueeze(-1).float();return s.o((x*m).sum(1)/m.sum(1).clamp(min=1))
n=Net();n.load_state_dict(torch.load(pt,map_location='cpu'));n.eval()
t=json.load(open(src+'/tok/tokenizer.json'));keep=t['model']['vocab']
# transformers.js 3 reads the older spelling of this setting; without it every word start is lost
for o in t['pre_tokenizer']['pretokenizers']+[t['decoder']]:
    if o['type']=='Metaspace':o['add_prefix_space']=True
json.dump(t,open(out+'/tokenizer.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(dict(tokenizer_class='XLMRobertaTokenizer',model_max_length=512,bos_token='<s>',cls_token='<s>',eos_token='</s>',sep_token='</s>',pad_token='<pad>',unk_token='<unk>',mask_token='<mask>'),open(out+'/tokenizer_config.json','w'))
json.dump(dict(model_type='bert',architectures=['BertForSequenceClassification'],hidden_size=384,num_attention_heads=12,num_hidden_layers=len(c['layers']),vocab_size=len(keep),id2label={i:k for i,k in enumerate(c['K'])},label2id={k:i for i,k in enumerate(c['K'])},problem_type='multi_label_classification',thresholds=c['th']),open(out+'/config.json','w'))
x=(torch.ones(1,8,dtype=torch.long),torch.ones(1,8,dtype=torch.long));dy={'input_ids':{0:'b',1:'s'},'attention_mask':{0:'b',1:'s'},'logits':{0:'b'}}
torch.onnx.export(n,x,'/tmp/kept.onnx',input_names=['input_ids','attention_mask'],output_names=['logits'],dynamic_axes=dy,opset_version=17,dynamo=False)
quantize_dynamic('/tmp/kept.onnx',out+'/onnx/model_quantized.onnx',weight_type=QuantType.QUInt8);os.remove('/tmp/kept.onnx')
print(len(keep),'tokens',{f:round(os.path.getsize(f'{out}/{f}')/1e6,2) for f in('tokenizer.json','onnx/model_quantized.onnx')})
