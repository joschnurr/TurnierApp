# Weitere Runden und Tageswertung – Design (kurz)

Stand: 16.12.2026 · Status: vom Ausrichter freigegeben

## Wozu
Nach einem Durchgang „jeder gegen jeden“ wird oft noch eine Runde gespielt, gern mit kürzerer
Spielzeit. Am Ende zählt der ganze Tag: eine gemeinsame Wertung über alle Runden.

## Entscheidungen
- Eine **Runde** = ein kompletter Durchgang jeder gegen jeden. Weitere Runden sind **immer**
  jeder gegen jeden (Entscheidung Ausrichter), nur im Modus „Jeder gegen jeden“.
- „Nächste Runde“ erscheint, sobald alle Spiele beendet sind. Einstellbar: Spielzeit, Pause,
  Anstoßzeit (Vorschlag: direkt nach dem letzten Spiel).
- Gleiche Mannschaften; Paarungen neu gemischt, Heim/Gast gegenüber der Vorrunde getauscht.
- **Tageswertung** = Tabelle über alle Spiele aller Runden (gleiche Regeln: Punkte, Differenz,
  Tore, direkter Vergleich, Los). Daneben je Runde eine eigene Tabelle. Endplatzierung = Tageswertung.
- PDF: Tageswertung, Tabellen je Runde, alle Spiele mit Rundenangabe.

## Wie (Claude)
- Spiel bekommt `runde` (fehlt = 1), Turnier `runden: [{ nr, spielzeitSek, pauseSek, start }]`
  (fehlt = eine Runde aus den Turnierfeldern) – ältere Dateien bleiben lesbar.
- Uhr und Anstoßzeiten rechnen mit der Spielzeit/Pause/Startzeit der jeweiligen Runde.
- Ein Finale (Option bei jeder gegen jeden) bezieht sich auf die Tabelle der Runde 1.
