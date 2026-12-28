"""Setzt das Streckengleis der Ammertalbahn (Herrenberg bis Entringen) aus OSM-Stücken zusammen: kürzester Weg im Gleisnetz."""
import json,heapq,math,collections,sys
sys.path.insert(0,'tools');from geo import *
E=json.load(open('geodata/osm_bahn.json',encoding='utf8'))['elements']
G=collections.defaultdict(list);P={}
for e in E:
    t=e.get('tags',{})
    if e['type']=='way' and t.get('railway')=='rail':
        pen=1 if t.get('ref')=='4633' else 3
        q=[utm(g['lat'],g['lon']) for g in e['geometry']]
        for n,p in zip(e['nodes'],q):P[n]=p
        for a,b in zip(e['nodes'],e['nodes'][1:]):
            d=math.dist(P[a],P[b])*pen;G[a].append((b,d));G[b].append((a,d))
near=lambda lat,lon:min(P,key=lambda n:math.dist(P[n],utm(lat,lon)))
def weg(a,b):
    D={a:0};V={};H=[(0,a)]
    while H:
        d,n=heapq.heappop(H)
        if n==b:break
        if d>D[n]:continue
        for m,w in G[n]:
            if d+w<D.get(m,1e18):D[m]=d+w;V[m]=n;heapq.heappush(H,(d+w,m))
    r=[b]
    while r[-1]!=a:r.append(V[r[-1]])
    return r[::-1]
if __name__=='__main__':
    # Herrenberg Gleis 102 ... Entringen; Endpunkte etwas hinter den Bahnsteigen
    st=[('Herrenberg',48.594059,8.8629217),('Zwerchweg',48.5850708,8.8676047),('Gültstein',48.5774463,8.8818522),('Altingen',48.5621011,8.9086775),('Entringen',48.5524025,8.9629336)]
    # nur Knoten im zusammenhängenden Netz ab Gültstein
    s0=near(48.5774463,8.8818522);seen={s0};Q=[s0]
    while Q:
        for m,_ in G[Q.pop()]:
            if m not in seen:seen.add(m);Q.append(m)
    print('Netz',len(seen),'von',len(P))
    ids=[min(seen,key=lambda n:math.dist(P[n],utm(a,b))) for _,a,b in st]
    r=[]
    for a,b in zip(ids,ids[1:]):r+=weg(a,b)[(1 if r else 0):]
    L=[P[n] for n in r];s=[0]
    for a,b in zip(L,L[1:]):s.append(s[-1]+math.dist(a,b))
    print(len(L),'Länge',s[-1]);[print(n,round(s[r.index(i)]),P[i]) for (n,_,_),i in zip(st,ids)]
    json.dump(dict(p=L,st=[(n,s[r.index(i)]) for (n,_,_),i in zip(st,ids)]),open('geodata/gleis.json','w'))
    for (n,a,b),i in zip(st,ids):
        print('\n==',n)
        for e in E:
            t=e.get('tags',{})
            g=e.get('geometry') or ([e] if 'lat' in e else [])
            if not g:continue
            c=utm(g[0]['lat'],g[0]['lon']);d=math.dist(c,utm(a,b))
            if d<260 and (t.get('railway') in('platform','platform_edge','level_crossing','signal_box','buffer_stop') or t.get('building')=='train_station' or t.get('public_transport')=='platform' or t.get('amenity') in('shelter',) or 'bridge' in t or 'tunnel' in t):print(e['type'],round(d),{k:v for k,v in t.items() if k in('railway','name','ref','building','height','bridge','tunnel','highway','amenity','covered','surface','length','public_transport')},[tuple(round(v) for v in (utm(q['lat'],q['lon'])[0]-OE,ON-utm(q['lat'],q['lon'])[1])) for q in g][:8])
