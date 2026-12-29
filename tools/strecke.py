"""Baut den Korridor der Ammertalbahn: Kacheln (500 m) mit Gelände, Häusern, Straßen, Bäumen, Büschen, Zäunen und Hecken,
dazu das grobe Umland. Quellen: LGL-BW (DGM1, DOM1, LoD2, DOP20, ALKIS), OpenStreetMap. Ausgabe: game/data/strecke/"""
import json,math,glob,re,os,sys,time,collections,xml.etree.ElementTree as ET,concurrent.futures as cf
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ni
sys.path.insert(0,'tools');from geo import *
Image.MAX_IMAGE_PIXELS=None
OUT='game/data/strecke';BASE=373.;X0,X1,Z0,Z1=-5200,5400,-4700,2300  # lokales System
EE,NN=OE+X0,ON-Z1;W,H=X1-X0,Z1-Z0
MAIN=(-440,980,-460,460);K=[tuple(t) for t in json.load(open('geodata/kacheln.json'))]
im=lambda x,z:MAIN[0]<=x<=MAIN[1] and MAIN[2]<=z<=MAIN[3]
KA=[t for t in K if not(MAIN[0]<=t[0]*500 and t[0]*500+500<=MAIN[1] and MAIN[2]<=t[1]*500 and t[1]*500+500<=MAIN[3])];KS=set(KA)
WALD={tuple(t) for t in K}-{tuple(t) for t in json.load(open('geodata/kacheln_vor_kayh.json'))}
kach=lambda x,z:(math.floor(x/500),math.floor(z/500))
L2=lambda lat,lon:(lambda u:(u[0]-OE,ON-u[1]))(utm(lat,lon))
t0=time.time();sag=lambda *a:print(f'{time.time()-t0:5.0f}s',*a,flush=True)
def mosaik(art):
    M=np.full((H,W),np.nan,np.float32)
    for f in glob.glob(f'geodata/raster/{art}_*.npy'):
        e,n=map(int,re.findall(r'_(\d+)_(\d+)\.npy',f)[0]);ox,oy=e*1000-EE,n*1000-NN
        a,b,c,d=max(ox,0),min(ox+1000,W),max(oy,0),min(oy+1000,H)
        if a<b and c<d:M[c:d,a:b]=np.load(f,mmap_mode='r')[c-oy:d-oy,a-ox:b-ox]
    return M
def hol(M,x,z):
    x=np.clip(np.asarray(x,float)-X0-.5,0,W-1.01);y=np.clip(Z1-np.asarray(z,float)-.5,0,H-1.01);i=x.astype(int);j=y.astype(int);u=x-i;v=y-j
    return (M[j,i]*(1-u)+M[j,i+1]*u)*(1-v)+(M[j+1,i]*(1-u)+M[j+1,i+1]*u)*v
def teile(p,d):
    o=[p[0]]
    for a,b in zip(p,p[1:]):
        k=max(1,math.ceil(math.dist(a,b)/d));o+=[(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k) for i in range(1,k+1)]
    return o
def brenne(D,num,den,best,p,z,hw,rand=4):
    for a,b,za,zb in zip(p,p[1:],z,z[1:]):
        R=hw+rand;x0,x1=int(min(a[0],b[0])-R-X0),int(max(a[0],b[0])+R-X0)+1;y0,y1=int(Z1-max(a[1],b[1])-R),int(Z1-min(a[1],b[1])+R)+1
        x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W),min(y1,H)
        if x0>=x1 or y0>=y1:continue
        X,Z=np.meshgrid(np.arange(x0,x1)+X0+.5,Z1-np.arange(y0,y1)-.5);dx,dz=b[0]-a[0],b[1]-a[1];L=dx*dx+dz*dz or 1
        t=np.clip(((X-a[0])*dx+(Z-a[1])*dz)/L,0,1);d=np.hypot(X-a[0]-t*dx,Z-a[1]-t*dz);w=np.clip(1-(d-hw)/rand,0,1);g=w**4+1e-9*(w>0);s=np.s_[y0:y1,x0:x1]
        num[s]+=g*(za+t*(zb-za));den[s]+=g;best[s]=np.maximum(best[s],w)
gml='{http://www.opengis.net/gml}';bl='{http://www.opengis.net/citygml/building/1.0}'
def rings(s):
    for pg in s.iter(gml+'Polygon'):
        pl=pg.find(f'{gml}exterior//{gml}posList');v=[float(x) for x in pl.text.split()] if pl is not None else [float(x) for q in pg.findall(f'{gml}exterior//{gml}pos') for x in q.text.split()]
        p=[(v[i],v[i+1],v[i+2]) for i in range(0,len(v),3)]
        if p and p[0]==p[-1]:p.pop()
        q=[]
        for a in p:
            if not q or math.dist(a,q[-1])>.02:q.append(a)
        if len(q)>2:yield q
def newell(p):
    n=np.zeros(3)
    for a,b in zip(p,p[1:]+p[:1]):n+=np.array([(a[1]-b[1])*(a[2]+b[2]),(a[2]-b[2])*(a[0]+b[0]),(a[0]-b[0])*(a[1]+b[1])])
    L=np.linalg.norm(n);return n/L if L>1e-6 else None
def overhang(p,shared):
    n=newell(p)
    if n is None:return p,[]
    if n[2]<0:p=p[::-1];n=-n
    P=[np.array(q) for q in p];c=len(P);D=[];O=[]
    for i in range(c):
        a,b=P[i],P[(i+1)%c];d=(b-a)/np.linalg.norm(b-a);o=np.cross(d,n);D.append(d);O.append((o,(.5 if abs(d[2])<.1 else .28) if not shared(p[i],p[(i+1)%c]) else 0.))
    Q=[]
    for i in range(c):
        d1,(o1,s1)=D[i-1],O[i-1];d2,(o2,s2)=D[i],O[i];det=float(np.dot(np.cross(d1,d2),n))
        if abs(det)<.15:v=(o1*s1+o2*s2)/2 if s1 and s2 else o1*0
        else:
            t=float(np.dot(np.cross(o2*s2-o1*s1,d2),n))/det;v=o1*s1+d1*t
            if np.linalg.norm(v)>1.2:v=v/np.linalg.norm(v)*1.2
        Q.append(tuple(P[i]+v))
    return Q,[i for i in range(c) if O[i][1]>0]
def lod2(f):
    """Eine GML-Datei: Häuser in Kacheln voll, übrige als einfache Dreiecke."""
    voll,fern=[],[];loc=lambda p:[round(p[0]-OE,2),round(p[2]-BASE,2),round(ON-p[1],2)]
    for _,o in ET.iterparse(f):
        if not o.tag.endswith('cityObjectMember'):continue
        g=[r for s in o.iter(bl+'GroundSurface') for r in rings(s)];fn=o.find(f'.//{bl}function');fn=(fn.text or '') if fn is not None else ''
        if g and not fn.startswith('53001'):
            big=max(g,key=len);cx=sum(q[0] for q in big)/len(big)-OE;cz=ON-sum(q[1] for q in big)/len(big)
            if X0+20<cx<X1-20 and Z0+20<cz<Z1-20 and not im(cx,cz):
                ws=[r for s in o.iter(bl+'WallSurface') for r in rings(s)];rs=[r for s in o.iter(bl+'RoofSurface') for r in rings(s)]
                if rs:
                    G=[[[round(q[0]-OE,2),round(ON-q[1],2)] for q in r] for r in g]
                    if kach(cx,cz) in KS:
                        key=lambda a:(round(a[0],1),round(a[1],1),round(a[2],1));cnt=collections.Counter(frozenset((key(a),key(b))) for r in rs for a,b in zip(r,r[1:]+r[:1]));roofs=[]
                        for r in rs:q,ed=overhang(r,lambda a,b:cnt[frozenset((key(a),key(b)))]>1);roofs.append([[loc(x) for x in q],ed])
                        voll.append(dict(a='',n='',t='',f=fn,c=[round(cx,2),round(cz,2)],y0=round(min(q[2] for r in g for q in r)-BASE,2),y1=round(max(q[2] for r in rs for q in r)-BASE,2),g=G,w=[[loc(x) for x in r] for r in ws],r=roofs))
                    else:fern.append((cx,cz,[[loc(x) for x in r] for r in rs],[[loc(x) for x in r] for r in ws if len(r)<9],G))
        o.clear()
    return voll,fern
WID=dict(primary=8,secondary=7,tertiary=6.6,unclassified=5.5,residential=5.2,living_street=4.5,service=3.6,track=2.8,footway=1.8,path=1.4,cycleway=2.2,pedestrian=4,steps=1.8)
def main():
    os.makedirs(OUT,exist_ok=True);D=mosaik('dgm1');O=mosaik('dom1');sag('Raster',D.shape,'Lücken',int(np.isnan(D).sum()),int(np.isnan(O).sum()))
    m=np.isnan(D)
    if m.any():D[m]=np.nanmin(D)
    O=np.where(np.isnan(O),D,O);ND=O-D;D-=BASE
    els=json.load(open('geodata/osm_bahn.json',encoding='utf8'))['elements']
    # ---- Streckengleis: Lage alle 5 m, Höhe geglättet
    g=json.load(open('geodata/gleis.json'));P=[(a-OE,ON-b) for a,b in g['p']];s=np.r_[0,np.cumsum([math.dist(a,b) for a,b in zip(P,P[1:])])];S=np.arange(0,s[-1],5.);TX=np.interp(S,s,[p[0] for p in P]);TZ=np.interp(S,s,[p[1] for p in P])
    TX,TZ=[ni.gaussian_filter1d(v,2.2,mode='nearest') for v in(TX,TZ)]
    TY=ni.gaussian_filter1d(ni.median_filter(hol(D,TX,TZ),15,mode='nearest'),7,mode='nearest');sag('Gleis',S[-1],'Steigung max ‰',round(float(np.abs(np.diff(TY)).max()/5*1000),1))
    # übrige Gleise
    rails=[]
    for e in els:
        if e['type']=='way' and e.get('tags',{}).get('railway')=='rail':
            p=teile([L2(q['lat'],q['lon']) for q in e['geometry']],5)
            if not any(kach(*q) in KS or im(*q) for q in p):continue
            A=np.array(p);d2=((A[:,None,0]-TX[None])**2+(A[:,None,1]-TZ[None])**2);k=d2.argmin(1);d=np.sqrt(d2.min(1));own=hol(D,A[:,0],A[:,1]);own=ni.gaussian_filter1d(ni.median_filter(own,min(9,len(own)),mode='nearest'),3,mode='nearest');w=np.clip((d-14)/20,0,1);y=TY[k]*(1-w)+own*w
            haupt=bool(np.median(d)<1.2 and d.max()<4);rails.append(dict(h=haupt,br=e['tags'].get('bridge') not in(None,'no'),p=[[round(float(a),2),round(float(h),2),round(float(b),2)] for (a,b),h in zip(p,y)]))
    sag('Gleise',len(rails),'davon Strecke',sum(r['h'] for r in rails))
    roads=[]
    for e in els:
        t=e.get('tags',{})
        if e['type']=='way' and t.get('highway') in WID and t.get('area')!='yes' and t.get('tunnel') in(None,'no') and t.get('indoor')!='yes':
            p=teile([L2(q['lat'],q['lon']) for q in e['geometry']],4);br=t.get('bridge') not in(None,'no');A=np.array(p);z=hol(D,A[:,0],A[:,1])
            if br:z=np.linspace(z[0],z[-1],len(z))
            elif len(z)>4:z=ni.gaussian_filter1d(z,1.2,mode='nearest')
            for i in range(0,len(p)-1,50):
                q=p[i:i+51];c=q[len(q)//2]
                if kach(*c) in KS and not im(*c):roads.append(dict(name=t.get('name',''),kind={'primary':'secondary','cycleway':'footway'}.get(t['highway'],t['highway']),w=WID[t['highway']],bridge=br,surface=t.get('surface',''),sidewalk=t.get('sidewalk') or ('both' if t.get('sidewalk:both') else 'no'),k=kach(*c),q=q,z=[float(v) for v in z[i:i+51]]))
    num=np.zeros_like(D);den=np.zeros_like(D);best=np.zeros_like(D)
    for r in roads:
        if not r['bridge'] and r['kind'] not in('path','footway','steps','track'):brenne(D,num,den,best,r['q'],r['z'],r['w']/2+(2.6 if r['sidewalk']!='no' else 1.4))
    for r in rails:
        if not r['br']:q=[(a[0],a[2]) for a in r['p']];brenne(D,num,den,best,q,[a[1]-.42 for a in r['p']],3.2,3.5)
    m=den>1e-9;D[m]=D[m]*(1-best[m])+num[m]/den[m]*best[m];del num,den,best;sag('Straßen',len(roads))
    # ---- Häuser
    F=[f for f in glob.glob('geodata/lgl/LoD2_*/**/LoD2_32_*_1_BW.gml',recursive=True)];F={os.path.basename(f):f for f in F}.values();voll,fern=[],[]
    with cf.ProcessPoolExecutor(4) as p:
        for a,b in p.map(lod2,sorted(F,key=os.path.getsize,reverse=True)):voll+=a;fern+=b
    sag('Häuser',len(voll),'fern',len(fern))
    haus=Image.new('L',(W,H),0);dr=ImageDraw.Draw(haus);w0=json.load(open('game/data/world.json',encoding='utf8'))
    for G in [b['g'] for b in voll]+[b[4] for b in fern]+[b['g'] for b in w0['buildings']]:
        for r in G:dr.polygon([(x-X0,Z1-z) for x,z in r],fill=1)
    haus=np.asarray(haus)>0;nah=ni.binary_dilation(haus,iterations=2)
    # ---- Umland: Luftbild und grobes Gelände, Wald als Kronendach
    U=Image.new('RGB',(7200,4800),(96,112,70))
    for f in glob.glob('geodata/dop/u_*.jpg'):
        i,j=map(int,re.findall(r'u_(\d+)_(\d+)',f)[0]);U.paste(Image.open(f).convert('RGB'),(i*1200,j*1200))
    U=U.crop((0,0,round(W/1.5),round(H/1.5)));U.save(OUT+'/umland.jpg',quality=80);UA=np.asarray(U).astype(np.float32)
    farbe=lambda x,z:UA[min(UA.shape[0]-1,max(0,int((z-Z0)/1.5))),min(UA.shape[1]-1,max(0,int((x-X0)/1.5)))]
    st=20;ux=np.arange(X0,X1+1,st);uz=np.arange(Z0,Z1+1,st);GX,GZ=np.meshgrid(ux,uz);hU=hol(D,GX,GZ)
    nm=np.where(haus,0,ND);nm=ni.uniform_filter(np.clip(nm,0,35),20)
    drin=np.zeros((len(uz),len(ux)),bool);nahe=np.zeros_like(drin)
    for (i,j) in KA:
        a=(GX>=i*500)&(GX<=i*500+500)&(GZ>=j*500)&(GZ<=j*500+500);nahe|=a
    nahe|=(GX>=MAIN[0])&(GX<=MAIN[1])&(GZ>=MAIN[2])&(GZ<=MAIN[3]);wald=hol(nm,GX,GZ);wald=np.where((wald>5)&~ni.binary_dilation(nahe,iterations=1),wald*.9,0);np.stack([hU+wald]).astype('<f4').tofile(OUT+'/umland.bin')
    # ferne Häuser: Dreiecke (x,y,z int16 in 1/4 m, Farbe rgb)
    pos,colr=[],[]
    def tri(r,c):
        n=newell(r)
        if n is None:return
        for i in range(1,len(r)-1):pos.extend(r[0]+r[i]+r[i+1]);colr.extend([c]*3)
    trk=np.c_[TX,TZ][::20];rnd=np.random.default_rng(5);putz=[(238,232,220),(228,214,190),(240,238,232),(224,206,186),(232,222,196),(214,214,208)];nf=0
    for cx,cz,rs,ws,G in fern:
        if np.hypot(trk[:,0]-cx,trk[:,1]-cz).min()>1500:continue
        nf+=1;c=farbe(cx,cz);c=tuple(int(min(255,v*1.02)) for v in c);w=putz[int(rnd.integers(6))]
        for r in rs:tri(r,c)
        for r in ws:tri(r,w)
    pos=np.array(pos,np.float32).reshape(-1,3);np.savez if 0 else None
    with open(OUT+'/fern.bin','wb') as f:f.write(np.uint32(len(pos)).tobytes());f.write((pos*4).round().astype('<i2').tobytes());f.write(np.array(colr,np.uint8).tobytes())
    sag('Umland, ferne Häuser',nf,len(pos)//3,'Dreiecke')
    # ---- Bäume: höchste Punkte im Oberflächenmodell
    veg=np.where(nah,0,ND);gl=ni.gaussian_filter(veg,.8);mx=(gl==ni.maximum_filter(gl,5))&(gl>3)
    ty,tx=np.nonzero(mx);X=tx+X0+.5;Z=Z1-ty-.5;hh=gl[ty,tx]*1.12;sag('Baumspitzen',len(X))
    trackd=lambda x,z:float(np.sqrt(((TX-x)**2+(TZ-z)**2).min()))
    # Pixel je Kachel fürs Grün
    dop={}
    def bild(t):
        if t not in dop:
            f=f'geodata/dop/{t[0]}_{t[1]}.jpg';dop[t]=np.asarray(Image.open(f).convert('RGB')).astype(np.int16) if os.path.exists(f) else None
        return dop[t]
    def gruen(x,z):
        A=bild(kach(x,z))
        if A is None:return 0,80
        px=int((x%500)*4)%2000;py=int((z%500)*4)%2000;c=A[max(0,py-3):py+4,max(0,px-3):px+4].reshape(-1,3).mean(0);return (2*c[1]-c[0]-c[2])/max(40.,c.sum())*3,c.mean()
    rr=[(r['q'],r['w']/2+.6,r['kind']) for r in roads]+[([(p[0],p[2]) for p in r['p']],r['w']/2+.6,r['kind']) for r in w0['roads']]
    strasse=Image.new('L',(W*2,H*2),0);ds=ImageDraw.Draw(strasse)
    for q,b,kd in rr:
        if kd not in('path','track'):ds.line([((x-X0)*2,(Z1-z)*2) for x,z in q],fill=1,width=max(2,round(b*4)))
    gleisb=Image.new('L',(W,H),0);dg=ImageDraw.Draw(gleisb)
    for r in rails:dg.line([(p[0]-X0,Z1-p[2]) for p in r['p']],fill=1,width=9)
    strasse=np.asarray(strasse)>0;gleisb=np.asarray(gleisb)>0
    aufs=lambda x,z:strasse[min(2*H-1,int((Z1-z)*2)),min(2*W-1,int((x-X0)*2))];aufg=lambda x,z:gleisb[int(Z1-z),int(x-X0)]
    B=collections.defaultdict(lambda:dict(buildings=[],roads=[],trees=[],busch=[],zaun=[]));ziel=lambda x,z:'main' if im(x,z) else kach(x,z)
    order=np.argsort(-hh);occ=collections.defaultdict(list);nb=0
    for i in order:
        x,z,h=float(X[i]),float(Z[i]),float(hh[i]);t=ziel(x,z)
        if t!='main' and t not in KS or h>38:continue
        R=min(4.6,max(1.1,h*.27));k=(int(x//6),int(z//6));eng=.62
        if t in WALD and h>12:R=min(5.6,h*.24);eng=.8 # Hochwald: weniger, dafür größere Bäume
        if any((x-a)**2+(z-c)**2<(eng*(R+q))**2 for di in((-2,-1,0,1,2) if eng>.7 else(-1,0,1)) for dj in((-2,-1,0,1,2) if eng>.7 else(-1,0,1)) for a,c,q in occ[(k[0]+di,k[1]+dj)]):continue
        if aufs(x,z) or aufg(x,z):continue
        gg,l=gruen(x,z)
        if gg<.03:continue
        occ[k].append((x,z,R));B[t]['trees'].append([round(x,1),round(z,1),round(R,2),0,round(h,1)]);nb+=1
    sag('Bäume',nb)
    # ---- Zäune und Hecken an echten Flurstücksgrenzen
    ns='{http://www.opengis.net/gml/3.2}';seen={};PZ=[]
    for f in glob.glob('geodata/alkis/*.gml'):
        for q in ET.parse(f).getroot().iter('{http://nora-prod.lgl.bwl.de/nora}v_al_flurstueck'):
            fid=q.find('{http://nora-prod.lgl.bwl.de/nora}flurstueckskennzeichen').text
            if fid in seen:continue
            seen[fid]=1
            for pl in q.iter(ns+'posList'):
                v=[float(a) for a in pl.text.split()];PZ.append((fid,[(v[i]-OE,ON-v[i+1]) for i in range(0,len(v)-1,2)]));break
    sag('Flurstücke',len(PZ))
    par=np.zeros((H,W),np.int32);pi=Image.fromarray(par);dp=ImageDraw.Draw(pi);wohn={}
    hz=Image.new('L',(W,H),0)
    for n,(fid,p) in enumerate(PZ,1):dp.polygon([(x-X0,Z1-z) for x,z in p],fill=n)
    par=np.asarray(pi);cnt=np.bincount(par[haus],minlength=len(PZ)+1);ges=np.bincount(par.ravel(),minlength=len(PZ)+1)
    bebaut=lambda n:n>0 and cnt[n]>45 and ges[n]<2600
    kanten={}
    for fid,p in PZ:
        for a,b in zip(p,p[1:]):
            k=frozenset(((round(a[0],1),round(a[1],1)),(round(b[0],1),round(b[1],1))))
            if len(k)==2:kanten[k]=(a,b)
    typn=collections.Counter();hg=ni.maximum_filter(np.where(haus,0,ND),3);PM=lambda x,z:int(par[min(H-1,max(0,int(Z1-z))),min(W-1,max(0,int(x-X0)))])
    dil=nah
    for a,b in kanten.values():
        L=math.dist(a,b);mx_,mz_=(a[0]+b[0])/2,(a[1]+b[1])/2;t=ziel(mx_,mz_)
        if L<1.2 or t!='main' and t not in KS:continue
        dx,dz=(b[0]-a[0])/L,(b[1]-a[1])/L;nx,nz=-dz,dx;l,r=PM(mx_+nx*1.2,mz_+nz*1.2),PM(mx_-nx*1.2,mz_-nz*1.2);bl_,br_=bebaut(l),bebaut(r)
        n=max(1,round(L/2));lauf=[];s0=(hash((l,r))&0xffff)/65536
        for i in range(n):
            f=(i+.5)/n;x,z=a[0]+dx*L*f,a[1]+dz*L*f;ix,iy=int(x-X0),int(Z1-z);h=float(hg[iy,ix]);ty_=None
            if not haus[iy,ix] and not(dil[iy,ix] and haus[max(0,iy-1):iy+2,max(0,ix-1):ix+2].sum()>2) and not aufs(x,z) and not aufg(x,z):
                g0,li=gruen(x,z)
                if g0>.035 and .75<h<3.4:ty_='hecke'
                elif bl_ or br_:
                    frei=(l if not bl_ else r) if bl_!=br_ else None # Straßenseite
                    if frei is not None:
                        sg=1 if bl_ else -1;gi,_=gruen(x+nx*sg*1.6,z+nz*sg*1.6)
                        if gi>.03 or 0.5<h<2.3:ty_=['latten','matte','mauer','matte','latten','draht'][int(s0*6)]
                    elif .9<h<2.4 and g0<.03:ty_=['sicht','mauer','sicht'][int(s0*3)]
                    elif s0<.72 and h<2.4:ty_=['draht','matte','latten','draht'][int(s0*5.5)%4]
            lauf.append((ty_,h))
        # kurze Lücken schließen, kurze Stücke weg
        i=0
        while i<n:
            j=i
            while j<n and lauf[j][0]==lauf[i][0]:j+=1
            ty_=lauf[i][0]
            if ty_ and (j-i>=2 or n<=2):
                hh_=float(np.median([q[1] for q in lauf[i:j]]));hh_=min(2.8,max(.9,hh_*1.05)) if ty_=='hecke' else dict(latten=1.05,matte=1.25,mauer=.75,draht=1.15,sicht=1.8)[ty_]
                p,q=[(a[0]+dx*L*v/n,a[1]+dz*L*v/n) for v in(i,j)];B[t]['zaun'].append([ty_,round(p[0],2),round(p[1],2),round(q[0],2),round(q[1],2),round(hh_,2)]);typn[ty_]+=math.dist(p,q)
            i=j
    sag('Zäune (m)',{k:round(v) for k,v in typn.items()})
    # ---- Büsche
    heck=Image.new('L',(W,H),0);dh=ImageDraw.Draw(heck)
    for t in B.values():
        for q in t['zaun']:dh.line([(q[1]-X0,Z1-q[2]),(q[3]-X0,Z1-q[4])],fill=1,width=3)
    heck=np.asarray(heck)>0;c=(veg>.9)&(veg<3.2)&~heck&~gleisb&~nah&(ni.maximum_filter(gl,3)<4.2);by,bx=np.nonzero(c);sel=np.random.default_rng(2).permutation(len(by));oc=set();nbu=0;zahl=collections.Counter()
    for i in sel:
        x,z=float(bx[i]+X0+.5),float(Z1-by[i]-.5);t=ziel(x,z);k=(int(x/1.7),int(z/1.7))
        if t!='main' and t not in KS or k in oc or zahl[t]>(1600 if t=='main' else 900) or aufs(x,z):continue
        if gruen(x,z)[0]<.045:continue
        oc.add(k);zahl[t]+=1;B[t]['busch'].append([round(x,1),round(z,1),round(float(veg[by[i],bx[i]]),1)]);nbu+=1
    sag('Büsche',nbu)
    for b in voll:
        A=bild(kach(*b['c']))
        if A is not None:
            px,py=int((b['c'][0]%500)*4),int((b['c'][1]%500)*4);c=A[max(0,py-10):py+10,max(0,px-10):px+10].reshape(-1,3);l=c.sum(1);c=c[l>=np.percentile(l,45)];b['rc']=[int(v) for v in np.median(c,0)]
        B[kach(*b['c'])]['buildings'].append(b)
    # Namen aus OSM an Häuser
    for e in els:
        t=e.get('tags',{})
        if t.get('building') and t.get('name') and e.get('geometry'):
            q=[L2(v['lat'],v['lon']) for v in e['geometry']];c=(sum(v[0] for v in q)/len(q),sum(v[1] for v in q)/len(q));k=B.get(kach(*c))
            if k and k['buildings']:
                b=min(k['buildings'],key=lambda b:math.dist(b['c'],c))
                if math.dist(b['c'],c)<14:b['n']=t['name'];b['t']=t['building']
    for r in roads:B[r['k']]['roads'].append({**{k:r[k] for k in('name','kind','w','bridge','surface','sidewalk')},'p':[[round(x,2),round(v,2),round(z,2)] for (x,z),v in zip(r['q'],r['z'])]})
    P2=[]
    for e in els:
        t=e.get('tags',{});q=[L2(v['lat'],v['lon']) for v in (e.get('geometry') or ([e] if 'lat' in e else [])) if v]
        if not q:continue
        c=q[len(q)//2]
        if im(*c) and t.get('railway')!='level_crossing' or not(kach(*c) in KS or im(*c)):continue
        k=t.get('railway') if t.get('railway') in('platform','level_crossing','signal','buffer_stop') else t.get('highway') if e['type']=='node' and t.get('highway') in('street_lamp','bus_stop','traffic_signals','crossing') else t.get('amenity') if t.get('amenity') in('bench','shelter','bicycle_parking','post_box','fountain','place_of_worship','school','bank','restaurant') else 'shop' if t.get('shop') else None
        if k:P2.append(dict(k=k,n=t.get('name',''),p=[[round(a,2),round(b,2)] for a,b in q]))
    # ---- Schreiben
    idx=[];HB=[]
    for (i,j) in KA:
        xs=np.arange(i*500,i*500+501,4);zs=np.arange(j*500,j*500+501,4);GX,GZ=np.meshgrid(xs,zs);HB.append(hol(D,GX,GZ).astype('<f4').tobytes())
        t=B[(i,j)];json.dump(t,open(f'{OUT}/k_{i}_{j}.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));idx.append([i,j])
        f=f'geodata/dop/{i}_{j}.jpg'
        if os.path.exists(f):Image.open(f).convert('RGB').resize((1250,1250),Image.LANCZOS).save(f'{OUT}/k_{i}_{j}.jpg',quality=80)
    open(OUT+'/hoehen.bin','wb').write(b''.join(HB));m=B['main'];json.dump(dict(trees=m['trees'],busch=m['busch'],zaun=m['zaun']),open('game/data/natur.json','w'),separators=(',',':'))
    stat=[]
    for n,ss in g['st']:k=min(len(S)-1,round(ss/5));stat.append(dict(name=n,s=round(ss,1),p=[round(float(TX[k]),1),round(float(TY[k]),2),round(float(TZ[k]),1)]))
    json.dump(dict(kacheln=idx,umland=dict(x0=X0,z0=Z0,step=st,nx=len(ux),nz=len(uz)),gleis=[[round(float(a),2),round(float(b),2),round(float(c),2)] for a,b,c in zip(TX,TY,TZ)],rails=rails,stationen=stat,punkte=P2),open(OUT+'/index.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    sag('fertig',len(KA),'Kacheln',{k:len(v['trees']) for k,v in list(B.items())[:4]},'main Zaun',len(m['zaun']),'Bäume',len(m['trees']),'Busch',len(m['busch']));print(stat);print(collections.Counter(p['k'] for p in P2))
if __name__=='__main__':main()
