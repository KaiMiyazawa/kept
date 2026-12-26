import json,re,numpy as np,pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer as V
from sklearn.linear_model import LogisticRegression as L
from sklearn.model_selection import cross_val_predict,GroupKFold
from sklearn.metrics import precision_recall_fscore_support as F,f1_score
from fastembed import TextEmbedding
K=['shy','affectionate','playful','calm','clever','loyal','sociable']
rd=lambda f:{r['i']:r['y'] for r in map(json.loads,open(f))}
y={};[y.update(rd(f'lab/y{b}.jsonl')) for b in range(4)]; y2=rd('lab/y4.jsonl')
m=pd.read_json('lab/meta.json'); B=lambda ys:np.array([[k in a for k in K] for a in ys]).astype(int)
Y=B([y[i] for i in m.i]); tr=(m.s=='train').values; te=~tr
A1=B([y[i] for i in y2]);A2=B(list(y2.values())); po=(A1==A2).mean(0);pe=A1.mean(0)*A2.mean(0)+(1-A1.mean(0))*(1-A2.mean(0))
print('kappa between two labellers',dict(zip(K,((po-pe)/(1-pe)).round(2))))
R=[r'\bshy|timid|scared|skittish|takut|怕',r'affection|cuddl|manja|\bhug|\blap\b|loving|黏',r'playful|\bactive|naughty|curious|nakal|\bplay|玩',r'\bcalm|gentle|quiet|tame|lembut|jinak|安静|乖',r'smart|clever|intelligent|obedien|pandai|bijak|聪明',r'loyal|guard|protect|alert|jaga|忠',r'friendly|good with|gets? along|sociable|mesra|友善']
kw=lambda T:np.array([[bool(re.search(r,t.lower())) for r in R] for t in T]).astype(int)
O=[json.loads(l) for l in open('owner.jsonl')];ot=[o['t'] for o in O];OY=B([o['y'] for o in O])
v=V(analyzer='char_wb',ngram_range=(2,5),min_df=2,sublinear_tf=True); XA=v.fit_transform(m.t[tr]); 
e=TextEmbedding('sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2')
enc=lambda T:(lambda a:a/np.linalg.norm(a,axis=1,keepdims=True))(np.array(list(e.embed(list(T)))))
# long listings: embed sentences, keep max over sentences at scoring time
sp=lambda t:[s for s in re.split(r'(?<=[.!?。！])\s*|\n',t) if len(s.strip())>5][:14] or [t]
def bag(T):
    S=[sp(t) for t in T];E=enc([s for x in S for s in x]);i=np.r_[0,np.cumsum([len(x) for x in S])]
    return np.array([np.r_[E[a:b].mean(0),E[a:b].max(0)] for a,b in zip(i,i[1:])])
ED=bag(m.t);EO=bag(ot); g=m.RescuerID[tr].values
def fit(X,XT,XO,C):
    P=np.zeros((te.sum(),7));Q=np.zeros((len(ot),7))
    for j in range(7):
        c=L(C=C,class_weight='balanced',max_iter=3000); p=cross_val_predict(c,X,Y[tr][:,j],groups=g,cv=GroupKFold(5),method='predict_proba')[:,1]
        th=max(np.arange(.2,.85,.05),key=lambda t:f1_score(Y[tr][:,j],p>t,zero_division=0)); c.fit(X,Y[tr][:,j]); P[:,j]=c.predict_proba(XT)[:,1]>th;Q[:,j]=c.predict_proba(XO)[:,1]>th
    return P,Q
res={'keyword':(kw(m.t[te]),kw(ot)),'char tf-idf':fit(XA,v.transform(m.t[te]),v.transform(ot),10),'multilingual emb':fit(ED[tr],ED[te],EO,3)}
rng=np.random.default_rng(0);n=te.sum();ix=[rng.integers(0,n,n) for _ in range(400)];T=Y[te]
for k,(a,b) in res.items():
    f=lambda t,p,av='macro':f1_score(t,p,average=av,zero_division=0); bs=[f(T[i],a[i]) for i in ix]
    print(f"{k:18s} listing macro-F1 {f(T,a):.3f} [{np.percentile(bs,2.5):.3f},{np.percentile(bs,97.5):.3f}] micro {f(T,a,'micro'):.3f} | owner text macro {f(OY,b):.3f} micro {f(OY,b,'micro'):.3f} empty-ok {((b.sum(1)==0)&(OY.sum(1)==0)).sum()}/{(OY.sum(1)==0).sum()}")
    print('   per trait',dict(zip(K,F(T,a,average=None,zero_division=0)[2].round(2))))
print('support',dict(zip(K,T.sum(0))))
np.save('emb.npy',ED)
