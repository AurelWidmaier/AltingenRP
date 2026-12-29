"""Straßennetz von Altingen bis in den Schönbuch als Graph für Navi, Verfolger und Rennen: game/data/netz.json"""
import json,sys,math
sys.path.insert(0,'tools')
from geo import *
els=[]
import os
for f in('geodata/osm_bahn.json','geodata/osm.json'):
    if os.path.exists(f):els+=json.load(open(f,encoding='utf8'))['elements']
ART={'tertiary':1,'secondary':1,'primary':1,'residential':1.25,'living_street':1.5,'unclassified':1.1,'service':1.8,'track':2.2}
L2=lambda la,lo:(lambda u:(u[0]-OE,ON-u[1]))(utm(la,lo))
N={};K=[];E={};seen=set()
def kn(p):
    k=(round(p[0]*2),round(p[1]*2))
    if k not in N:N[k]=len(K);K.append([round(p[0],1),round(p[1],1)])
    return N[k]
ways=[];cnt={}
for e in els:
    t=e.get('tags',{});h=t.get('highway')
    if e.get('type')!='way' or h not in ART or e['id'] in seen or t.get('access') in('private','no') and h=='service':continue
    seen.add(e['id']);P=[L2(q['lat'],q['lon']) for q in e.get('geometry',[])]
    P=[p for p in P]
    if not any(-460<x<4300 and -3600<z<2300 for x,z in P):continue
    ways.append((h,P))
    for p in P:k=(round(p[0]*2),round(p[1]*2));cnt[k]=cnt.get(k,0)+1
def dp(P,e):
    if len(P)<3:return P
    (ax,az),(bx,bz)=P[0],P[-1];l=math.hypot(bx-ax,bz-az) or 1;d=[abs((bx-ax)*(az-z)-(ax-x)*(bz-az))/l if l>1 else math.hypot(x-ax,z-az) for x,z in P];i=max(range(len(P)),key=d.__getitem__)
    return dp(P[:i+1],e)[:-1]+dp(P[i:],e) if d[i]>e else [P[0],P[-1]]
for h,P in ways:
    s=[P[0]]
    for i,p in enumerate(P[1:],1):
        s.append(p)
        if i==len(P)-1 or cnt[(round(p[0]*2),round(p[1]*2))]>1:
            q=[kn(a) for a in dp(s,.8)]
            for a,b in zip(q,q[1:]):
                if a!=b:E[(min(a,b),max(a,b))]=ART[h]
            s=[p]
# größter zusammenhängender Teil
G={}
for a,b in E:G.setdefault(a,[]).append(b);G.setdefault(b,[]).append(a)
best=set();rest=set(G)
while rest:
    c={rest.pop()};st=list(c)
    while st:
        for b in G[st.pop()]:
            if b not in c:c.add(b);st.append(b)
    rest-=c
    if len(c)>len(best):best=c
M={a:i for i,a in enumerate(sorted(best))}
json.dump({'k':[K[a] for a in sorted(best)],'e':[[M[a],M[b],w] for (a,b),w in E.items() if a in M]},open('game/data/netz.json','w'),separators=(',',':'))
print(len(M),'Knoten',len(E),'Kanten von',len(K),os.path.getsize('game/data/netz.json')//1024,'kB')
for n,x,z in[('Dorfplatz',-126,201),('Kayh',1290,-1960),('Sattel',2500,-2330),('Steighau',3641,-2422)]:print(n,min(math.hypot(K[a][0]-x,K[a][1]-z) for a in best))
