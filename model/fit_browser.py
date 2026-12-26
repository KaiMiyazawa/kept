# ブラウザと同じ埋め込み(transformers.js, q8)で学習し、重みを書き出す
import json,sys,numpy as np
from sklearn.linear_model import LogisticRegression as L
from sklearn.model_selection import cross_val_predict
from sklearn.metrics import f1_score,precision_recall_fscore_support as F
K=['shy','affectionate','playful','calm','clever','loyal','sociable'];E,M,O=sys.argv[1:4]
rd=lambda n:[json.loads(l) for l in open(f'{M}/{n}.jsonl')];B=lambda R:np.array([[k in r['y'] for k in K] for r in R]).astype(int)
X,XT=[np.array(json.load(open(f'{E}/{n}.json'))) for n in('syn_train','owner_test')];Y,Z=B(rd('syn_train')),B(rd('owner_test'));W=[];P=np.zeros_like(Z)
for j,k in enumerate(K):
    c=L(C=10,class_weight='balanced',max_iter=3000);p=cross_val_predict(c,X,Y[:,j],cv=5,method='predict_proba')[:,1]
    t=float(max(np.arange(.2,.9,.05),key=lambda t:f1_score(Y[:,j],p>t)));c.fit(X,Y[:,j]);P[:,j]=c.predict_proba(XT)[:,1]>t
    W.append(dict(k=k,t=round(t,2),b=round(float(c.intercept_[0]),4),w=[round(float(v),3) for v in c.coef_[0]]))
json.dump(W,open(O,'w'),separators=(',',':'));print('macroF1',round(float(f1_score(Z,P,average='macro')),3),'P/R',[round(v,2) for v in F(Z,P,average='micro')[:2]],'none ok',(P[Z.sum(1)==0].sum(1)==0).mean().round(2))
