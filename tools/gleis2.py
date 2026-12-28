"""Führt den Zugweg in Herrenberg auf das Stumpfgleis 102 und in Entringen 170 m weiter, setzt Halte an die Bahnsteigmitten."""
import json,math,heapq
F='game/data/strecke/index.json';d=json.load(open(F,encoding='utf8'));G=d.get('gleis_alt') or d['gleis'];d['gleis_alt']=G
N={};key=lambda p:(round(p[0],1),round(p[2],1))
for r in d['rails']:
    for a,b in zip(r['p'],r['p'][1:]):
        for u,v in((a,b),(b,a)):N.setdefault(key(u),(u,[]))[1].append(key(v))
def such(start,ziel,verboten=()):
    s=min(N,key=lambda k:math.dist(k,start));D={(s,None):0};H=[(0,s,None,None)];V={}
    while H:
        c,k,p,vor=heapq.heappop(H)
        if (k,p) in V:continue
        V[(k,p)]=vor
        if ziel(k):
            o=[];q=(k,p)
            while q:o.append(N[q[0]][0]);q=V[q]
            return o[::-1]
        for n in set(N[k][1]):
            if n==p:continue
            if p:
                a=(k[0]-p[0],k[1]-p[1]);b=(n[0]-k[0],n[1]-k[1]);L=math.hypot(*a)*math.hypot(*b)
                if L and (a[0]*b[0]+a[1]*b[1])/L<.8:continue
            heapq.heappush(H,(c+math.dist(k,n),n,k,(k,p)))
near=lambda P,k:min(math.dist((g[0],g[2]),k) for g in P)
ab=next(i for i,g in enumerate(G) if i*5>900)
for bs in ((-3170.96,-3829.73),(-3175.57,-3836.29)):
    a=such(bs,lambda k:math.dist(k,(G[ab][0],G[ab][2]))<6);print(bs,len(a) if a else None,a and round(sum(math.dist(p,q) for p,q in zip(a,a[1:])))) 
    if a:break
en=G[-12];e=such((en[0],en[2]),lambda k:math.dist(k,(4321,970))<8);print('Ende',len(e) if e else None)
# Richtung: nur wenn der Weg nicht zurückläuft
P=a+[g for i,g in enumerate(G) if i>ab+1 and i<len(G)-12]+(e or G[-12:])
# gleichmäßig 5 m, glätten
import numpy as np;from scipy import ndimage as ni
Q=np.array([p for i,p in enumerate(P) if i==0 or math.dist(p,P[i-1])>.3]);s=np.r_[0,np.cumsum(np.hypot(np.diff(Q[:,0]),np.diff(Q[:,2])))];S=np.arange(0,s[-1],5.);T=np.stack([ni.gaussian_filter1d(np.interp(S,s,Q[:,i]),2 if i!=1 else 8,mode='nearest') for i in range(3)],1)
w=np.diff(T[:,[0,2]],axis=0);h=np.unwrap(np.arctan2(w[:,0],w[:,1]));print('Länge',S[-1],'engster Bogen m',round(5/np.abs(np.diff(h)).max()),'Steigung max',round(np.abs(np.diff(T[:,1])).max()/5*1000,1))
d['gleis']=[[round(float(v),2) for v in t] for t in T]
def offs(p):i=int(np.hypot(T[:,0]-p[0],T[:,2]-p[1]).argmin());j=min(len(T)-2,max(0,i));v=T[j+1]-T[j];L=math.hypot(v[0],v[2]);return i*5,round(((p[0]-T[i][0])*-v[2]+(p[1]-T[i][2])*v[0])/L,2)
for p in d['punkte']:
    if p['k']=='platform':
        o=[offs(q) for q in p['p']];print(p['n'],'s',min(q[0] for q in o),max(q[0] for q in o),'Abstand',min(q[1] for q in o),max(q[1] for q in o))
for st,c in zip(d['stationen'],[(-3234,-3802),(-2761,-2890.5),(-1715,-2042),(275,-317),(4258.5,745)]):
    st['s']=offs(c)[0];st['seite']=1 if offs(c)[1]>0 else -1;t=T[st['s']//5];st['p']=[round(float(v),2) for v in t];print(st)
json.dump(d,open(F,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
