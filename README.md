# TORRAUSCH – Wie lang geht dein Rausch?

Arcade-Spiel **ab 18** für Handy und Desktop. Ein Tor steht mitten in der Nacht – im Club, im Hinterhof, in der U-Bahn, auf dem Dach –, im Tor hängen Ziele, du wischst den Ball darauf.
Jedes Ziel ist ein Rauschmittel und verändert Licht, Ton und Spielablauf. Irgendwann ist die Nacht vorbei: nüchtern oder Absturz.

Das Spiel ist Fiktion. Es nennt keine Mengen, Mischungen oder Bezugswege, zeigt Folgen und nennt Hilfsangebote. Vor dem Start
steht eine Altersabfrage; sie ist eine Selbstauskunft, keine echte Prüfung.

**Starten:** `index.html` im Browser öffnen. Kein Build, keine externen Dienste.
**Tests:** `node --test test/engine.test.js`

## Steuerung

| Geste | Tastatur | Wirkung |
|---|---|---|
| Vom Ball zum Ziel wischen | Pfeile zielen, Leertaste schießt | Der Ball fliegt dorthin, wo du loslässt |
| Im Bogen wischen | A / D | Anschneiden, am Hindernis vorbei |
| Schnell wischen | – | Flacher und härter |
| Line entlangwischen | Pfeil rechts | Bonus nach Kokain und Speed, später mit Kurven |

## Regeln

Alle Werte stehen in `RULES` und `KINDS` in `js/engine.js`; die Regelseite im Spiel liest sie von dort.

- Alkohol 100, Ecstasy 150, Cannabis 150, Speed 200, Kokain 250, Wasser 50 Punkte. Volltreffer zählt doppelt.
- Angeschnitten bei Hindernissen +100, Line durchgezogen +250. Alles mal Multiplikator.
- Entfernung: 11, 16, 20 oder 25 Meter, nach jedem Treffer eine andere. Aus 20 Metern +50, aus 25 Metern +100.
- Multiplikator: alle 3 Treffer in Serie +1, von ×1 bis ×8. Ein Fehlschuss (Netz, Pfosten, vorbei, Hindernis) beendet die Serie.
- **Rausch** fällt ständig, Treffer füllen ihn. Bei 0 bist du nüchtern, die Nacht ist vorbei.
- **Körper** sinkt mit jedem Mittel, beim Mischen stärker. Wasser füllt ihn. Bei 0 kommt der Absturz.
- Alle 6 Treffer vergeht eine Stunde: kleinere und bewegte Ziele, ab 0 Uhr Türsteher, Tänzer und Discokugeln.

## Progression und Ranglisten

- Garderobenmarken gibt es nur fürs Spielen; dazu 8 einmalige Aufgaben. Kein Echtgeld.
- Shop: 4 Bälle, 4 Outfits, 3 Musikrichtungen. Reine Optik und Musik.
- „Nacht des Tages“: An einem Datum bekommen alle dieselben Aufstellungen.
- Ohne Server gibt es „Meine Top 10“ im Browser. Als Claude-Artifact kommen gemeinsame Listen dazu (`js/store.js`).
  Die Punkte meldet der Browser selbst; ein Wettbewerb mit Preisen bräuchte einen Server, der nachrechnet.

## Dateien

`js/engine.js` Spiellogik ohne DOM · `js/world.js` gemalte Orte (8, Wechsel alle 3 Treffer), Figuren, Ziele, Ball · `js/stage.js` setzt das Bild zusammen und bewegt es · `js/sound.js` erzeugter Techno · `js/store.js` Spielstand,
Shop, Ranglisten · `js/main.js` Schleife, Wischen, Bildschirme · `fonts/` Anton und Outfit (SIL OFL)
