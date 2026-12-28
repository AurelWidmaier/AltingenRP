# python bogen.py ziel.jpg name... -> Kontrollbogen aus geodata/r13/n_*.jpg
import sys
from PIL import Image, ImageDraw
n=sys.argv[2:]; W,H=940,615; B=Image.new('RGB',(W*2,H*((len(n)+1)//2)))
for i,k in enumerate(n):
    m=Image.open(f'geodata/r13/n_{k}.jpg').resize((W,H)); ImageDraw.Draw(m).text((8,6),k,fill=(255,0,0)); B.paste(m,(i%2*W,i//2*H))
B.save(sys.argv[1],quality=85)
