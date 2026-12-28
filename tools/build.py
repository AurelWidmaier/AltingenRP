"""Baut aus amtlichen Daten + OSM die Spielwelt. Lokales System: x=Ost, y=hoch, z=-Nord, Meter."""
import json,math,glob,re,collections,xml.etree.ElementTree as ET
import numpy as np
E0,N0,E1,N1=492560,5377990,493980,5378910; OE,ON=493000,5378450
STEP=2
def utm(lat,lon):
    a=6378137.;f=1/298.257222101;k=.9996;e2=f*(2-f);ep=e2/(1-e2);p=math.radians(lat);l=math.radians(lon-9)
    N=a/math.sqrt(1-e2*math.sin(p)**2);T=math.tan(p)**2;C=ep*math.cos(p)**2;A=math.cos(p)*l
    M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*math.sin(4*p)-35*e2**3/3072*math.sin(6*p))
    return 500000+k*N*(A+(1-T+C)*A**3/6),k*(M+N*math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24))
# ---- Gelaende (1 m), Index [n][e], Zellmitte
W,H=E1-E0,N1-N0; dem=np.full((H,W),np.nan)
for f in glob.glob('geodata/lgl/dgm1_*/*/dgm1_32_49[23]_5378_1*.xyz'):
    a=np.loadtxt(f); e=np.floor(a[:,0]).astype(int)-E0;n=np.floor(a[:,1]).astype(int)-N0
    m=(e>=0)&(e<W)&(n>=0)&(n<H); dem[n[m],e[m]]=a[m,2]
print('dem nan',np.isnan(dem).sum(),'min/max',np.nanmin(dem),np.nanmax(dem))
# suedlicher Rand (<5378000) liegt ausserhalb der Kachel: Rand fortsetzen
for r in range(H-1,-1,-1):
    if np.isnan(dem[r]).any(): dem[r]=np.where(np.isnan(dem[r]),dem[min(r+1,H-1)],dem[r])
BASE=float(round(np.nanmin(dem),1))
def hz(e,n):
    x=min(max(e-E0-.5,0),W-1.001);y=min(max(n-N0-.5,0),H-1.001);i,j=int(x),int(y);u,v=x-i,y-j
    return float((dem[j,i]*(1-u)+dem[j,i+1]*u)*(1-v)+(dem[j+1,i]*(1-u)+dem[j+1,i+1]*u)*v)
# ---- OSM
els={}
for f in('geodata/osm.json','geodata/osm2.json','geodata/osm3.json'):
    for e in json.load(open(f,encoding='utf8'))['elements']: els[(e['type'],e['id'])]=e
els=list(els.values())
inb=lambda e,n,m=0:E0-m<=e<=E1+m and N0-m<=n<=N1+m
WID=dict(secondary=7,tertiary=6.6,unclassified=5.5,residential=5.2,living_street=4.5,service=3.6,track=2.8,footway=1.8,path=1.4,cycleway=2.2,pedestrian=4,steps=1.8)
roads=[]
for e in els:
    t=e.get('tags',{})
    if t.get('highway') in WID and e.get('geometry') and t.get('area')!='yes' and t.get('tunnel') in(None,'no'):
        p=[utm(q['lat'],q['lon']) for q in e['geometry']]
        if not any(inb(*q) for q in p):continue
        d=[p[0]]
        for a,b in zip(p,p[1:]):
            k=max(1,math.ceil(math.dist(a,b)/3)); d+=[(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k) for i in range(1,k+1)]
        z=[hz(*q) for q in d]; br=t.get('bridge') not in(None,'no')
        if br: z=[z[0]+(z[-1]-z[0])*i/(len(z)-1) for i in range(len(z))]
        elif len(z)>4:
            for _ in range(3): z=[z[0]]+[(z[i-1]+2*z[i]+z[i+1])/4 for i in range(1,len(z)-1)]+[z[-1]]
        roads.append(dict(name=t.get('name',''),kind=t['highway'],w=WID[t['highway']]+(2.5 if t.get('lanes')=='3' else 0),bridge=br,surface=t.get('surface',''),sidewalk=t.get('sidewalk') or ('both' if t.get('sidewalk:both') else 'no'),p=d,z=z))
# Strassen ins Gelaende einarbeiten
num=np.zeros_like(dem);den=np.zeros_like(dem);best=np.zeros_like(dem)
for r in roads:
    if r['bridge'] or r['kind'] in('path','footway','steps','track'):continue
    hw=r['w']/2+(1.8 if r['sidewalk']!='no' else .5)
    for (a,za),(b,zb) in zip(zip(r['p'],r['z']),zip(r['p'][1:],r['z'][1:])):
        R=hw+4;x0,x1=int(min(a[0],b[0])-R-E0),int(max(a[0],b[0])+R-E0)+1;y0,y1=int(min(a[1],b[1])-R-N0),int(max(a[1],b[1])+R-N0)+1
        x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W),min(y1,H)
        if x0>=x1 or y0>=y1:continue
        X,Y=np.meshgrid(np.arange(x0,x1)+E0+.5,np.arange(y0,y1)+N0+.5);dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy or 1
        t=np.clip(((X-a[0])*dx+(Y-a[1])*dy)/L,0,1);d=np.hypot(X-a[0]-t*dx,Y-a[1]-t*dy)
        w=np.clip(1-(d-hw-1)/3,0,1);g=w**4+1e-9*(w>0);s=np.s_[y0:y1,x0:x1]
        num[s]+=g*(za+t*(zb-za));den[s]+=g;best[s]=np.maximum(best[s],w)
m=den>0;dem[m]=dem[m]*(1-best[m])+num[m]/den[m]*best[m]
gx=np.arange(0,W+1,STEP);gy=np.arange(0,H+1,STEP)
grid=np.array([[hz(E0+x,N0+y)-BASE for x in gx] for y in gy],dtype='<f4')
grid.tofile('game/data/terrain.bin')
# ---- Gebaeude LoD2
gml='{http://www.opengis.net/gml}';bl='{http://www.opengis.net/citygml/building/1.0}'
def rings(s):
    for pg in s.iter(gml+'Polygon'):
        pl=pg.find(f'{gml}exterior//{gml}posList')
        if pl is None:
            v=[float(x) for q in pg.findall(f'{gml}exterior//{gml}pos') for x in q.text.split()]
        else: v=[float(x) for x in pl.text.split()]
        p=[(v[i],v[i+1],v[i+2]) for i in range(0,len(v),3)]
        if p and p[0]==p[-1]:p.pop()
        q=[]
        for a in p:
            if not q or math.dist(a,q[-1])>.02:q.append(a)
        if len(q)>2:yield q
def newell(p):
    n=np.zeros(3)
    for a,b in zip(p,p[1:]+p[:1]): n+=np.array([(a[1]-b[1])*(a[2]+b[2]),(a[2]-b[2])*(a[0]+b[0]),(a[0]-b[0])*(a[1]+b[1])])
    L=np.linalg.norm(n);return n/L if L>1e-6 else None
def overhang(p,shared):
    n=newell(p)
    if n is None:return p,[]
    if n[2]<0:p=p[::-1];n=-n
    P=[np.array(q) for q in p];c=len(P);D=[];O=[]
    for i in range(c):
        a,b=P[i],P[(i+1)%c];d=(b-a)/np.linalg.norm(b-a);o=np.cross(d,n)
        out=not shared(p[i],p[(i+1)%c]);lvl=abs(d[2])<.1
        D.append(d);O.append((o,(.5 if lvl else .28) if out else 0.))
    Q=[]
    for i in range(c):
        d1,(o1,s1)=D[i-1],O[i-1];d2,(o2,s2)=D[i],O[i];det=float(np.dot(np.cross(d1,d2),n))
        if abs(det)<.15: v=(o1*s1+o2*s2)/2 if s1 and s2 else o1*0
        else:
            # Schnitt der verschobenen Kanten
            t=float(np.dot(np.cross(o2*s2-o1*s1,d2),n))/det; v=o1*s1+d1*t
            if np.linalg.norm(v)>1.2:v=v/np.linalg.norm(v)*1.2
        Q.append(tuple(P[i]+v))
    return Q,[i for i in range(c) if O[i][1]>0]
addr=[];
def inside(x,y,P):
    r=False
    for (a,b),(c,d) in zip(P,P[1:]+P[:1]):
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:r=not r
    return r
for e in els:
    t=e.get('tags',{})
    if 'building' in t and e.get('geometry'):addr.append(([utm(q['lat'],q['lon']) for q in e['geometry']],t))
loc=lambda p:[round(p[0]-OE,2),round(p[2]-BASE,2),round(ON-p[1],2)]
B=[]
for f in glob.glob('geodata/lgl/LoD2_*/*/LoD2_32_49[23]_5378_1_BW.gml'):
    for _,o in ET.iterparse(f):
        if not o.tag.endswith('cityObjectMember'):continue
        g=[r for s in o.iter(bl+'GroundSurface') for r in rings(s)]
        fn=o.find(f'.//{bl}function')
        if g and not (fn is not None and (fn.text or '').startswith('53001')): # 53001 = Bruecken
            big=max(g,key=lambda r:abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip([(q[0]-OE,q[1]-ON) for q in r],[(q[0]-OE,q[1]-ON) for q in r[1:]+r[:1]]))))
            cx=sum(q[0] for q in big)/len(big);cy=sum(q[1] for q in big)/len(big)
            if inb(cx,cy,-6):
                ws=[r for s in o.iter(bl+'WallSurface') for r in rings(s)];rs=[r for s in o.iter(bl+'RoofSurface') for r in rings(s)]
                key=lambda a:(round(a[0],1),round(a[1],1),round(a[2],1));cnt=collections.Counter()
                for r in rs:
                    for a,b in zip(r,r[1:]+r[:1]):cnt[frozenset((key(a),key(b)))]+=1
                roofs=[]
                for r in rs:
                    q,ed=overhang(r,lambda a,b:cnt[frozenset((key(a),key(b)))]>1);roofs.append([[loc(x) for x in q],ed])
                t={}
                for P,tt in addr:
                    if inside(cx,cy,P):t=tt;break
                fn=o.find(f'.//{bl}function');zs=[q[2] for r in rs+ws for q in r]
                B.append(dict(a=(t.get('addr:street','')+' '+t.get('addr:housenumber','')).strip(),n=t.get('name',''),t=t.get('building',''),f=fn.text if fn is not None else '',c=[round(cx-OE,2),round(ON-cy,2)],y0=round(min(q[2] for r in g for q in r)-BASE,2),y1=round(max(zs)-BASE,2),g=[[[round(q[0]-OE,2),round(ON-q[1],2)] for q in r] for r in g],w=[[loc(x) for x in r] for r in ws],r=roofs))
        o.clear()
# Feuerwache: Neubau, fehlt im LoD2. Umriss aus Luftbild 2026, Hoehe geschaetzt
G=[[580.6,-89.3],[567.9,-69.7],[620.4,-25.6],[634.4,-47.3]];y=round(hz(OE+590,ON+60)-BASE,2);t=y+7
B.append(dict(a='Römerstraße 21',n='Rettungszentrum',t='fire_station',f='',c=[600.8,-58],y0=y,y1=t,rc=[90,90,92],g=[G],w=[[[a[0],y-.3,a[1]],[b[0],y-.3,b[1]],[b[0],t,b[1]],[a[0],t,a[1]]] for a,b in zip(G,G[1:]+G[:1])],r=[[[[p[0],t,p[1]] for p in G],[0,1,2,3]]]))
L2=lambda lat,lon:(lambda u:[round(u[0]-OE,2),round(ON-u[1],2)])(utm(lat,lon))
pts=[];lines=[]
for e in els:
    t=e.get('tags',{})
    if e['type']=='node':
        k=t.get('natural') or t.get('highway') or t.get('amenity') or t.get('shop')
        if k and inb(*utm(e['lat'],e['lon'])):pts.append(dict(k=k,n=t.get('name',''),p=L2(e['lat'],e['lon'])))
    elif e.get('geometry') and any(k in t for k in('railway','waterway','barrier','natural','landuse','leisure','amenity')) and 'building' not in t:
        if any(inb(*utm(q['lat'],q['lon'])) for q in e['geometry']):
            k=next(k for k in('railway','waterway','barrier','natural','landuse','leisure','amenity') if k in t)
            lines.append(dict(k=k,v=t[k],bridge=t.get('bridge') not in(None,'no'),layer=t.get('layer','0'),p=[L2(q['lat'],q['lon']) for q in e['geometry']]))
for r in roads:
    r['p']=[[round(p[0]-OE,2),round(z-BASE,2),round(ON-p[1],2)] for p,z in zip(r['p'],r['z'])];del r['z']
json.dump(dict(meta=dict(x0=E0-OE,z0=ON-N0,step=STEP,nx=len(gx),ny=len(gy),base=BASE),buildings=B,roads=roads,points=pts,lines=lines),open('game/data/world.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print('buildings',len(B),'mit Adresse',sum(bool(b['a']) for b in B),'roads',len(roads),'pts',collections.Counter(p['k'] for p in pts),'lines',collections.Counter(l['k']+':'+l['v'] for l in lines))
for b in B:
    if b['a'] in('Schwedenstraße 21','Schwedenstraße 28','Mühlstraße 13','Römerstraße 1') or 'Magnus' in b['n']:print(b['a'],b['n'],b['c'],b['y0'],b['y1'],len(b['w']),len(b['r']))
