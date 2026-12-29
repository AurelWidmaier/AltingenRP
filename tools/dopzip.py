"""Schneidet Kachel-Luftbilder aus den Direktdownloads der LGL (dl-de/by-2-0), falls der Kartendienst leere Bilder liefert. Aufruf: python tools/dopzip.py 3,1 4,1 ..."""
import sys,os,glob,zipfile,urllib.request
import concurrent.futures as cf
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
T=[tuple(map(int,a.split(','))) for a in sys.argv[1:]]
def zp(b):
    d=f'geodata/lgl/dop_{b[0]}_{b[1]}'
    if not(os.path.isdir(d) and os.listdir(d)):
        os.makedirs(d,exist_ok=True);f=d+'.zip';urllib.request.urlretrieve(f'https://opengeodata.lgl-bw.de/data/dop20/dop20rgb_32_{b[0]}_{b[1]}_2_bw.zip',f);zipfile.ZipFile(f).extractall(d);os.remove(f)
    return d
ecke=lambda t:(493000+t[0]*500,5378450-(t[1]+1)*500)
Q={((e//1000-1)//2*2+1,(y//1000)//2*2) for t in T for e,n in[ecke(t)] for y in(n,n+499)}
with cf.ThreadPoolExecutor(2) as p:list(p.map(zp,Q))
auf={}
def tif(e,n):
    if (e,n) not in auf:
        f=glob.glob(f'geodata/lgl/dop_*/**/dop20rgb_32_{e}_{n}_1_bw*.tif',recursive=True);auf[e,n]=Image.open(f[0]).convert('RGB') if f else None
    return auf[e,n]
for t in T:
    e,n=ecke(t);Z=Image.new('RGB',(2500,2500))
    for N in{n//1000,(n+499)//1000}:
        im=tif(e//1000,N)
        if im:s=im.width/1000;q=im if s==5 else im.resize((5000,5000));Z.paste(q,(-(e-e//1000*1000)*5,-((N+1)*1000-(n+500))*5))
        else:print('fehlt',e//1000,N)
    Z.resize((2000,2000),Image.LANCZOS).save(f'geodata/dop/{t[0]}_{t[1]}.jpg',quality=92);print(*t,'ok')
