import subprocess,sys;subprocess.run([sys.executable,'-m','pip','install','-q','onnx','onnxruntime','onnxscript','wordfreq'])
import json,re,hashlib,random,glob,os,time,copy,numpy as np,pandas as pd,torch,torch.nn as nn
from sklearn.metrics import f1_score,precision_recall_fscore_support as prf
from transformers import AutoTokenizer,AutoModel,get_cosine_schedule_with_warmup
FINAL=os.environ.get('FINAL','0')=='1'
K=['shy','affectionate','playful','calm','clever','loyal','sociable'];D='cuda';t0=time.time()
def seed(s):random.seed(s);np.random.seed(s);torch.manual_seed(s)
find=lambda n:'/content/in/'+n.split('/')[-1]
rd=lambda n:[json.loads(l) for l in open(find(n))];Y=lambda L:np.array([[k in y for k in K] for y in L],float)
h=lambda s:hashlib.sha1(s.encode()).hexdigest()[:16];fold=lambda r:int(hashlib.md5(r.encode()).hexdigest(),16)%10
# sentences come from the competition file; our label files hold only hashes, never listing text
T={};pool=[]
for r in pd.read_csv(find('petfinder-adoption-prediction/train/train.csv')).itertuples():
    if isinstance(r.Description,str):
        for s in re.split(r'(?<=[.!?。！？])\s*|\n+',r.Description):
            s=s.strip()
            if 7<len(s)<220:
                T.setdefault(h(s),s)
                if fold(r.RescuerID)>=3 and not re.search(r'\d{5,}|@|http',s):pool.append(s)
own=rd('owner_train.jsonl');lt=rd('listing_train_labels.jsonl');le=rd('listing_test_labels.jsonl');dev=rd('owner_dev.jsonl');fin=rd('owner_final.jsonl') if FINAL else []
lt=[r for r in lt if r['h'] in T];print('listing labels found',len(lt),sum(r['h'] in T for r in le),'of',len(le))
Xtr=[r['t'] for r in own]+[T[r['h']] for r in lt];Ytr=Y([r['y'] for r in own]+[r['y'] for r in lt])
ev={'listing sentences (real people)':([T[r['h']] for r in le],Y([r['a'] for r in le])),'owner memories, dev':([r['t'] for r in dev],Y([r['y'] for r in dev]))}
if FINAL:ev['owner memories, sealed']=([r['t'] for r in fin],Y([r['y'] for r in fin]))
YB=Y([r['b'] for r in le]);print('second labeller vs first, macro F1',round(f1_score(ev['listing sentences (real people)'][1],YB,average='macro'),3))
RX=[r'\bshy|timid|scared|skittish|takut|怕',r'affection|cuddl|manja|\bhug|\blap\b|loving|黏',r'playful|\bactive|naughty|curious|nakal|\bplay|玩',r'\bcalm|gentle|quiet|tame|lembut|jinak|安静|乖',r'smart|clever|intelligent|obedien|pandai|bijak|聪明',r'loyal|guard|protect|alert|jaga|忠',r'friendly|good with|gets? along|sociable|mesra|友善']
kw=lambda X:np.array([[bool(re.search(r,x.lower())) for r in RX] for x in X],float)
res={}
def report(name,pred):
    for e,(X,y) in ev.items():
        p=pred(X);n=y.sum(1)==0;P,R,_,_=prf(y,p,average='micro',zero_division=0);rng=np.random.default_rng(0)
        bs=[f1_score(y[i],p[i],average='macro',zero_division=0) for i in (rng.integers(0,len(y),len(y)) for _ in range(300))]
        res.setdefault(name,{})[e]=dict(macro=f1_score(y,p,average='macro',zero_division=0),lo=np.percentile(bs,2.5),hi=np.percentile(bs,97.5),P=P,R=R,false_on_none=float((p[n].sum(1)>0).mean()),per=dict(zip(K,prf(y,p,average=None,zero_division=0)[2].round(2).tolist())))
        r=res[name][e];print(f"{name:26s}| {e:32s}| F1 {r['macro']:.3f} [{r['lo']:.2f},{r['hi']:.2f}] P {P:.2f} R {R:.2f} trait on none {r['false_on_none']:.2f} {r['per']}",flush=True)
sp=lambda t:[x.strip() for x in re.split(r'(?<=[.!?。！？])\s*|\n+',t) if len(x.strip())>3][:12] or [t]
def reading(f,X):
    A=[];B=[];ix=[0]
    for q in map(sp,X):
        A+=q;B+=[' '.join(q[max(0,i-1):i+2]) for i in range(len(q))];ix.append(len(A))
    p=(f(A)+f(B))/2;return np.stack([p[a:b].max(0) for a,b in zip(ix,ix[1:])])
UP=.2 # added to every threshold: on the owner development set this kept F1 and cut false traits
report('keywords',kw)
class Net(nn.Module):
    def __init__(s,enc):super().__init__();s.e=enc;s.d=nn.Dropout(.1);s.o=nn.Linear(enc.config.hidden_size,7)
    def forward(s,input_ids,attention_mask):
        x=s.e(input_ids=input_ids,attention_mask=attention_mask).last_hidden_state;m=attention_mask.unsqueeze(-1).to(x.dtype);return s.o(s.d((x*m).sum(1)/m.sum(1).clamp(min=1)))
def fit(net,tok,X,Yt,ep,lr,w=None,bs=32,sd=0):
    seed(sd);net.to(D).train();w=np.ones(len(X)) if w is None else w
    head=[p for n,p in net.named_parameters() if n.startswith('o.')];body=[p for n,p in net.named_parameters() if not n.startswith('o.')]
    op=torch.optim.AdamW([dict(params=body,lr=lr),dict(params=head,lr=lr*15)],weight_decay=.01);N=ep*(len(X)//bs+1);sc=get_cosine_schedule_with_warmup(op,N//10,N);g=torch.amp.GradScaler()
    for e in range(ep):
        P=np.random.permutation(len(X))
        for i in range(0,len(P),bs):
            j=P[i:i+bs];b=tok([X[k] for k in j],padding=True,truncation=True,max_length=96,return_tensors='pt').to(D)
            with torch.amp.autocast('cuda',dtype=torch.float16):l=(nn.functional.binary_cross_entropy_with_logits(net(b['input_ids'],b['attention_mask']).float(),torch.tensor(Yt[j],device=D).float(),reduction='none').mean(1)*torch.tensor(w[j],device=D)).mean()
            op.zero_grad();g.scale(l).backward();g.unscale_(op);nn.utils.clip_grad_norm_(net.parameters(),1.);g.step(op);g.update();sc.step()
    return net.eval()
@torch.no_grad()
def prob(net,tok,X,bs=256):
    o=np.argsort([len(x) for x in X]);r=np.zeros((len(X),7))
    for i in range(0,len(X),bs):
        j=o[i:i+bs];b=tok([X[k] for k in j],padding=True,truncation=True,max_length=96,return_tensors='pt').to(D)
        with torch.amp.autocast('cuda',dtype=torch.float16):r[j]=net(b['input_ids'],b['attention_mask']).float().sigmoid().cpu()
    return r
# teacher: 3 seeds; thresholds chosen on out-of-fold training predictions, never on a test set
TN='intfloat/multilingual-e5-base';tt=AutoTokenizer.from_pretrained(TN)
def teacher(X,Yt,sd):return fit(Net(AutoModel.from_pretrained(TN)),tt,X,Yt,5,3e-5,sd=sd)
rng=np.random.default_rng(1);fo=rng.integers(0,3,len(Xtr));oof=np.zeros_like(Ytr)
for f in range(3):
    a=np.where(fo!=f)[0];b=np.where(fo==f)[0];m=teacher([Xtr[i] for i in a],Ytr[a],f);oof[b]=prob(m,tt,[Xtr[i] for i in b]);del m;torch.cuda.empty_cache()
def best(p,y):return np.array([max(np.arange(.2,.85,.05),key=lambda t:f1_score(y[:,j],p[:,j]>t)) for j in range(7)])
th=best(oof,Ytr);print('teacher oof F1',round(f1_score(Ytr,oof>th,average='macro'),3),'th',th.round(2),f'{time.time()-t0:.0f}s')
ms=[teacher(Xtr,Ytr,10+s) for s in range(3)];tp=lambda X:np.mean([prob(m,tt,X) for m in ms],0);report('teacher (3 x e5-base)',lambda X:(reading(tp,X)>np.minimum(th+UP,.92)).astype(float))
# unlabelled listing sentences from training rescuers, soft-labelled by the teacher; keep all likely traits and some plain ones
pool=list(dict.fromkeys(pool));seed(2);random.shuffle(pool);pool=pool[:60000];q=tp(pool);hot=q.max(1)>.3;keep=np.where(hot)[0].tolist()+np.where(~hot)[0][:int(hot.sum()*.8)].tolist();Xp=[pool[i] for i in keep];Yp=q[keep];print('pseudo',len(Xp),'hot',int(hot.sum()),f'{time.time()-t0:.0f}s')
Yg=.5*Ytr+.5*np.where(np.ones_like(Ytr),tp(Xtr),0) # gold softened by the teacher
import pickle;pickle.dump(dict(Xp=Xp,Yp=Yp,Yg=Yg,Xtr=Xtr,Ytr=Ytr,fo=fo,th=th),open('/content/soft.pkl','wb'));[torch.save(m.state_dict(),f'/content/teacher{i}.pt') for i,m in enumerate(ms)]
del ms;torch.cuda.empty_cache()
SN='sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'
# vocabulary: tokens that everyday English, Malay and Chinese, the listings and the training text really use, then the most common others
from wordfreq import top_n_list
from transformers import PreTrainedTokenizerFast
ft=AutoTokenizer.from_pretrained(SN);tj=json.loads(ft.backend_tokenizer.to_str());V=tj['model']['vocab'];NV=37500
ok=re.compile(r"^[▁\x20-\x7e\u4e00-\u9fff\u3001\u3002\uff01\uff0c\uff1f\uff1a\uff1b“”‘’…]+$")
from collections import Counter
use=Counter(i for t in Xtr*3+Xp for i in ft(t,add_special_tokens=False)['input_ids'])
wd=[w for l,n in(('en',20000),('ms',12000),('zh',9000)) for w in top_n_list(l,n)];wd+=[w.capitalize() for w in top_n_list('en',8000)+top_n_list('ms',4000)]
use.update({i for w in wd for i in ft(w,add_special_tokens=False)['input_ids']})
sp_ids={a['id'] for a in tj['added_tokens']};rank=[i for i,_ in use.most_common() if ok.match(V[i][0])]+[i for i,(w,_) in enumerate(V) if ok.match(w)]
keep=sorted(sp_ids|set(list(dict.fromkeys(rank))[:NV]));new={o:k for k,o in enumerate(keep)};print('vocab',len(keep),'used',len(use),flush=True)
tj['model']['vocab']=[V[i] if i<len(V) else ['<mask>',0.0] for i in keep];tj['model']['unk_id']=new[tj['model']['unk_id']]
for a in tj['added_tokens']:a['id']=new[a['id']]
for x in (tj.get('post_processor') or {}).get('special_tokens',{}).values():x['ids']=[new[i] for i in x['ids']]
tj['truncation']=None;tj['padding']=None;os.makedirs('out/tok',exist_ok=True);json.dump(tj,open('out/tok/tokenizer.json','w'),ensure_ascii=False,separators=(',',':'))
st=PreTrainedTokenizerFast(tokenizer_file='out/tok/tokenizer.json',pad_token='<pad>',unk_token='<unk>',cls_token='<s>',sep_token='</s>',bos_token='<s>',eos_token='</s>',mask_token='<mask>',model_max_length=512)
print(st.tokenize('He waited at the gate. She was shy.'),new[1])
def student(layers,sd=0):
    e=AutoModel.from_pretrained(SN);e.encoder.layer=nn.ModuleList([e.encoder.layer[i] for i in layers]);e.config.num_hidden_layers=len(layers)
    W=e.embeddings.word_embeddings.weight.data[keep].clone();e.embeddings.word_embeddings=nn.Embedding.from_pretrained(W,freeze=False,padding_idx=new[1]);e.config.vocab_size=len(keep);e.config.pad_token_id=new[1]
    if hasattr(e.embeddings,'padding_idx'):e.embeddings.padding_idx=new[1]
    return Net(e)
os.makedirs('out',exist_ok=True)
for name,ly in {'student 6 layers':[0,2,4,6,8,10]}.items():
    fo2=fo;oo=np.zeros_like(Ytr)
    X=Xp+Xtr*5;Yy=np.r_[Yp,np.tile(Yg,(5,1))]
    m=fit(student(ly),st,X,Yy,4,8e-5,bs=64)
    # threshold on held-in gold is optimistic, so refit once without a third of it
    a=np.where(fo!=0)[0];b=np.where(fo==0)[0];m2=fit(student(ly),st,Xp+[Xtr[i] for i in a]*5,np.r_[Yp,np.tile(Yg[a],(5,1))],4,8e-5,bs=64);ths=best(prob(m2,st,[Xtr[i] for i in b]),Ytr[b]);del m2
    report(name,lambda X:(reading(lambda Z:prob(m,st,Z),X)>np.minimum(ths+UP,.92)).astype(float));torch.save(m.state_dict(),f'out/{name.split()[1]}.pt');json.dump(dict(layers=ly,th=np.minimum(ths+UP,.92).tolist(),K=K),open(f'out/{name.split()[1]}.json','w'));print(name,f'{time.time()-t0:.0f}s',flush=True)
json.dump(res,open('out/results.json','w'),indent=1,default=float)
