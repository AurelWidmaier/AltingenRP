"""Flurstücksgrenzen (ALKIS-WFS, dl-de/by) für Dorf und Streckenkacheln -> geodata/alkis/*.gml"""
import json,math,os,urllib.request,concurrent.futures as cf,sys
sys.path.insert(0,'tools')
g=json.load(open('geodata/gleis.json'))['p'];T=set()
for (x0,y0),(x1,y1) in zip(g,g[1:]):
    k=max(1,int(math.dist((x0,y0),(x1,y1))/40))
    for i in range(k+1):
        x,y=x0+(x1-x0)*i/k-493000,5378450-(y0+(y1-y0)*i/k)
        for dx in(-260,0,260):
            for dz in(-260,0,260):T.add((math.floor((x+dx)/500),math.floor((y+dz)/500)))
T|={(i,j) for i in range(-1,2) for j in range(-1,1)}
T=sorted(T);json.dump(T,open('geodata/kacheln.json','w'));os.makedirs('geodata/alkis',exist_ok=True)
def hol(t):
    f=f'geodata/alkis/{t[0]}_{t[1]}.gml'
    if os.path.exists(f) and os.path.getsize(f)>800:return f'{t} da'
    e,n=493000+t[0]*500,5378450-(t[1]+1)*500;u=f'https://owsproxy.lgl-bw.de/owsproxy/wfs/WFS_LGL-BW_ALKIS?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&SRSNAME=EPSG:25832&TYPENAMES=nora:v_al_flurstueck&BBOX={e},{n},{e+500},{n+500},urn:ogc:def:crs:EPSG::25832'
    for _ in range(3):
        try:r=urllib.request.urlopen(u,timeout=40).read();open(f,'wb').write(r);return f'{t} {r.count(b"<wfs:member>")}'
        except Exception as x:q=x
    return f'{t} {q}'
def bild(t):
    f=f'geodata/dop/{t[0]}_{t[1]}.jpg'
    if os.path.exists(f) and os.path.getsize(f)>9000:return
    e,n=493000+t[0]*500,5378450-(t[1]+1)*500;u=f'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IMAGES_DOP_20_RGB&STYLES=&CRS=EPSG:25832&BBOX={e},{n},{e+500},{n+500}&WIDTH=2000&HEIGHT=2000&FORMAT=image/jpeg'
    for _ in range(3):
        try:open(f,'wb').write(urllib.request.urlopen(u,timeout=40).read());return
        except Exception as x:q=x
    return f'{t} {q}'
def weit(t): # Umland 2-km-Stücke, 1,5 m je Pixel
    f=f'geodata/dop/u_{t[0]}_{t[1]}.jpg'
    if os.path.exists(f):return
    e,n=487800+t[0]*1800,5383150-(t[1]+1)*1800;u=f'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IMAGES_DOP_20_RGB&STYLES=&CRS=EPSG:25832&BBOX={e},{n},{e+1800},{n+1800}&WIDTH=1200&HEIGHT=1200&FORMAT=image/jpeg'
    try:open(f,'wb').write(urllib.request.urlopen(u,timeout=60).read())
    except Exception as x:return f'u{t} {x}'
os.makedirs('geodata/dop',exist_ok=True)
with cf.ThreadPoolExecutor(8) as p:
    a=[p.submit(hol,t) for t in T];b=[p.submit(bild,t) for t in T]+[p.submit(weit,(i,j)) for i in range(6) for j in range(4)]
    print(len(T),[x.result() for x in a]);print([x.result() for x in b if x.result()])
