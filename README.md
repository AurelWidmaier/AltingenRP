# Altingen RP

Altingen (Ammerbuch) als 3D-Spiel im Browser, gebaut aus amtlichen Geodaten.

## Starten

Du brauchst [Git](https://git-scm.com/downloads) und [Node.js](https://nodejs.org) (ab Version 18). Dann in PowerShell oder im Terminal:

```
git clone https://github.com/AurelWidmaier/AltingenRP.git; cd AltingenRP; node start.mjs
```

Der Browser öffnet sich von selbst. Beim nächsten Mal reicht im Ordner `node start.mjs`, Neuerungen holst du mit `git pull`.

Am besten läuft es in Chrome oder Edge mit eingeschalteter Hardwarebeschleunigung. Ruckelt es: Menü, Einstellungen, Grafik auf „niedrig“.

## Als Windows-Programm

Läuft in einem eigenen Fenster, ohne Browser. Einmal bauen (Node.js ab Version 22.12, lädt Electron herunter):

```
cd programm; npm install; npm run bauen
```

Danach `programm/fertig/Altingen-win32-x64/Altingen.exe` starten. F11 schaltet Vollbild. Zum Weitergeben entsteht daneben `Altingen-Windows.zip`: entpacken, `Altingen.exe` starten, Node.js braucht es dort nicht. Beim Start sieht das Programm auf GitHub (Zweig `main`) nach einer neuen Version und lädt nur geänderte Spieldateien. Ohne Internet startet der vorhandene Stand. Änderungen am Programm selbst (Ordner `programm`) brauchen eine neue ZIP. Spielstände aus dem Browser werden nicht übernommen.

## Dein Imperium

Du startest mit 20 € und Opas Axt und baust dir ein Imperium auf. Die alten Rollen gibt es weiter im Menü unter „Als jemand anderes spielen“ und als Gelegenheitsjobs im Handy.

- **Geschichte:** sieben Kapitel von „Opas Axt“ bis „Raffkes letzte Fahrt“, danach wechselnde Coups. Mit Verfolgungen, Schleichen, Tresorknacken und Rennen.
- **Geschäfte:** acht Stück vom Brezel-Foodtruck bis zur Gipswerk-Arena. Kaufen, ausbauen, beliefern, Kasse leeren und gegen Raffkes Leute verteidigen.
- **Holz:** im Schönbuch Bäume fällen (E halten), Stämme auf den Holzlaster laden, im Sägewerk Kayh verkaufen.
- **Verstecke:** der Raubritterstollen mit sechs Eingängen, Hauptquartier, Kristallgrotte und Draisine nach St. Magnus, dazu 30 Schmugglerkisten.
- **Sterne:** Wer Unsinn macht, wird gesucht. Sieht dich keiner mehr, sucht die Polizei im blinkenden Kreis um die letzte Sichtung; die hellen Kegel auf der Karte sind ihr Blickfeld. Raus aus dem Kreis, Auto wechseln, ins Gebüsch oder in einen Geheimgang. Ab drei Sternen kommt ein Hubschrauber, der im Wald nichts sieht.
- **Fliegen:** Propellermaschine, Doppeldecker und Hubschrauber am Flugplatz Poltringen (EDSP), ein zweiter Hubschrauber kommt per Handy. W/S Gas, A/D Kurve, Leertaste steigen, Umschalt sinken, F in der Luft: Fallschirm.
- **Controller:** Xbox, PlayStation und andere, Belegung unter Steuerung. Code in `controller.js`, Prüfung `node neukern.mjs pad` (braucht für den Online-Spielstand `wrangler dev --port 8790` in `server`).
- **Goldener Propeller:** Jochen und seine Braschkis vergeben am Stammtisch Rundflug und Bierflug.

Code: `kern.js` verbindet `wege.js` (Navi), `fahndung.js`, `holz.js`, `imperium.js`, `verstecke.js`, `geschichte.js` und `flugplatz.js`; geflogen wird in `flug.js`, Modelle in `flugmodelle.js`. Karte: `tools/kayh.py`, `tools/edsp.py`, `tools/netz.py`. Mitarbeiter: `trupp.js`, Säge, Axt und Tragen: `arbeit.js`. Prüfen: `node neukern.mjs trupp 1` (Holztrupp), `beute 1` bis `beute 3` (Diebstahl, Rückeroberung, Abgang), `verkehr`, `node neukern.mjs karte`, `node neukern.mjs wand 1` (Häuser, Kamera), `wand 2` (Bäume, Hecken), `node neukern.mjs holz|stollen|biz|jagd|kreis|flug|gig` und `node neukern.mjs story <Kapitel 0 bis 9>` in `tools/npm` (Server auf 8431).

## Grafik

Spiegelungen, Lichtstrahlen, Leuchten, gestreute Halme und Blumen sowie die Farbstimmung lassen sich im Menü unter Einstellungen einzeln schalten. Spiegelungen kosten am meisten Leistung.

## Steuerung

WASD laufen und fahren, Maus umsehen, Umschalt rennen, E sprechen, F einsteigen, M Karte, Esc Menü. Der Rest steht im Spiel unter „Steuerung“.

## Ammertalbahn

Die Bahn pendelt zwischen Herrenberg, Zwerchweg, Gültstein, Altingen und Entringen. Am Bahnsteig E drücken, einsteigen, mitfahren oder ganz vorn selbst fahren. N überspringt die Zeit bis zum nächsten Halt.

## Autos, Autohaus Asch und Rewe

- J öffnet die Jobs: Taxi, Überführungen, Einkaufsdienst und drei Rennen auf der Schwedenstraße.
- Im Autohaus Asch in der Talstraße stehen zwölf Wagen. E zeigt Preis und Farben, P startet eine Probefahrt, Enter kauft. G bringt dir deine eigenen Autos.
- Im Rewe am Hagenring legst du Ware am Regal in den Korb und zahlst an der Kasse. Äpfel, Pfifferlinge, Waldhonig und Pfand aus dem Ort kauft der Markt an.
- V wechselt zwischen Ego- und Schulterperspektive.

## Bäckerei, eigene Häuser und Geheimnisse

- Die Bäckerei ist begehbar: links die Theke, rechts Sitzplätze, dahinter die Backstube mit eigenem Backspiel.
- Drei Häuser stehen zum Verkauf: Wohnung am Bahnhof, Haus am Dorfplatz und Villa an der Ammer. Am Schild besichtigst du mit B und kaufst mit E. Jedes hat eine Garage: Was du dort abstellst, gehört dir.
- Fast jedes Fahrzeug lässt sich mit F nehmen, auch aus dem fließenden Verkehr, dazu Fahrräder und Motorräder.
- Unterwegs passiert etwas: ein Traktor mit Panne, eine Schafherde auf der Straße, ein entlaufener Hund und ganz selten der Goldene Traktor.
- Im Ort sind 14 goldene Brezeln versteckt. Und an der Kirche lohnt sich ein genauer Blick.

## Mehrspieler

Im Menü unter „Mehrspieler“ öffnet einer einen Raum und schickt den anderen den Code (bis zu 16 Spieler). T öffnet den Chat, X winkt, mit F fährst du bei anderen mit. Wer den Raum leitet, startet „Heißer Brezelwagen“, „Räuber und Gendarm“, „Traktor-Fußball“ oder „Letzter auf dem Acker“. Missionen, Geld und Verkehr hat vorerst jeder für sich.

Die Vermittlung liegt in `server/` und läuft bei Cloudflare. Sie reicht Name, Aussehen, Position und Chat an die Mitspieler im Raum weiter und speichert davon nichts.

Wer möchte, sichert seinen Spielstand online (Einstellungen, Spiel): ohne Anmeldung, mit einem geheimen Code. Gespeichert wird nur der Spielstand, nach einem Jahr ohne Nutzung wird er gelöscht.

## Quellen

- Gelände, Oberflächenmodell, Gebäude, Grundstücke, Luftbild: LGL Baden-Württemberg, www.lgl-bw.de, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), bearbeitet
- Straßen und Orte: © OpenStreetMap-Mitwirkende, [ODbL](https://www.openstreetmap.org/copyright)
- Figuren und Bewegungen: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT, © Microsoft Corporation, verkleinert und umgewandelt (`game/figuren/LIZENZ.txt`)
- Automodelle: zwölf Modelle von Sketchfab, CC BY 4.0, bearbeitet. Alle Namen stehen im Spiel unter „Quellen“
- 3D: [three.js](https://threejs.org), MIT
- Fotovorlagen und Töne: vollständige Liste im Spiel unter „Quellen“

`tools/` enthält die Skripte, mit denen die Karte aus den Rohdaten entsteht. Die Rohdaten selbst sind zu groß fürs Repo.
