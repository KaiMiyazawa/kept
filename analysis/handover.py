"""How many animals could one page carry in a year? Uses only the public speed classes, so it gives a range, not a forecast.
Classes: 0 same day, 1 within 7 days, 2 within 30, 3 within 90, 4 not adopted after 100 days (still waiting)."""
import sys,glob,numpy as np,pandas as pd
d=pd.read_csv(sys.argv[1]);rng=np.random.default_rng(0);LO,HI=np.array([0,1,8,31]),np.array([0,7,30,90])
p=d.AdoptionSpeed.value_counts(normalize=True).sort_index().values;print('class shares',dict(enumerate(p.round(3))))
def run(months,tail,n=20000):
    out=[]
    for _ in range(n):
        t=0;home=0
        while t<months*30.4:
            c=rng.choice(5,p=p);w=rng.uniform(LO[c],HI[c]) if c<4 else 100+rng.exponential(tail)
            t+=max(w,1);home+=t<months*30.4
        out.append(home)
    return np.percentile(out,[10,50,90]).astype(int),np.mean(out).round(1)
for tail in(60,180,365):print(f'class 4 waits 100 + {tail} days on average: homes per funded year p10/50/90, mean',*run(12,tail,4000))
