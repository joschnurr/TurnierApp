# Änderungen

Die App: https://joschnurr.github.io/TurnierApp/ – jede Version auch als Release:
https://github.com/joschnurr/TurnierApp/releases

## 2.1.0 – 30.12.2026
- Neu: **🎲 Neu mischen** neben der Startpaarung (bis zum ersten Anpfiff einer Runde): Paarungen und Reihenfolge
  werden zufällig neu verteilt, der Plan bleibt genauso fair; die Gruppen bleiben unverändert.

## 2.0.0 – 29.12.2026
- Weitere Runden „jeder gegen jeden“ übernehmen die Reihenfolge der Vorrunde (auch mit gewählter Startpaarung)
  statt sie neu zu losen; Heim und Gast sind wie bisher getauscht. Die Startpaarung der neuen Runde lässt sich vor
  ihrem ersten Anpfiff weiterhin ändern.

## 1.8.0 – 29.12.2026
- Neu: Auswahl **Startpaarung** oben im Spielplan, bis zum ersten Anpfiff einer Runde: Heim und Gast wählen,
  „Übernehmen“ – der Plan beginnt mit diesem Spiel, die folgenden Spiele werden automatisch wieder fair geordnet.

## 1.7.1 – 29.12.2026
- „Als Nächstes“ vor dem ersten Anpfiff einer Runde legt die Startpaarung fest: Der ganze Plan beginnt mit ihr und
  ist genauso fair wie beim Anlegen (gleiche Mindestpause, gleicher Spielzahl- und Pausenabstand). Bisher wurde der
  Rest nur nachgebessert und war teils schlechter, z. B. bei 8 Mannschaften Mindestpause 1 statt 2.

## 1.7.0 – 29.12.2026
- Neu: **Als Nächstes** im Spielplan zieht ein offenes Gruppenspiel nach vorn (z. B. wenn eine Mannschaft noch
  fehlt); die übrigen offenen Spiele der Runde ordnet die App dahinter wieder fair.
- Neu: Ein eingetragenes Entscheidungs-Siebenmeterschießen und die angetippte Reihenfolge bei drei oder mehr
  Gleichen lassen sich in den Tabellen nachträglich korrigieren.
- Vorgabe beim Anlegen: vier Mannschaften in Orange, Grün, Blau und Hellblau (feste Reihenfolge);
  „+ Mannschaft“ nimmt danach Bunt, dann die übrigen Farben.

## 1.6.1 – 22.12.2026
- Behoben: Ein beschädigter Eintrag im Browserspeicher konnte dazu führen, dass beim nächsten Speichern **alle** Turniere
  verschwanden. Jetzt bleiben die übrigen sichtbar, und beschädigte Daten werden nie überschrieben.
- Neu: Hinweis auf der Startseite, wenn Daten beschädigt sind, mit Knopf zum Sichern als Datei.
- Ist der Speicher des Browsers voll, erscheint eine Meldung; vorher ging die Änderung teils still verloren.

## 1.6.0 – 22.12.2026
- App auf Englisch: folgt der Sprache des Handys (Deutsch, sonst Englisch), fest wählbar unter ⚙️ Einstellungen → Sprache.
  Mit der Sprache wechseln alle Texte, Farbnamen, Fehlermeldungen, PDF und Siegerbild.
- Vollständige Anleitung auf Deutsch (`docs/ANLEITUNG.md`) und Englisch (`docs/MANUAL.md`) mit Bildschirmfotos.

## 1.5.0 – 18.12.2026
- Anlegen: Vorschau mit Zahl der Spiele, Dauer und voraussichtlichem Ende, folgt jeder Änderung.
- Zufällige Gruppenauslosung sichtbar, mit „🎲 Neu auslosen“; gespeichert wird genau die angezeigte Einteilung.
- Pause zwischen den Spielen mit 1 Minute vorbelegt.

## 1.4.0 – 17.12.2026
- Neue Farbe „Bunt“ (Regenbogen-Trikot) in App, Siegerbild und PDF.
- Startzeit-Vorschlag beim Anlegen: jetzt, aufgerundet auf die nächsten 5 Minuten.
- Ergebnis-Reiter: Punkte und Torverhältnis hinter jeder Mannschaft; K.-o.-Reiter heißt „Finalrunde“.
- Siegerbild mit realistischem Ball wie im App-Icon.

## 1.3.0 – 17.12.2026
- 16 Farben, eine eigene je Mannschaft; die Farbwahl bietet nur freie Farben an.
- Trikot-Rand passt sich an Hell/Dunkel an.

## 1.2.0 – 16.12.2026
- Gerechteste Spielreihenfolge für „jeder gegen jeden“ nach der Fachliteratur: längste Mindestpause, fairer Zwischenstand, gleich ausgeruhte Gegner (Details: `docs/spielplan-fairness.md`).
- Für 3 bis 16 Mannschaften werden die Bestwerte aus der Literatur erreicht; Gruppen bekommen je Gruppe die Bestfolge.

## 1.1.0 – 16.12.2026
- Neues Logo (Turnierbaum mit Trikotfarben, der auf einen Fußball zuläuft), als App-Icon in allen Größen.
- Spielzeit und Pause mit großen −/+-Knöpfen und Schnellwahl; Hell/Dunkel „Automatisch“.

## 1.0.0 – 16.12.2026
- Erste stabile Version: 3–16 Mannschaften mit Trikotfarbe, jeder gegen jeden oder Gruppen mit K.-o.-Runde, Platzierungsspiele.
- Uhr im Vollbild mit Endsignal, Tabellen mit direktem Vergleich, Siebenmeterschießen, Turnierbaum.
- Siegerbild zum Teilen, PDF-Auswertung, Turniere duplizieren, bearbeiten, sichern.

## 0.4.0 – 16.12.2026
- Trikotfarben statt Pflicht-Namen, Siegerbild im Stadionlook, Entscheidungs-Siebenmeterschießen bei Gleichstand.

## 0.2.0 – 15.12.2026
- Weitere Runden mit eigener Spielzeit und Tageswertung; Start mit vier Mannschaften.

## 0.1.0 – 15.12.2026
- Erste Version: Spielplan, Uhr mit Endsignal, Tabellen, K.-o.-Runde, PDF – installierbare Web-App, offline.
