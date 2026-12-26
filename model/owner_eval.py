import json,re,sys,numpy as np
from collections import Counter
from sklearn.feature_extraction.text import TfidfVectorizer as V
from sklearn.linear_model import LogisticRegression as L
from sklearn.model_selection import cross_val_predict
from sklearn.metrics import f1_score,precision_recall_fscore_support as F
from fastembed import TextEmbedding
K=['shy','affectionate','playful','calm','clever','loyal','sociable']
rd=lambda f:[json.loads(l) for l in open(f)]
B=lambda R:np.array([[k in r['y'] for k in K] for r in R]).astype(int)
S=rd('lab/syn_train.jsonl');T=rd('lab/owner_test.jsonl');Y=B(S);Z=B(T);la=np.array([r['l'] for r in T])
R=[r'\bshy|timid|scared|skittish|takut|怕',r'affection|cuddl|manja|\bhug|\blap\b|loving|黏',r'playful|\bactive|naughty|curious|nakal|\bplay|玩',r'\bcalm|gentle|quiet|tame|lembut|jinak|安静|乖',r'smart|clever|intelligent|obedien|pandai|bijak|聪明',r'loyal|guard|protect|alert|jaga|忠',r'friendly|good with|gets? along|sociable|mesra|友善']
kw=np.array([[bool(re.search(r,t['t'].lower())) for r in R] for t in T]).astype(int)
def fit(X,XT,C):
    P=np.zeros_like(Z)
    for j in range(7):
        c=L(C=C,class_weight='balanced',max_iter=3000);p=cross_val_predict(c,X,Y[:,j],cv=5,method='predict_proba')[:,1]
        th=max(np.arange(.2,.9,.05),key=lambda t:f1_score(Y[:,j],p>t)); P[:,j]=c.fit(X,Y[:,j]).predict_proba(XT)[:,1]>th
    return P
v=V(analyzer='char_wb',ngram_range=(2,5),min_df=2,sublinear_tf=True);X=v.fit_transform([s['t'] for s in S])
out={'keyword':kw,'char tf-idf':fit(X,v.transform([t['t'] for t in T]),10)}
for name in ['sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2']+sys.argv[1:]:
    e=TextEmbedding(name);q='query: ' if 'e5' in name else ''
    enc=lambda A:(lambda a:a/np.linalg.norm(a,axis=1,keepdims=True))(np.array(list(e.embed([q+a['t'] for a in A]))))
    out[name.split('/')[-1][:28]]=fit(enc(S),enc(T),10)
rng=np.random.default_rng(0);ix=[rng.integers(0,200,200) for _ in range(500)];f=lambda a,b,m='macro':f1_score(a,b,average=m,zero_division=0)
base=kw
for k,p in out.items():
    b=[f(Z[i],p[i]) for i in ix];d=[f(Z[i],p[i])-f(Z[i],base[i]) for i in ix];n=Z.sum(1)==0
    pr=F(Z,p,average='micro',zero_division=0)
    print(f"{k:29s} macroF1 {f(Z,p):.3f} [{np.percentile(b,2.5):.2f},{np.percentile(b,97.5):.2f}] vs kw [{np.percentile(d,2.5):+.2f},{np.percentile(d,97.5):+.2f}] P {pr[0]:.2f} R {pr[1]:.2f} none-ok {(p[n].sum(1)==0).mean():.2f}",{l:round(f(Z[la==l],p[la==l]),2) for l in ['en','ms','zh']})
    print('    ',dict(zip(K,F(Z,p,average=None,zero_division=0)[2].round(2).tolist())))
