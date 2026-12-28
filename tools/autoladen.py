# Lädt die ausgewählten CC-BY-Automodelle nach geodata/autos/roh/<name>/m.glb und listet Aufbau (Knoten, Materialien, Dreiecke)
import json,gzip,urllib.request,concurrent.futures as cf,os,struct
A='geodata/autos/'; P=json.load(gzip.open(A+'pfade.json.gz')); O=json.load(open(A+'suche.json',encoding='utf8'))
W=dict(mustang='c3be292e50774be98bac9de749579d80',mustang67='e06683c225c24937bb0dab09a17840da',aventador='784e4656aca649cca55d6b18740a19b2',urus='32964087f5d24c3e90482724ddfc2fef',focus='9a4b0859a3484e2ebfbc9eb54537b5eb',ranger='7dcc4fb472ab4e7eb8ae19ad036e2bf9',rs6='5cd2957f114742729290f1f499d2f60d',golf='8171332b39be45e896a7fdf3c3e66354',porsche='78d5c47ab2554c2592b7e499179a0792',bulli='4e19f98e9e804a309ddd81e8b235ab88',kombi='c14f271c9d414b8e8d25e7cec3bb44f5',eklasse='9b70707fd2304f578175158564719c5d')
def f(a):
    n,u=a; z=A+'roh/'+n; os.makedirs(z,exist_ok=True); z+='/m.glb'
    if not os.path.exists(z):
        d=urllib.request.urlopen(urllib.request.Request('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+P[u],headers={'User-Agent':'Mozilla/5.0'}),timeout=50).read(); open(z,'wb').write(d)
    return n
if __name__=='__main__':
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(f,W.items()))
    for n,u in W.items():
        d=open(A+'roh/'+n+'/m.glb','rb').read(); l=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+l]); ac=j['accessors']
        T={}
        for m in j['meshes']:
            for p in m['primitives']: k=p.get('material',-1); T[k]=T.get(k,0)+ac[p['indices']]['count']//3
        print('##',n,ascii(O[u]['n']),O[u]['u'],O[u]['l'],round(len(d)/1e6,1),'MB',sum(T.values())//1000,'k Dreiecke',len(j['nodes']),'Knoten',len(j.get('images',[])),'Bilder',j.get('extensionsUsed'))
        print('  Mat:',', '.join(f"{j['materials'][k].get('name') if k>=0 else '-'}:{v}" for k,v in sorted(T.items(),key=lambda a:-a[1])[:26]))
        print('  Knoten:',', '.join(ascii(x.get('name','?'))[1:26] for x in j['nodes'] if 'mesh' in x)[:420])
