from PIL import Image;import glob,json,re,os
Image.MAX_IMAGE_PIXELS=None
E0,N0,E1,N1=492560,5377990,493980,5378910
W=Image.new('RGB',((E1-E0)*5,(N1-N0)*5),(96,112,70))
for f in glob.glob('geodata/lgl/dop_*/**/*32_49[23]_5378_1*.tif',recursive=True):
    e=int(re.search(r'32_(49\d)_5378',os.path.basename(f))[1])*1000;im=Image.open(f)
    c=im.crop(((max(E0,e)-e)*5,(5379000-N1)*5,(min(E1,e+1000)-e)*5,5000)).convert('RGB');W.paste(c,((max(E0,e)-E0)*5,0))
W.resize((6268,4096),Image.LANCZOS).save('game/data/ortho.jpg',quality=86)
def cut(x,z,r,n):
    px=((x+493000-E0)*5,(N1-(5378450-z))*5);W.crop([int(v) for v in(px[0]-r*5,px[1]-r*5,px[0]+r*5,px[1]+r*5)]).resize((900,900)).save(n)
cut(-120,215,75,'geodata/sheets/mitte.jpg');cut(249,-300,60,'geodata/sheets/bahnhof.jpg')
