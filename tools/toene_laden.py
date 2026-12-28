# Lädt ausgewählte freie Tonaufnahmen von Wikimedia Commons (nacheinander, mit Pausen)
import json,urllib.request,urllib.parse,time,os,re
H={'User-Agent':'altingen-map-prototype/0.1'};os.makedirs('geodata/toene',exist_ok=True);D=json.load(open('geodata/toene.json',encoding='utf8'))
def hol(u):
    for k in range(5):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=40).read()
        except Exception as x:e=x;time.sleep(6)
    print('FEHLER',u[-60:],e,flush=True)
W={'voegel':'File:Birds songs and cars passing by.ogg','motor':'File:WWS VolkswagenBeetle8211engine.ogg','hupe':'File:WWS VolkswagenBeetle8211horn.ogg','kies':'File:Footstep on Gravel (Gravity Sound).mp3','platsch':'File:Bathtub water splashes.ogg','feuer':'File:WWS Fireoftheforge.ogg','brunnen':'File:Sounds of fountain in Fribourg 01.ogg','tuer':'File:Parkhaus Einsteigen und wegfahren 01.ogg'}
C={}
for k,t in W.items():
    d=D[t];b=hol(d['url'])
    if b: open(f'geodata/toene/{k}'+os.path.splitext(d['url'])[1],'wb').write(b);C[k]=dict(titel=t[5:],lizenz=d['lic'],quelle=d['src'],urheber=re.sub('<[^>]+>','',d['artist']).strip());print(k,len(b)//1024,'k',d['lic'],C[k]['urheber'][:60],flush=True)
    time.sleep(1.5)
json.dump(C,open('geodata/toene/credits.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
for q in ['Kirchenglocken','Glocke Geläut Kirche','Gravity Sound footsteps','siren fire engine Germany','Regio-Shuttle','door bell shop']:
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',generator='search',gsrsearch=q+' filetype:audio',gsrnamespace=6,gsrlimit=10,prop='imageinfo',iiprop='url|size|extmetadata',format='json'));b=hol(u);d=json.loads(b) if b else {}
    print('##',q,d.get('error',{}).get('code',''),flush=True)
    for p in d.get('query',{}).get('pages',{}).values():
        i=p['imageinfo'][0];m=i['extmetadata'];D[p['title']]=dict(url=i['url'],lic=m.get('LicenseShortName',{}).get('value'),src=i['descriptionurl'],artist=m.get('Artist',{}).get('value','')[:200]);print(' ',p['title'][5:90],'|',D[p['title']]['lic'],'|',round(i.get('duration',0)),'s',i['size']//1024,'k',flush=True)
    time.sleep(2.5)
json.dump(D,open('geodata/toene.json','w',encoding='utf8'))
