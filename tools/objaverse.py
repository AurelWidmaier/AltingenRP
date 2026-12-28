"""Sucht in Objaverse (Sketchfab, CC) Modelle samt Lizenz. Aufruf: objaverse.py meta"""
import json,gzip,urllib.request,concurrent.futures as cf,os,sys
os.chdir('geodata/obj') if os.path.isdir('geodata/obj') else None
L=json.load(gzip.open('lvis.json.gz'));P=json.load(gzip.open('paths.json.gz'))
W=['car_(automobile)','minivan','motor_vehicle','police_cruiser','fire_engine','cab_(taxi)','train_(railroad_vehicle)','passenger_car_(part_of_a_train)','railcar_(part_of_a_train)','bullet_train','tractor_(farm_equipment)','bicycle','sofa','bookcase','television_set','stove','kitchen_sink','refrigerator','bed','armchair','kitchen_table','dining_table','truck','bus_(vehicle)','trailer_truck','motor_scooter']
U={u:w for w in W for u in L[w]};F=sorted({P[u].split('/')[1] for u in U});print(len(U),len(F))
def meta(f):
    z=f'meta_{f}.json.gz'
    if not os.path.exists(z):
        r=urllib.request.urlopen(f'https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/{f}.json.gz',timeout=60).read();d=json.loads(gzip.decompress(r));d={u:{'name':m['name'],'license':m['license'],'user':m['user']['displayName'],'faces':m['faceCount'],'likes':m['likeCount'],'tags':[t['name'] for t in m['tags']][:8],'url':m['viewerUrl'],'th':sorted(m['thumbnails']['images'],key=lambda i:abs(i['width']-400))[0]['url'] if m['thumbnails']['images'] else ''} for u,m in d.items() if u in U or any(k in m['name'].lower() for k in('coradia','talent 2','talent 3','regio','br 440','br 425','triebwagen','electric multiple','emu','commuter train','regional train','flirt','desiro'))};gzip.open(z,'wt').write(json.dumps(d))
    return json.load(gzip.open(z,'rt'))
M={}
with cf.ThreadPoolExecutor(10) as p:
    for d in p.map(meta,F):M.update(d)
json.dump(M,open('meta.json','w'));print(len(M))
