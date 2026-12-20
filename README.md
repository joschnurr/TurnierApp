<img src="logo/logo.svg" alt="TurnierApp-Logo" width="96" align="right">

# TurnierApp

Fußballturniere am Handy ausrichten: Spielplan, Uhr mit Tönen, Tabellen, K.-o.-Runde und
Auswertung als PDF. Läuft im Browser von iPhone und Android, lässt sich auf den Homescreen legen
und funktioniert danach offline – die Daten bleiben auf dem Gerät.

**App:** https://joschnurr.github.io/TurnierApp/

## Was sie kann
- 3–16 Mannschaften mit Trikotfarbe (16 Farben plus „Bunt“, jede nur einmal, Name optional;
  Vorgabe: Blau, Grün, Weiß, Rot);
  jeder gegen jeden (optional mit Finale) oder Gruppen (2 oder 4) mit
  Halbfinale/Viertelfinale, Spiel um Platz 3 und Finale, bei 2 Gruppen auch Spiele um Platz 5 und 7.
- Spielplan mit Anstoßzeiten und gleichmäßigen Pausen; keine Mannschaft spielt zweimal direkt
  hintereinander, wo es sich vermeiden lässt.
- K.-o.-Runde als Turnierbaum (eigener Reiter und eigene PDF-Seite).
- Bei jeder gegen jeden: nach dem letzten Spiel weitere Runden mit eigener Spielzeit, dazu eine
  Tageswertung über alle Runden (auch im PDF).
- Uhr im Vollbild, Spielzeit frei (z. B. 7:00), Endsignal (Pfiff, Hupe, Gong) und Countdown-Ton
  für die letzten x Sekunden; der Bildschirm bleibt an.
- Tabelle: Punkte, Tordifferenz, Tore, direkter Vergleich; bleibt es gleich, entscheidet ein
  Siebenmeterschießen (wird eingetragen und im PDF vermerkt). Unentschieden im K.-o.-Spiel →
  Siebenmeterschießen.
- Siegerbild (Abschlusstabelle im Stadionlook, 1080×1350) zum Teilen; PDF mit Siegerbild,
  Endplatzierung, Tabellen und allen Spielen, direkt über das Teilen-Menü verschicken.
- Turniere duplizieren, sichern und wieder einlesen.
- Hell oder dunkel: folgt dem Handy oder fest einstellbar (⚙️ Einstellungen).

## Installieren
- **iPhone:** Seite in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
- **Android:** Seite in Chrome öffnen → Menü → „App installieren“.

## Entwickeln

    npm install
    npm test
    npm run build      # → dist/ (index.html, Manifest, Service Worker, Icons)
    npm run icons      # Icons neu erzeugen

Jeder Push auf `main` wird getestet, gebaut und auf GitHub Pages veröffentlicht.
Änderungen je Version: [CHANGELOG.md](CHANGELOG.md).
Design und Bauplan: `docs/superpowers/`, Handtest: `docs/TESTLISTE.md`,
wie die Spielreihenfolge fair festgelegt wird: `docs/spielplan-fairness.md`.

Die Videodaten für das Wachhalten des Bildschirms stammen aus
[NoSleep.js](https://github.com/richtr/NoSleep.js) (MIT-Lizenz, © Rich Tibbett).

## Lizenz

MIT – siehe [LICENSE](LICENSE).
