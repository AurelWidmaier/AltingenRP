"""Liest Dachfarben, Baeume und Gras aus dem Luftbild und ergaenzt world.json."""
import json,random
import numpy as np
from PIL import Image,ImageDraw
random.seed(7)
w=json.load(open('game/data/world.json',encoding='utf8'));im=Image.open('game/data/ortho.jpg').convert('RGB');A=np.asarray(im).astype(float)
X0,Z0=w['meta']['x0'],w['meta']['z0']-920;WX=(w['meta']['nx']-1)*w['meta']['step'];SX,SZ=im.size[0]/WX,4096/920
px=lambda x,z:((x-X0)*SX,(z-Z0)*SZ)
block=Image.new('L',im.size,0);d=ImageDraw.Draw(block)
for b in w['buildings']:
    pts=[px(*q) for q in max(b['g'],key=len)];xs=[p[0] for p in pts];ys=[p[1] for p in pts]
    x0,y0,x1,y1=int(max(min(xs),0)),int(max(min(ys),0)),int(min(max(xs),im.size[0]-1))+1,int(min(max(ys),4095))+1
    m=Image.new('L',(x1-x0,y1-y0),0);ImageDraw.Draw(m).polygon([(a-x0,c-y0) for a,c in pts],fill=1);m=np.asarray(m)>0
    c=A[y0:y1,x0:x1][m]
    if len(c):
        l=c.sum(1);c=c[l>=np.percentile(l,45)];b['rc']=[int(v) for v in np.median(c,0)]
    for g in b['g']:d.polygon([px(*q) for q in g],fill=255,outline=255)
for r in w['roads']:
    if r['kind'] in('path','track'):continue
    d.line([px(p[0],p[2]) for p in r['p']],fill=255,width=int((r['w']+3)*SX))
for l in w['lines']:
    if l['k']=='railway' and l['v']=='rail':d.line([px(*p) for p in l['p']],fill=255,width=int(9*SX))
K=np.asarray(block)
R,G,B=A[...,0],A[...,1],A[...,2];lum=(R+G+B)/3
green=(G>R*1.03)&(G>B*1.06)&(K==0)
dark=green&(lum<80);
S=8;h=4096//S;hw=im.size[0]//S;dd=dark[:h*S,:hw*S].reshape(h,S,hw,S).mean((1,3))
trees=[];cand=[(dd[j,i],j,i) for j in range(h) for i in range(hw) if dd[j,i]>.72];random.shuffle(cand)
occ={}
for v,j,i in cand:
    x=X0+(i+.5)*S/SX;z=Z0+(j+.5)*S/SZ;r=random.uniform(1.6,3.3);k=(int(x//5),int(z//5))
    if any((x-a)**2+(z-c)**2<(1.45*(r+q))**2*.8 for di in(-1,0,1) for dj in(-1,0,1) for a,c,q in occ.get((k[0]+di,k[1]+dj),())):continue
    # Krone darf nicht in Haeusern stecken
    u,t=px(x,z);q=int(r*.6*SX);W=K[max(0,int(t)-q):int(t)+q,max(0,int(u)-q):int(u)+q]
    if W.size and (W>0).mean()>.06:continue
    occ.setdefault(k,[]).append((x,z,r));trees.append([round(x,1),round(z,1),round(r,2)])
grass=[]
ys,xs=np.nonzero(green&(lum>=60)&(G>R*1.05));sel=np.random.default_rng(3).choice(len(ys),min(len(ys),260000),replace=False)
main=np.array([[p[0],p[2]] for r in w['roads'] if r['name'] in('Schwedenstraße','Römerstraße','Mühlstraße','Magnusweg','Schulstraße') for p in r['p']])
xx=X0+xs[sel]/SX;zz=Z0+ys[sel]/SZ
near=np.zeros(len(xx),bool)
for p in main[::3]:near|=(xx-p[0])**2+(zz-p[1])**2<45**2
xx,zz=xx[near][:45000],zz[near][:45000]
np.stack([xx,zz],1).astype('<f4').tofile('game/data/grass.bin')
w['trees']=trees;json.dump(w,open('game/data/world.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print('trees',len(trees),'grass',len(xx))
