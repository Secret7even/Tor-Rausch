# TOR-RAUSCH – Wie lang geht dein Rausch?

Arcade-Spiel **ab 18** für Handy und Desktop. Ein Metalltor steht nachts auf Beton – im Käfig, im Hinterhof, unter der Bahnbrücke, am Hafen –, im Tor hängen Ziele, du wischst den Ball darauf.
Jedes Ziel ist ein Rauschmittel und verändert Licht, Ton und Spielablauf. Irgendwann ist die Nacht vorbei: nüchtern oder Absturz.

Das Spiel ist Fiktion. Es nennt keine Mengen, Mischungen oder Bezugswege, zeigt Folgen und nennt Hilfsangebote. Vor dem Start
steht eine Altersabfrage; sie ist eine Selbstauskunft, keine echte Prüfung.

**Starten:** `index.html` im Browser öffnen. Kein Build. Die gemeinsame Rangliste nutzt Supabase (`rangliste.sql`), nur auf der Webseite; alles andere läuft ohne Netz.
**Tests:** `node --test test/engine.test.js`

## Steuerung

| Geste | Tastatur | Wirkung |
|---|---|---|
| Vom Ball zum Ziel wischen | Pfeile zielen, Leertaste schießt | Der Ball fliegt dorthin, wo du loslässt |
| Im Bogen wischen | A / D | Effet: um Hindernisse herum |
| Sehr schnell wischen | W wechselt | Vollspann: sofort da, verlangt genaues Zielen |
| Langsam wischen (ab 1 s) | W | Heber: über Türsteher und Tänzer |
| Schlangenlinie | W | Flatterball |
| Erst nach unten, dann hoch | W | Aufsetzer: unter der Discokugel durch, Türstehern durch die Beine |
| Line entlangwischen | Pfeil rechts | Bonus nach Kokain und Speed, später mit Kurven |

## Regeln

Alle Werte stehen in `RULES`, `KINDS`, `STYLES` und `MODS` in `js/engine.js`; die Regelseite im Spiel liest sie von dort.

- Alkohol 100, Ecstasy 150, Cannabis 150, Speed 200, Kokain 250, Wasser 50 Punkte. Volltreffer zählt doppelt.
- Schussarten: Effet und Heber +100 bei Hindernissen, Flatterball +100, Aufsetzer +75, Vollspann +50. Andere Art als beim letzten Treffer +50, Beinschuss +150, am Chef vorbei +300, Line durchgezogen +250. Alles mal Multiplikator.
- Entfernung: 11, 16, 20 oder 25 Meter, nach jedem Treffer eine andere. Aus 20 Metern +50, aus 25 Metern +100. Einmal je Stunde ein Fernschuss ohne Hindernisse, im Wechsel 35 Meter (+250) und 50 Meter (+600), die Kamera fliegt mit.
- Multiplikator: alle 3 Treffer in Serie +1, von ×1 bis ×8. Ein Fehlschuss (Netz, Pfosten, vorbei, Hindernis) beendet die Serie.
- **Rausch** fällt ständig, Treffer füllen ihn. Bei 0 bist du nüchtern, die Nacht ist vorbei.
- **Körper** sinkt mit jedem Mittel, beim Mischen stärker. Wasser füllt ihn. Bei 0 kommt der Absturz.
- Alle 6 Treffer vergeht eine Stunde: kleinere und bewegte Ziele, ab 0 Uhr Türsteher, Tänzer und Discokugeln, ab 1 Uhr steht am Ende jeder Stunde der Chef im Weg.

## Progression und Ranglisten

- Garderobenmarken gibt es nur fürs Spielen; dazu 12 einmalige Aufgaben und 3 Tagesaufgaben. Kein Echtgeld.
- 10 Level schalten 2 Orte, Bälle, Outfit, Spur, Torlicht, Treffereffekt und Musik frei (`level` an den Einträgen).
- Shop: Bälle, Outfits, Ballspuren, Torlicht, Treffereffekte, Musik. Reine Optik und Musik.
- „Nacht des Tages“: An einem Datum bekommen alle dieselben Aufstellungen. „Wochen-Cup“: dasselbe für eine Woche, mit wechselnder Sonderregel. Gewechselt wird nach deutscher Zeit.
- Gemeinsame Listen: heute, Woche, für immer. Auf der Webseite über Supabase, als Claude-Artifact über dessen Datenbank. Ohne Netz „Meine Top 10“.
  Eintrag löschen: Supabase, Tabelle `torrausch_scores`.
  Die Punkte meldet der Browser selbst; ein Wettbewerb mit Preisen bräuchte einen Server, der nachrechnet.

## Designsystem

Schwarz, Anthrazit, Weiß und Signalgelb `#ffd400`. Rot steht nur für Rausch und Fehler, Grün nur für Körper. Die Werte stehen oben in `css/style.css`, für die Leinwand in `js/world.js` (`GELB`, `INK`).
Knewave für Logo, Titel und Hauptknopf; Barlow Condensed für alles, was man lesen muss. Gelbe Fläche = wichtigste Aktion oder Auswahl. Schwarz-gelbes Band nur als Kante.
Effekte: Schuss Kamera, Treffer gelbe Farbe, Fehlversuch roter Bildfehler, Multiplikator gelbes Aufblitzen, Netz beult aus, Ende dunkel. „Weniger Lichteffekte“ dämpft sie.

## Dateien

`js/engine.js` Spiellogik ohne DOM · `js/world.js` gemalte Orte (8 und 2 zum Freischalten, Wechsel alle 3 Treffer), Figuren, Ziele, Ball · `js/stage.js` setzt das Bild zusammen und bewegt es · `js/sound.js` erzeugter Techno · `js/store.js` Spielstand,
Shop, Ranglisten · `js/main.js` Schleife, Wischen, Bildschirme · `fonts/` Knewave und Barlow Condensed (SIL OFL)
