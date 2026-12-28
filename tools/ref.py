import json,urllib.request,urllib.parse,re,os,sys,time,html
from concurrent.futures import ThreadPoolExecutor as T
H={'User-Agent':'altingen-map-prototype/0.1'}
def get(u,t=25):
    for i in range(3):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=t).read()
        except Exception as x:e=x;time.sleep(1.5*(i+1))
    raise e
def commons():
    names=[f'File:Bahnhof Altingen {i:02d}.jpg' for i in range(1,35)]+['File:Altingen- Empfangsgebäude Verwaltungsgebäude Ansichten - LABW - Staatsarchiv Ludwigsburg K 412 IV DO 424.jpeg','File:Landappbw 478959 1823 Bahnhof Altingen.jpg']
    q='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',titles='|'.join(names),prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=1280,format='json'))
    P=list(json.loads(get(q))['query']['pages'].values());out=[]
    def one(p):
        if 'imageinfo' not in p:return
        i=p['imageinfo'][0];m=i['extmetadata'];g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value','')).strip()[:160]
        fn='bhf_'+re.sub(r'\W+','_',p['title'][5:-4])[-28:]+'.jpg'
        try:open('geodata/ref/'+fn,'wb').write(get(i.get('thumburl') or i['url']))
        except Exception as x:return fn+' FEHLER '+str(x)
        out.append(dict(file=fn,title=p['title'],license=g('LicenseShortName'),author=g('Artist'),source=i['descriptionurl']));return f"{fn} | {g('LicenseShortName')} | {g('Artist')} | {g('ImageDescription')[:80]}"
    with T(4) as ex:r=list(ex.map(one,P))
    json.dump(out,open('geodata/ref/credits.json','w',encoding='utf8'),ensure_ascii=False,indent=1);return r
def page(u):
    try:s=get(u).decode('utf8','replace')
    except Exception as x:return [u+' FEHLER '+str(x)]
    im={urllib.parse.urljoin(u,html.unescape(a)) for a in re.findall(r'(?:src|content|href|data-src)="([^"]+?\.(?:jpe?g|webp|png)[^"]*)"',s,re.I)}
    ln={urllib.parse.urljoin(u,html.unescape(a)) for a in re.findall(r'href="([^"#]+)"',s) if re.search('altingen|west|haus|gebaeude|geraete|rettungsz|ueber|filial',a,re.I)}
    return [f'== {u} {len(s)}']+['IMG '+x for x in sorted(im)][:25]+['LNK '+x for x in sorted(ln)][:20]
U=['https://www.detail.de/de_en/grundschule-von-dasch-zurn-und-partner','https://www.cube-magazin.de/en/artikel/dasch-zurn-partner-offentliche-gebaude-bernhard-traenkle/','https://www.feuerwehr-ammerbuch.de/startseite','https://www.baeckerei-gehr.de/']
with T(5) as ex:
    a=ex.submit(commons);bs=[ex.submit(page,u) for u in U]
    print('\n'.join(x for x in a.result() if x))
    for b in bs:print('\n'.join(b.result()))
