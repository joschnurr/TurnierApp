# Englisch in der App und Anleitung DE/EN (1.6.0)

## Wozu
Die App soll auch auf Englisch bedienbar sein. Dazu kommt eine vollständige Anleitung im Repo,
auf Deutsch und Englisch. Eine Hilfe-Seite in der App ist nicht gewünscht.

## Entscheidungen (vom User bestätigt, 22.12.2026)
- **Sprachwahl unter ⚙️ Einstellungen**: Automatisch (folgt dem Handy: Deutsch, wenn die erste
  Sprache des Geräts Deutsch ist, sonst Englisch), Deutsch, English. Gespeichert wie das Thema im
  localStorage (`turnierapp.sprache`).
- **Alles wechselt mit:** Oberfläche, Fehlermeldungen, Farbnamen, Spieltitel, PDF, Siegerbild,
  Dateinamen.

## Umsetzung
- `src/core/sprache.js`: alle Texte, je Eintrag `[deutsch, englisch]`, Text oder Funktion der
  Werte; `t(schluessel, …)`, aktive Sprache als Modulzustand (Vorgabe Deutsch, so bleiben die
  Kerntests unverändert), `ermittleSprache`, `datumText` (24.12.2026 / 24/12/2026).
- `src/ui/sprachwahl.js`: Wahl laden, speichern, anwenden (auch `lang` am `<html>`).
- Farben haben `name` (deutsch) und `en`; `farbName` wählt, `farbeAusName` erkennt beide.
- Gespeichert wird weiter nur, was der Nutzer eingibt. Mannschaften ohne Namen heißen nach der
  Farbe in der Sprache beim Anlegen (der Name steht im Turnier). Beim Bearbeiten wird ein solcher
  Farbname in beiden Sprachen als „kein eigener Name“ erkannt.
- Englische Fußballbegriffe: Round robin, Semi-final, 3rd place play-off, penalty shoot-out
  („pens“), Tabelle Pos/P/W/D/L/Goals/GD/Pts.

## Tests
`test/sprache.test.js`: Tabelle vollständig (gleiche Art und Werte je Eintrag), Wahl auto/de/en,
englische Kernausgaben, Umschalten in der Oberfläche mit Speicherung, keine deutschen Reste auf
allen Seiten auf Englisch. Der UI-Helfer simuliert ein deutsches Handy (jsdom meldet sonst en-US).

## Anleitung
`docs/ANLEITUNG.md` und `docs/MANUAL.md`, gleich gegliedert, Bildschirmfotos je Sprache in
`docs/bilder/{de,en}/` (Chromium, 390 × 844, Beispielturnier aus `.superpowers/beispiel.mjs`).
