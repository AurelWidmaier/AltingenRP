# Sucht frei lizenzierte Automodelle (Sketchfab-Suche, Lizenz CC BY / CC0) -> geodata/autos/suche.json
import json,sys,urllib.request,urllib.parse,concurrent.futures as cf
Q=['ford mustang gt','ford mustang 2015','ford mustang 1967','lamborghini huracan','lamborghini aventador','lamborghini urus','ford focus','ford fiesta','ford ranger','ford transit van','porsche 911','bmw m3','volkswagen golf','audi rs6','mercedes g class','sports car','ferrari 458','ford raptor','ford puma','vw bus','police car','hatchback car','suv car','sedan car','station wagon car']
def f(a):
    q,l=a; u='https://api.sketchfab.com/v3/search?'+urllib.parse.urlencode({'type':'models','q':q,'downloadable':'true','license':l,'count':24,'sort_by':'-likeCount'})
    try: return q,l,json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=25))['results']
    except Exception as e: return q,l,str(e)
O={}
with cf.ThreadPoolExecutor(6) as ex:
    for q,l,r in ex.map(f,[(q,l) for q in Q for l in('by','cc0')]):
        if isinstance(r,str): print(q,l,r); continue
        for m in r: O[m['uid']]={'n':m['name'],'u':m['user']['username'],'l':l,'f':m.get('faceCount'),'likes':m.get('likeCount'),'q':q,'thumb':max(m['thumbnails']['images'],key=lambda i:i['width'] if i['width']<=720 else 0)['url'],'url':m['viewerUrl'],'d':m.get('publishedAt','')[:10]}
json.dump(O,open('suche.json','w',encoding='utf8')); print(len(O),'Treffer')
