import json,urllib.request,urllib.parse,time
H={'User-Agent':'altingen-map-prototype/0.1'}
Q=['footsteps','bird song garden','church bell ringing','car engine idle','car driving interior','Martinshorn','Dieseltriebwagen','car horn','car door','water splash','fire crackling','cash register','train passing']
out={}
for q in Q:
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',generator='search',gsrsearch=q+' filetype:audio',gsrnamespace=6,gsrlimit=12,prop='imageinfo',iiprop='url|size|extmetadata',format='json'))
    for k in range(6):
        try:d=json.loads(urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=25).read())
        except Exception as x:d={'error':str(x)}
        if 'error' not in d:break
        time.sleep(7)
    print('##',q,'' if 'query' in d else 'nichts',flush=True)
    for p in d.get('query',{}).get('pages',{}).values():
        i=p['imageinfo'][0];m=i['extmetadata'];L=m.get('LicenseShortName',{}).get('value');out[p['title']]=dict(url=i['url'],lic=L,src=i['descriptionurl'],artist=m.get('Artist',{}).get('value','')[:200]);print(f"{p['title'][5:]} | {L} | {i.get('duration',0):.0f}s | {i['size']//1024}k",flush=True)
    time.sleep(2)
json.dump(out,open('geodata/toene.json','w',encoding='utf8'))
