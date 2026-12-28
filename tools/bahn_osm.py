"""Holt Schienen, Straßen, Gebäude und Kleinteile entlang der Ammertalbahn (Herrenberg bis Entringen) aus OSM."""
import json,urllib.request,urllib.parse,sys
BB='48.545,8.838,48.602,8.985'
Q=f'''[out:json][timeout:120];(way["railway"]({BB});node["railway"]({BB});way["highway"]({BB});nwr["public_transport"]({BB});way["barrier"]({BB});node["highway"]({BB});node["natural"="tree"]({BB});nwr["amenity"]({BB});nwr["shop"]({BB});way["waterway"]({BB});way["landuse"]({BB});way["natural"]({BB});way["leisure"]({BB});way["building"]["name"]({BB});way["building"="train_station"]({BB});node["power"="tower"]({BB}););out body geom;'''
for h in('https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'):
    try:
        r=urllib.request.urlopen(urllib.request.Request(h,data=urllib.parse.urlencode({'data':Q}).encode(),headers={'User-Agent':'map-prototype/0.2'}),timeout=150).read();open('geodata/osm_bahn.json','wb').write(r);print(h,len(r));break
    except Exception as e:print(h,e)
