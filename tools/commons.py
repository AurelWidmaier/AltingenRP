import json,urllib.request,urllib.parse,time,re,os
from concurrent.futures import ThreadPoolExecutor
H={'User-Agent':'altingen-map-prototype/0.1'}
def get(u):
    err=None
    for i in range(3):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=30).read()
        except Exception as x: err=x; time.sleep(2*(i+1))
    raise err
A='https://commons.wikimedia.org/w/api.php?'
def api(**k):
    d=json.loads(get(A+urllib.parse.urlencode(dict(k,format='json'))))
    if 'query' not in d: raise SystemExit(json.dumps(d)[:600])
    return d['query']
gs=None
for k in range(6):
    try: gs=api(action='query',list='geosearch',gscoord='48.557|8.904',gsradius=1500,gsnamespace=6,gslimit=100)['geosearch'];break
    except SystemExit as x: print('busy',k); time.sleep(6)
if gs is None: raise SystemExit('commons still busy')
gs=[g for g in gs if 'LGL' not in g['title'] and 'Landesamt' not in g['title']]
pos={g['pageid']:g for g in gs}; pages={}
for i in range(0,len(gs),40):
    pages.update(api(action='query',pageids='|'.join(str(g['pageid']) for g in gs[i:i+40]),prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=1280)['pages'])
def one(p):
    i=p['imageinfo'][0];m=i['extmetadata'];g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value','')).strip()
    fn=re.sub(r'[^\w.-]+','_',p['title'][5:]);c=pos[p['pageid']]
    r=dict(file=fn,title=p['title'],lat=c['lat'],lon=c['lon'],author=g('Artist'),license=g('LicenseShortName'),source=i['descriptionurl'],desc=g('ImageDescription')[:200],date=g('DateTimeOriginal'))
    if not os.path.exists('photos/'+fn):
        try:
            b=get(i.get('thumburl') or i['url']); open('photos/'+fn,'wb').write(b)
        except Exception as x:r['error']=str(x)
    return r
with ThreadPoolExecutor(3) as ex: out=list(ex.map(one,pages.values()))
json.dump(out,open('photos/credits.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
for r in out:print(r['file'],'|',r['license'],'|',r['author'],'|',r['desc'][:80],'|',r.get('error',''))
