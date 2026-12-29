"""Prüft die Luftbilder aller Kacheln auf leere (weiße) Antworten des Kartendienstes und lädt sie sanft nach."""
import json,os,time,urllib.request,concurrent.futures as cf
from io import BytesIO
import numpy as np
from PIL import Image
def weiss(b):
    a=np.asarray(Image.open(BytesIO(b)).convert('RGB').resize((200,200)));return float((a.min(2)>247).mean())
def holen(e,n,s,px):
    u=f'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IMAGES_DOP_20_RGB&STYLES=&CRS=EPSG:25832&BBOX={e},{n},{e+s},{n+s}&WIDTH={px}&HEIGHT={px}&FORMAT=image/jpeg'
    return urllib.request.urlopen(u,timeout=30).read()
def eins(t):
    f=f'geodata/dop/{t[0]}_{t[1]}.jpg';w=weiss(open(f,'rb').read())
    if w<.3:return None
    e,n=493000+t[0]*500,5378450-(t[1]+1)*500
    for v in range(3):
        try:
            b=holen(e,n,500,2000);x=weiss(b)
            if x<.3:open(f,'wb').write(b);return t,'neu geladen'
        except Exception as q:x=str(q)[:80]
        time.sleep(1.5)
    return t,'weiterhin leer',x
if __name__=='__main__':
    K=json.load(open('geodata/kacheln.json'))
    with cf.ThreadPoolExecutor(3) as p:R=[r for r in p.map(eins,K) if r]
    print(len(K),'geprüft');[print(*r) for r in R]
