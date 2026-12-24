# TurnierApp – Hinweise für Claude Code

Web-App zum Ausrichten von Fußballturnieren am Handy: Spielplan, Uhr mit Tönen, Tabellen,
K.-o.-Runde, PDF. Ein Bediener, ein Platz, offline, alle Daten bleiben auf dem Gerät.
Funktionsumfang: `README.md`.

## Befehle

    npm ci
    npm test                              # alle Tests (node --test, jsdom)
    node --test test/tabelle.test.js      # eine Testdatei
    npm run build                         # → dist/ (nicht eingecheckt)

Node 22 wie in der CI. Ist Node auf dem Rechner nur in einem Container vorhanden, dort ausführen.

## Veröffentlichung

- **Jeder Push auf `main` geht nach bestandenen Tests sofort live** (GitHub Pages), eine
  Zwischenstufe gibt es nicht. Deshalb nie direkt auf `main` arbeiten, sondern Branch und Pull Request.
- Pull Requests lösen keine CI aus: `npm test` und `npm run build` vorher selbst ausführen.
- Neue Version: `package.json` und `package-lock.json` anheben und oben in `CHANGELOG.md` einen
  Abschnitt `## x.y.z – TT.MM.JJJJ` ergänzen. Jede Version wird auch ein GitHub-Release (`vX.Y.Z`),
  das nicht automatisch entsteht.

## Aufbau

- `src/core/`: reine Logik ohne DOM. `speicher.js` bekommt den Speicher als Parameter.
- `src/ui/`: Oberfläche, PDF, Siegerbild, Ton, Wachhalten. `app.js` enthält Router und Taktgeber.
- `src/main.js`: Einstieg, verbindet die App mit den echten Browserdiensten.
- `build.mjs`: bündelt alles in eine `index.html`, dazu Manifest, Icons und Service Worker.
- `test/helfer-ui.js` startet die App in jsdom mit steuerbarer Zeit, `test/hilfe.js` baut kleine Turniere.
- Reines JavaScript (ES-Module) ohne Framework.

## Regeln

- **Gespeicherte Turniere müssen lesbar bleiben.** Ändert sich das Datenformat, ältere Stände in
  `parseTurnier` (`src/core/speicher.js`) nachziehen und testen. Beschädigte Daten nie überschreiben.
  Farb-`id`s sind gespeichert und bleiben stabil.
- **Die Uhr rechnet nur aus Zeitstempeln**, nie mit gezählten Takten. Neuladen darf weder Restzeit
  noch laufendes Turnier verlieren.
- Operationen in `src/core/turnier.js` liefern ein neues Turnier-Objekt und verändern das alte nicht.
- **Sichtbare Texte nur in `src/core/sprache.js`**, immer deutsch und englisch. Auch PDF und
  Siegerbild müssen in beiden Sprachen stimmen.
- Keine Server, Konten oder Fremdaufrufe zur Laufzeit. Klänge entstehen per Web Audio, nicht aus Dateien.
- Ziel sind Safari ab iOS 16.4 und Chrome auf Android. Ton gibt iOS erst nach einer Berührung frei.
- Bedienung mit einer Hand: Knöpfe mindestens 48 px (nur `button.klein` 40 px), hoher Kontrast, hell und dunkel.
- Code, Bezeichner, Kommentare, Commits und Doku auf Deutsch mit echten Umlauten in Texten.
- Das Repo ist öffentlich: keine privaten Daten, Beispielmannschaften erfinden.

## Vor dem Abschluss

- Zu geänderter Logik gehört ein Test.
- Ändert sich die Bedienung, `docs/ANLEITUNG.md` **und** `docs/MANUAL.md` anpassen.
- Ton, Wachhalten, Teilen-Menü und Installation zeigt nur ein echtes Handy. Nicht als geprüft
  melden, sondern die passenden Punkte aus `docs/TESTLISTE.md` nennen.

## Mehr dazu

- `docs/superpowers/specs/`: Entwürfe mit Zielen und Nicht-Zielen. Ältere Stände sind teils überholt
  (z. B. „Neunmeter“, „nur Deutsch“); im Zweifel gilt der Code.
- `docs/spielplan-fairness.md`: lesen, bevor die Spielreihenfolge geändert wird.
