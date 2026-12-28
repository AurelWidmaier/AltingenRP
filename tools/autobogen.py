import sys
from PIL import Image,ImageDraw
v,z,*N=sys.argv[1:]; B=Image.new('RGB',(1920,600*((len(N)+1)//2)))
for i,n in enumerate(N): m=Image.open(f'{v}_{n}.jpg').resize((960,600)); ImageDraw.Draw(m).text((6,6),n,fill=(255,0,0)); B.paste(m,(i%2*960,i//2*600))
B.save(z,quality=86)
