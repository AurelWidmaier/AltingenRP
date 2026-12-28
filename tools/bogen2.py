# python tools/bogen2.py ziel.jpg name… : Fotos aus geodata/sheets/f_<name>.jpg zu einem Bogen
import sys
from PIL import Image,ImageDraw
z,*N=sys.argv[1:]; B=Image.new('RGB',(1920,540*((len(N)+1)//2)))
for i,n in enumerate(N):
    try: m=Image.open(f'geodata/sheets/f_{n}.jpg').resize((960,540)); ImageDraw.Draw(m).text((6,6),n,fill=(255,0,0)); B.paste(m,(i%2*960,i//2*540))
    except Exception as e: print(e)
B.save('geodata/sheets/'+z,quality=87)
