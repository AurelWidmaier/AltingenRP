# Altingen RP

Altingen (Ammerbuch) als 3D-Spiel im Browser, gebaut aus amtlichen Geodaten.

## Starten

Du brauchst [Git](https://git-scm.com/downloads) und [Node.js](https://nodejs.org) (ab Version 18). Dann in PowerShell oder im Terminal:

```
git clone https://github.com/AurelWidmaier/AltingenRP.git; cd AltingenRP; node start.mjs
```

Der Browser öffnet sich von selbst. Beim nächsten Mal reicht im Ordner `node start.mjs`, Neuerungen holst du mit `git pull`.

Am besten läuft es in Chrome oder Edge mit eingeschalteter Hardwarebeschleunigung. Ruckelt es: Menü, Einstellungen, Grafik auf „niedrig“.

## Steuerung

WASD laufen und fahren, Maus umsehen, Umschalt rennen, E sprechen, F einsteigen, M Karte, Esc Menü. Der Rest steht im Spiel unter „Steuerung“.

## Quellen

- Gelände, Gebäude, Luftbild: LGL Baden-Württemberg, www.lgl-bw.de, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), bearbeitet
- Straßen und Orte: © OpenStreetMap-Mitwirkende, [ODbL](https://www.openstreetmap.org/copyright)
- 3D: [three.js](https://threejs.org), MIT
- Fotovorlagen und Töne: vollständige Liste im Spiel unter „Quellen“

`tools/` enthält die Skripte, mit denen die Karte aus den Rohdaten entsteht. Die Rohdaten selbst sind zu groß fürs Repo.
