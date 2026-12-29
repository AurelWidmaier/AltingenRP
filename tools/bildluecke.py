"""Füllt weiße Lücken der Kachel-Luftbilder aus dem gröberen Umland-Bild (1,5 m je Pixel)."""
import json,os
import numpy as np
from PIL import Image
from scipy import ndimage as ni
for i,j in json.load(open('geodata/kacheln.json')):
    f=f'geodata/dop/{i}_{j}.jpg';im=Image.open(f).convert('RGB');A=np.asarray(im)
    m=ni.binary_opening(A[::4,::4].min(2)>250,iterations=6)
    if m.mean()<.03:continue
    e,n=493000+i*500,5378450-(j+1)*500;Z=Image.new('RGB',(334,334),(255,255,255))
    for a in range(12):
        for b in range(12):
            g=f'geodata/dop/u_{a}_{b}.jpg';x=(487800+a*1800-e)/1.5;y=(n+500-(5383150-b*1800))/1.5
            if os.path.exists(g) and -1200<x<334 and -1200<y<334:Z.paste(Image.open(g).convert('RGB'),(round(x),round(y)))
    B=np.asarray(Z.crop((0,0,333,333)).resize(im.size,Image.BICUBIC));M=ni.binary_dilation(m,iterations=8).repeat(4,0).repeat(4,1)
    C=A.copy();C[M]=B[M];Image.fromarray(C).save(f,quality=92);print(i,j,'Lücke',round(float(m.mean()),2),'danach weiß',round(float((C.min(2)>250).mean()),3))
