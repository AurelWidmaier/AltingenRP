import glob,os;from PIL import Image
for f in glob.glob('geodata/rb/a/*/*_color.png'):
    w=os.path.basename(os.path.dirname(f));k=os.path.basename(f).split('_')[1];im=Image.open(f);o=f'game/figuren/{w}_{k}'
    if 'opacity' in k:im.convert('RGBA').resize((512,512)).save(o+'.webp',quality=88)
    else:im.convert('RGB').save(o+'.jpg',quality=84)
