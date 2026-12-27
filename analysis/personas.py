"""Blind judging by AI models given a persona. They are language models, not people.
python3 analysis/personas.py make <dir>   writes q1..q6.md (no key; options reordered for each judge)
python3 analysis/personas.py score <dir>  reads a1..a6.json ({"item": "A|B|C|none"})
Plan, fixed before any answer was read: all 150 items, all six judges reported. Share of items in which each arm's animal was
chosen, per judge, and by majority (4 or more of 6 on one option, otherwise "no agreement"). When two arms offer the same
animal both are credited. 95% interval of model minus words and model minus random on the mean over judges: 2,000 bootstraps over items."""
import json,random,sys,pathlib,collections
D=pathlib.Path(__file__).parent.parent/'data/judge';cmd,d=sys.argv[1],pathlib.Path(sys.argv[2]);I=json.load(open(D/'blind.items.json'))
def order(j,x):
    o=[p['o'] for p in x['options']];random.Random(f"{j}-{x['i']}").shuffle(o);return o
if cmd=='make':
    d.mkdir(parents=True,exist_ok=True)
    for j in range(1,7):
        J=I[:];random.Random(j).shuffle(J);t=''
        for x in J:
            s={p['o']:p['says'] for p in x['options']}
            t+=f"## Item {x['i']}\nMemory: {x['memory']}\n"+''.join(f"- {'ABC'[n]}: {s[o]}\n" for n,o in enumerate(order(j,x)))+'\n'
        (d/f'q{j}.md').write_text(t)
else:
    key={r['i']:r['arms'] for r in json.load(open(D/'blind.key.json'))};V={}
    for j in range(1,7):
        a=json.load(open(d/f'a{j}.json'));V[j]={}
        for x in I:
            v=a[str(x['i'])];o=order(j,x);assert v=='none' or v in 'ABC'[:len(o)],(j,x['i'],v);V[j][x['i']]=v if v=='none' else o['ABC'.index(v)]
    A=('model','words','random');n=len(I);sh=lambda f:{a:round(sum(f(x['i'])==key[x['i']][a] for x in I)/n,3) for a in A}
    for j in V:print('persona',j,sh(V[j].get),'none',round(sum(v=='none' for v in V[j].values())/n,3))
    def maj(i):
        c,k=collections.Counter(V[j][i] for j in V).most_common(1)[0];return c if k>=4 else 'no agreement'
    print('majority',sh(maj),'none',sum(maj(x['i'])=='none' for x in I)/n,'no agreement',sum(maj(x['i'])=='no agreement' for x in I)/n)
    m={a:[sum(V[j][x['i']]==key[x['i']][a] for j in V)/6 for x in I] for a in A};print('mean',{a:round(sum(m[a])/n,3) for a in A})
    for b in A[1:]:
        df=[p-q for p,q in zip(m['model'],m[b])];R=random.Random(1);s=sorted(sum(R.choices(df,k=n))/n for _ in range(2000));print('model -',b,round(sum(df)/n,3),[round(s[50],3),round(s[1949],3)])
    P=[(a,b) for a in V for b in V if a<b];print('pairwise agreement',round(sum(V[a][x['i']]==V[b][x['i']] for a,b in P for x in I)/n/len(P),3))
