# TORRAUSCH – Wie lang geht dein Rausch?

Ein-Finger-Arcade-Spiel für Handy und Desktop. Funken fliegen durch schwebende Neon-Tore, Serien treiben den
Multiplikator hoch, ein Fehlschuss beendet die Serie. „Rausch“ meint hier Tempo, Licht und Treffer, nichts zum Konsumieren.

**Starten:** `index.html` im Browser öffnen. Kein Build, keine Abhängigkeiten, keine externen Dienste.
**Tests:** `node --test test/engine.test.js`

## Steuerung

| Geste | Tastatur | Wirkung |
|---|---|---|
| Tippen | Leertaste | Funke fliegt gerade nach oben |
| Halten | Leertaste halten | Zeitlupe, kostet Energie |
| Loslassen | Leertaste loslassen | Schuss |
| Pause-Knopf | P oder Esc | Pause (auch beim Verlassen des Tabs) |

## Regeln

Alle Werte stehen in `RULES` in `js/engine.js`; die Regelseite im Spiel liest sie von dort.

- Tor 100 Punkte, Volltreffer 200, jeweils mal Multiplikator. Das zweite Tor im selben Schuss zählt doppelt, das dritte dreifach.
- Multiplikator: alle 5 Tore in Serie +1, von ×1 bis ×8. Je Stufe leuchtet ein Bogen der Kulisse.
- Ein Schuss ohne Tor beendet die Serie (×1) und kostet 18 Energie. Punkte bleiben.
- Energie läuft ständig ab, je Stufe schneller. Tor +11, Volltreffer +17. Bei 0 ist die Runde vorbei.
- Alle 8 Tore eine neue Stufe: schnellere, engere Tore und neue Bewegungen. Zweites Tor ab Stufe 3, Nörgelwolke ab 4, drittes Tor ab 6, zweite Wolke ab 7.

## Progression

- **Lumen** gibt es nur fürs Spielen: 1 pro Tor, +1 pro Volltreffer, +2 pro Stufe, dazu 8 einmalige Aufgaben. Kein Echtgeld.
- **Shop:** 6 Figuren, 5 Funken, 4 Kulissen. Reine Optik, kein Vorteil.
- **Tagesrausch:** An einem Datum bekommen alle dieselbe Torfolge.

## Ranglisten

Ohne Server gibt es „Meine Top 10“ im Browser. Als Claude-Artifact kommen „Alle Zeiten“ und „Heute“ dazu
(`js/store.js`, ein Eintrag je Person unter `scores/<id>`). Die Punkte meldet der Browser selbst; für einen
öffentlichen Wettbewerb mit Preisen müsste ein Server die Runden nachrechnen.

## Dateien

`js/engine.js` Spiellogik ohne DOM · `js/art.js` Figuren, Tore, Kulissen · `js/store.js` Spielstand, Shop, Ranglisten ·
`js/sound.js` erzeugter Klang · `js/main.js` Schleife, Eingabe, Bildschirme · `fonts/` Bungee und Outfit (SIL OFL, `fonts/OFL.txt`)
