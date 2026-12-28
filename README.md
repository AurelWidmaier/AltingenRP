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

## Ammertalbahn

Die Bahn pendelt zwischen Herrenberg, Zwerchweg, Gültstein, Altingen und Entringen. Am Bahnsteig E drücken, einsteigen, mitfahren oder ganz vorn selbst fahren. N überspringt die Zeit bis zum nächsten Halt.

## Autos, Autohaus Asch und Rewe

- J öffnet die Jobs: Taxi, Überführungen, Einkaufsdienst und drei Rennen auf der Schwedenstraße.
- Im Autohaus Asch in der Talstraße stehen zwölf Wagen. E zeigt Preis und Farben, P startet eine Probefahrt, Enter kauft. G bringt dir deine eigenen Autos.
- Im Rewe am Hagenring legst du Ware am Regal in den Korb und zahlst an der Kasse. Äpfel, Pfifferlinge, Waldhonig und Pfand aus dem Ort kauft der Markt an.
- V wechselt zwischen Ego- und Schulterperspektive.

## Quellen

- Gelände, Oberflächenmodell, Gebäude, Grundstücke, Luftbild: LGL Baden-Württemberg, www.lgl-bw.de, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), bearbeitet
- Straßen und Orte: © OpenStreetMap-Mitwirkende, [ODbL](https://www.openstreetmap.org/copyright)
- Figuren und Bewegungen: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT, © Microsoft Corporation, verkleinert und umgewandelt (`game/figuren/LIZENZ.txt`)
- Automodelle: zwölf Modelle von Sketchfab, CC BY 4.0, bearbeitet. Alle Namen stehen im Spiel unter „Quellen“
- 3D: [three.js](https://threejs.org), MIT
- Fotovorlagen und Töne: vollständige Liste im Spiel unter „Quellen“

`tools/` enthält die Skripte, mit denen die Karte aus den Rohdaten entsteht. Die Rohdaten selbst sind zu groß fürs Repo.
