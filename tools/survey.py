import json,math,collections,urllib.request
els=json.load(open('geodata/osm.json',encoding='utf8'))['elements']
def c(e):
    g=e.get('geometry') or ([e] if 'lat' in e else [])
    return (round(sum(p['lat'] for p in g)/len(g),6),round(sum(p['lon'] for p in g)/len(g),6)) if g else None
print('buildings',sum('building' in e.get('tags',{}) for e in els))
for e in els:
    t=e.get('tags',{})
    if 'shop' in t or t.get('amenity') in('place_of_worship','restaurant','pub','cafe','townhall','school','fire_station','bank','fountain'):
        print(e['type'],e['id'],c(e),{k:v for k,v in t.items() if k in('name','shop','amenity','addr:street','addr:housenumber','building')})
st=collections.defaultdict(lambda:[0,None,None])
for e in els:
    t=e.get('tags',{})
    if 'highway' in t and 'name' in t and 'geometry' in e:
        g=e['geometry'];L=sum(math.hypot((a['lat']-b['lat'])*111200,(a['lon']-b['lon'])*73600) for a,b in zip(g,g[1:]))
        s=st[t['name']];s[0]+=L;s[1]=t['highway'];s[2]=c(e)
for n,s in sorted(st.items(),key=lambda x:-x[1][0])[:45]:print(n,round(s[0]),s[1],s[2])
feats=[];url='https://api.panoramax.xyz/api/search?bbox=8.885,48.550,8.910,48.568&limit=1000'
r=json.load(urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'altingen-map-prototype/0.1'}),timeout=90))
feats=r['features'];json.dump(r,open('geodata/panoramax.json','w'))
print('PHOTOS',len(feats),[l for l in r.get('links',[])])
col=collections.defaultdict(list)
for f in feats:col[f['collection']].append(f)
for k,v in col.items():
    p=v[0]['properties'];xs=[f['geometry']['coordinates'] for f in v]
    print(k,len(v),p.get('datetime'),p.get('license'),p.get('pers:interior_orientation'),'lon',min(x[0] for x in xs),max(x[0] for x in xs),'lat',min(x[1] for x in xs),max(x[1] for x in xs))
