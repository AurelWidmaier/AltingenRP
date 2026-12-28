"""Ergänzt Höhenkacheln fürs Umland. Höhen landen als 1-m-Raster in geodata/raster/*.npy (parallel)."""
import os,glob,re,zipfile,urllib.request,concurrent.futures as cf,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
def hol(a):
    art,e,n=a;z=f'{art}_32_{e}_{n}_2_bw';d=f'geodata/lgl/{art}_{e}_{n}'
    if os.path.isdir(d) and os.listdir(d):return
    f=d+'.zip';urllib.request.urlretrieve(f'https://opengeodata.lgl-bw.de/data/{dict(dgm1="dgm",dom1="dom1")[art]}/{z}.zip',f);os.makedirs(d,exist_ok=True);zipfile.ZipFile(f).extractall(d);os.remove(f)
def rast(a):
    art,f=a;e,n=map(int,re.search(r'32_(\d+)_(\d+)_1',os.path.basename(f)).groups());o=f'geodata/raster/{art}_{e}_{n}.npy'
    if os.path.exists(o):return
    if f.endswith('.xyz'):
        v=np.fromfile(f,sep=' ',dtype=np.float32) if False else np.fromstring(open(f).read(),sep=' ').reshape(-1,3);r=np.full((1000,1000),np.nan,np.float32)
        r[np.floor(v[:,1]).astype(int)-n*1000,np.floor(v[:,0]).astype(int)-e*1000]=v[:,2]
    else: r=np.asarray(Image.open(f)).astype(np.float32)[::-1]
    np.save(o,r)
if __name__=='__main__':
    os.makedirs('geodata/raster',exist_ok=True)
    J=[(a,e,n) for e in range(487,499,2) for n in range(5376,5384,2) for a in('dgm1','dom1')]
    with cf.ThreadPoolExecutor(8) as p:
        for a,r in zip(J,[p.submit(hol,j) for j in J]):
            if r.exception():print(a,r.exception())
    F=[(a,f) for a in('dgm1','dom1') for f in glob.glob(f'geodata/lgl/{a}_4*_5*/**/*_1_bw_*',recursive=True) if f.endswith(('.xyz','.tif'))]
    with cf.ProcessPoolExecutor(min(6,os.cpu_count()-2)) as p:list(p.map(rast,F))
    R=glob.glob('geodata/raster/*.npy');print(len(F),len(R));q=np.load(R[0]);print(q.shape,np.isnan(q).sum(),q.min(),q.max())
