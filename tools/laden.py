"""Lädt LGL-Kacheln (2 km) entlang des Gleises: DGM1, DOM1, LoD2."""
import json,math,os,urllib.request,zipfile,concurrent.futures as cf
g=json.load(open('geodata/gleis.json'))['p'];T=set()
for (x0,y0),(x1,y1) in zip(g,g[1:]):
    k=max(1,int(math.dist((x0,y0),(x1,y1))/50))
    for i in range(k+1):
        x,y=x0+(x1-x0)*i/k,y0+(y1-y0)*i/k
        for dx in(-500,0,500):
            for dy in(-500,0,500):
                e=int((x+dx)//1000);n=int((y+dy)//1000);T.add((e if e%2 else e-1,n if n%2==0 else n-1))
print(len(T),sorted(T))
def hol(a):
    art,e,n=a;z=f'{art}_32_{e}_{n}_2_bw';d=f'geodata/lgl/{art}_{e}_{n}'
    if os.path.isdir(d) and os.listdir(d):return z,'da'
    f=d+'.zip'
    try:
        urllib.request.urlretrieve(f'https://opengeodata.lgl-bw.de/data/{dict(LoD2="lod2",dgm1="dgm",dom1="dom1")[art]}/{z}.zip',f)
        os.makedirs(d,exist_ok=True);zipfile.ZipFile(f).extractall(d);os.remove(f);return z,'ok'
    except Exception as x:return z,str(x)
with cf.ThreadPoolExecutor(4) as p:
    for r in p.map(hol,[(a,*t) for t in sorted(T) for a in('dgm1','dom1','LoD2')]):print(*r)
