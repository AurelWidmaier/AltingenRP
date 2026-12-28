"""Lädt ausgewählte Figuren und Bewegungen (Microsoft Rocketbox, MIT)."""
import json,os,urllib.request,urllib.parse,concurrent.futures as cf,io
from PIL import Image
t=json.load(open('geodata/rocketbox_tree.json'));F=[x['path'] for x in t['tree'] if x['type']=='blob']
WER='Male_Adult_01 Male_Adult_03 Male_Adult_05 Male_Adult_08 Male_Adult_12 Male_Adult_16 Female_Adult_01 Female_Adult_03 Female_Adult_06 Female_Adult_09 Female_Adult_12 Business_Male_01 Business_Male_04 Business_Female_01 Chef_Female_01 Police_Male_01 Police_Male_03 Police_Female_01 Fire_Male_01 Fire_Male_03 Fire_Female_01 Delivery_Male_01 Gardener_Male_01 Construction_Male_01 Sports_Male_01 Security_Male_01 Female_Child_01 Male_Child_01'.split()
WAS='m_idle_neutral_01 m_idle_neutral_03 f_idle_neutral_01 m_gestic_talk_neutral_01 m_gestic_talk_excited_01 f_gestic_talk_neutral_01 m_sit_chair_idle_neutral_01 f_sit_chair_idle_neutral_01 m_cell_phone_talk_01 m_wave_01'.split()
A=[p for p in F if p.startswith('Assets/Animations') and p.endswith('.fbx')]
print([p.split('/',2)[2] for p in A if any(k in p for k in('walk_neutral','run_neutral','run_','jump','sprint','fall','walk_drunk','crouch_walk','jog','box','hit','throw','drive'))][:90])
L=[p for w in WER for p in F if f'/{w}/' in p and p.startswith('Assets/') and (p.endswith(f'Export/{w}.fbx') or p.endswith(('_color.tga','_normal.tga')))]
M=[p for p in A if any(p.split('/')[-1]==w+'.max.fbx' for w in WAS)]
M+=[p for p in A if '_xy/' in p and any(p.split('/')[-1]==w+'.max.fbx' for w in('m_walk_neutral','f_walk_neutral','m_run_neutral','f_run_neutral','m_walk_neutral_01','m_run_neutral_01','m_run_fast_01'))]
def hol(p):
    n=p.split('/')[-1];w=p.split('/')[3] if 'Avatars' in p else '';d=f'geodata/rb/a/{w}' if w else 'geodata/rb/m';os.makedirs(d,exist_ok=True);z=f'{d}/{n}'.replace('.tga','.png')
    if os.path.exists(z):return
    r=urllib.request.urlopen('https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'+urllib.parse.quote(p),timeout=90).read()
    if n.endswith('.tga'):
        i=Image.open(io.BytesIO(r));i.resize((1024,1024) if i.size[0]>1024 else i.size,Image.LANCZOS).save(z)
    else:open(z,'wb').write(r)
with cf.ThreadPoolExecutor(12) as p:
    X=[(q,p.submit(hol,q)) for q in L+M]
    for q,x in X:
        if x.exception():print(q,x.exception())
print(len(L),len(M))
