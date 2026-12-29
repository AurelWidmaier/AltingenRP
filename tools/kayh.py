"""Erweitert die Karte um Kayh und den Schönbuch: trägt Kacheln ein, lädt Luftbild, Flurstücke und Häuser (LGL-BW, dl-de/by-2-0)."""
import json,os,zipfile,urllib.request,concurrent.futures as cf
NEU=[(0,-4),(1,-3),(0,-5),(1,-4),(1,-5),(2,-3),(2,-4),(2,-5),(3,-4),(3,-5),(3,-6),(4,-4),(4,-5),(4,-6),(5,-4),(5,-5),(5,-6),(5,-7),(6,-5),(6,-6),(6,-7),(7,-6),(7,-7)]
def laden(u,f,n=9000):
    if os.path.exists(f) and os.path.getsize(f)>n:return 'da'
    for _ in range(3):
        try:
            r=urllib.request.urlopen(u,timeout=60).read()
            if len(r)>n:open(f,'wb').write(r);return 'ok'
            q=f'nur {len(r)} Bytes'
        except Exception as x:q=str(x)
    return q
P='https://owsproxy.lgl-bw.de/owsproxy/'
def hol(t):
    e,n=493000+t[0]*500,5378450-(t[1]+1)*500;b=f'{e},{n},{e+500},{n+500}'
    a=laden(P+f'ows/WMS_LGL-BW_ATKIS_DOP_20_C?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IMAGES_DOP_20_RGB&STYLES=&CRS=EPSG:25832&BBOX={b}&WIDTH=2000&HEIGHT=2000&FORMAT=image/jpeg',f'geodata/dop/{t[0]}_{t[1]}.jpg')
    c=laden(P+f'wfs/WFS_LGL-BW_ALKIS?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&SRSNAME=EPSG:25832&TYPENAMES=nora:v_al_flurstueck&BBOX={b},urn:ogc:def:crs:EPSG::25832',f'geodata/alkis/{t[0]}_{t[1]}.gml',800);return t,a,c
def haus(t):
    d=f'geodata/lgl/LoD2_{t[0]}_{t[1]}'
    if os.path.isdir(d) and os.listdir(d):return t,'da'
    f=d+'.zip';r=laden(f'https://opengeodata.lgl-bw.de/data/lod2/LoD2_32_{t[0]}_{t[1]}_2_bw.zip',f)
    if r in('ok','da'):os.makedirs(d,exist_ok=True);zipfile.ZipFile(f).extractall(d);os.remove(f)
    return t,r
with cf.ThreadPoolExecutor(6) as p:
    A=[p.submit(hol,t) for t in NEU]+[p.submit(haus,t) for t in((495,5380),(493,5382),(495,5382))]
    for a in A:print(*a.result(),flush=True)
K=sorted({tuple(t) for t in json.load(open('geodata/kacheln.json'))}|set(NEU));json.dump([list(t) for t in K],open('geodata/kacheln.json','w'));print(len(K),'Kacheln')
