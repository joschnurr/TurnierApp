# TurnierApp 0.1.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Installierbare, offline lauffähige Web-App für Fußballturniere (Spielplan, Uhr mit Tönen, Tabellen, K.-o., PDF-Auswertung), bedient am Handy.

**Architecture:** Reine Logik in `src/core/` (ohne DOM, vollständig getestet), Oberfläche in `src/ui/` (DOM, jsdom-getestet), gebündelt mit esbuild zu `dist/index.html` plus Manifest, Service Worker und Icons. Daten in `localStorage`. Bereitstellung über GitHub Pages per Actions-Workflow.

**Tech Stack:** JavaScript (ES2022, ESM), esbuild 0.24.0, node --test + jsdom 25.0.1, jsPDF 3.x, Web Audio, Screen Wake Lock (+ nosleep.js 0.12.0 als Ersatz).

**Spec:** `docs/superpowers/specs/2026-12-15-turnierapp-design.md`

## Global Constraints

- Läuft in Safari iOS 16.4+ und Chrome Android, als Homescreen-App installierbar, danach vollständig offline.
- Oberfläche komplett Deutsch, korrekte Umlaute; große Knöpfe (min. 48 px), hoher Kontrast.
- Keine Server, keine Konten, keine Fremdaufrufe zur Laufzeit; alle Klänge per Web Audio erzeugt (keine Tondateien).
- Keine privaten Daten im öffentlichen Repo; Beispielmannschaften erfunden.
- Tabelle: Punkte 3/1/0 → Tordifferenz → erzielte Tore → direkter Vergleich → Los (Bediener).
- Unentschieden im K.-o.-Spiel → Neunmeterschießen, keine Verlängerung. Keine Halbzeiten.
- Datenmodell trägt `platz` (Spielfeld) je Spiel, immer `1` in 0.1.0.
- Tests: `docker exec -u abc -w /home/johannes/TurnierApp code-server npm test` (Node 22 nur im Container code-server).
- Commits: deutscher Fließtext mit Begründung (Stil wie NetPort Doku), Ende mit `Co-Authored-By`-Zeile laut Sitzungsvorgabe.

## Gemeinsames Datenmodell (gilt für alle Tasks)

```js
// Turnier
{ formatVersion: 1, id, name, datum: 'YYYY-MM-DD', start: 'HH:MM',
  spielzeitSek: 420, pauseSek: 120,
  modus: 'liga' | 'gruppen-ko', gruppenAnzahl: 1 | 2 | 4,
  finale: boolean,              // nur liga: Finale 1. gegen 2.
  platzierungsspiele: boolean,  // nur gruppen-ko mit 2 Gruppen
  teams: [{ id, name }], gruppen: { A: [teamId, …], B: […] },
  spiele: [Spiel], los: { A: [teamId, …] },  // Los-Reihenfolge bei unauflösbarem Gleichstand
  uhr: null | { spielId, dauerMs, laufSeit: number|null, verbrauchtMs } }
// Spiel
{ id: 'g1'|'k1'…, phase: 'gruppe'|'vf'|'hf'|'p7'|'p5'|'p3'|'finale', gruppe: 'A'|null, platz: 1,
  heim: Ref, gast: Ref, heimTeam: teamId|null, gastTeam: teamId|null,  // fest ab Anpfiff
  tore: [h, g] | null, neunmeter: [h, g] | null, status: 'offen'|'laeuft'|'beendet' }
// Ref
{ team: id } | { gruppe: 'A', rang: 1 } | { sieger: spielId } | { verlierer: spielId }
// Toneinstellungen (global, localStorage 'turnierapp.toene')
{ endKlang: 'pfiff'|'hupe'|'gong', countdownSek: 10, countdownKlang: 'piep'|'klick'|'holz', lautstaerke: 0.8 }
```

Gruppen 1, 2 oder 4 (Ruling: 3 Gruppen brauchen „beste Zweite“-Regeln, die die Spec nicht festlegt – 0.1.0 bietet 1/2/4 an; kostet: wer 3 Gruppen will, wartet auf 0.2).

## Review Focus

1. Neuladen/Schließen während eines laufenden Spiels → Uhr läuft danach mit der richtigen Restzeit weiter (Test in Task 2 + Task 6).
2. Gruppenergebnis wird korrigiert, nachdem ein K.-o.-Spiel schon angepfiffen ist → feste Paarung bleibt, Spiel wird als `konflikt` markiert statt still getauscht (Test in Task 5).
3. Ungerade Mannschaftszahl (5, 7) → spielfrei statt Phantomspiele, jede Mannschaft gleich viele Spiele (Test in Task 3).
4. Leere oder doppelte Mannschaftsnamen → Einrichten verweigert mit Meldung (Test in Task 8).
5. App war im Hintergrund und überspringt Countdown-Sekunden → höchstens ein Countdown-Ton und genau ein Endsignal, nie doppelt (Test in Task 2).

---

### Task 1: Projektgerüst und Build

**Files:**
- Create: `package.json`, `build.mjs`, `src/index.html`, `src/main.js`, `src/style.css`, `.gitignore` (node_modules, dist, .superpowers), `README.md`, `test/build.test.js`

**Interfaces:**
- Produces: `build(outDir = 'dist') → Promise<{ html: string }>`; schreibt `dist/index.html` (CSS+JS inline wie NetPort Doku `build.mjs`, Platzhalter `/*CSS*/` und `/*JS*/`), definiert `__TURNIER_STAND__ = { version, commit, datum }`.
- `package.json`: `"name": "turnierapp"`, `"version": "0.1.0"`, `"type": "module"`, scripts `test: node --test "test/*.test.js"`, `build: node build.mjs`; devDependencies esbuild 0.24.0, jsdom 25.0.1.

- [ ] **Step 1:** `git init` in `/home/johannes/TurnierApp`, Spec und Plan liegen schon dort.
- [ ] **Step 2: Failing test** `test/build.test.js`: `build(tmpDir)` liefert HTML mit `<html lang="de">`, `<meta name="viewport"`, ohne `/*JS*/`-Platzhalter, und mit dem Text `0.1.0`.
- [ ] **Step 3:** Run `npm test` → FAIL (build.mjs fehlt).
- [ ] **Step 4:** `npm install` im Container, `build.mjs` und Minimal-`main.js` (zeigt Titel „TurnierApp“ und Version) schreiben.
- [ ] **Step 5:** Run `npm test` → PASS. Commit „Projektgerüst …“.

### Task 2: Uhr und Tonsignale (rein)

**Files:** Create `src/core/uhr.js`, `test/uhr.test.js`

**Interfaces:**
- Produces:
  - `neueUhr(spielId, dauerMs) → Uhr` (`laufSeit: null, verbrauchtMs: 0`)
  - `starte(uhr, jetzt) → Uhr`, `pausiere(uhr, jetzt) → Uhr` (beide idempotent)
  - `restMs(uhr, jetzt) → number` (nie < 0), `abgelaufen(uhr, jetzt) → boolean`
  - `faelligeSignale(vorherMs, jetztMs, countdownSek) → Array<{ art: 'tick'|'ende', sek?: number }>` – Restzeiten vor/nach einem Anzeigetakt; `tick` (mit `sek` = unterschrittene ganze Sekunde, die kleinste bei Sprüngen) wenn eine ganze Sekunde 1…countdownSek unterschritten wurde (höchstens EIN tick je Aufruf), `ende` genau beim Übergang auf 0 (dann kein tick im selben Aufruf).

- [ ] **Step 1: Failing tests:**
  - `restMs` nach `starte(t=0)` bei `t=61_000` und `dauerMs=420_000` → `359_000`; nach `pausiere(t=61_000)` bei `t=500_000` → `359_000`.
  - Wiederherstellung: Uhr als JSON serialisiert und zurückgelesen, `restMs` identisch (Review Focus 1).
  - `faelligeSignale(10_400, 9_900, 10)` → `[{art:'tick', sek:10}]`; `(10_400, 9_900, 0)` → `[]`; `(5_200, 1_100, 10)` → `[{art:'tick', sek:2}]` (Sprung, nur einer – Review Focus 5); `(1_200, 900, 10)` → `[{art:'tick', sek:1}]`; `(800, 0, 10)` → `[{art:'ende'}]`; `(0, 0, 10)` → `[]`; `(30_000, 0, 10)` → `[{art:'ende'}]`.
  - `countdownSek` größer als Spielzeit → tick schon in der ersten Sekunde, kein Fehler.
- [ ] **Step 2:** Run → FAIL. **Step 3:** implementieren (Zeit nur aus Zeitstempeln). **Step 4:** Run → PASS. **Step 5:** Commit.

### Task 3: Gruppenphase – Einteilung, Spielplan, Anstoßzeiten

**Files:** Create `src/core/spielplan.js`, `test/spielplan.test.js`

**Interfaces:**
- Produces:
  - `teileGruppen(teamIds, anzahl, zufall = Math.random) → { A: [...], … }` (Größen unterscheiden sich höchstens um 1; Schlange A,B,B,A… nicht nötig – reihum)
  - `jederGegenJeden(teamIds) → Array<[heimId, gastId]>` (Kreismethode, spielfrei bei ungerader Zahl wird ausgelassen)
  - `gruppenSpiele(gruppen) → Spiel[]` (phase 'gruppe', ids `g1…`, verschränkt: abwechselnd Gruppen, Reihenfolge so, dass keine Mannschaft zweimal direkt hintereinander spielt, wo möglich)
  - `anstosszeiten(turnier) → Map<spielId, 'HH:MM'>` (start + i·(spielzeit+pause))
  - `verschiebe(spiele, spielId, nachIndex) → Spiel[]` (Handänderung der Reihenfolge)

- [ ] **Step 1: Failing tests:**
  - `jederGegenJeden` mit 4 Teams → 6 Paarungen, jedes Paar genau einmal; mit 5 → 10, jede Mannschaft 4 Spiele, kein `null` (Review Focus 3); mit 7 → 21.
  - `teileGruppen` 8 Teams, 2 Gruppen → je 4; 7 Teams → 4/3; alle Teams genau einmal.
  - `gruppenSpiele` für 2×4 → 12 Spiele, keine Mannschaft in zwei aufeinanderfolgenden Spielen.
  - `anstosszeiten` start '10:00', 420 s + 120 s → Spiel 3 um '10:18'.
  - `verschiebe` erhält alle Spiele, nur die Reihenfolge ändert sich.
- [ ] **Steps 2–5:** FAIL → implementieren → PASS → Commit.

### Task 4: Tabelle

**Files:** Create `src/core/tabelle.js`, `test/tabelle.test.js`

**Interfaces:**
- Produces: `tabelle(turnier, gruppe) → { zeilen: [{ teamId, sp, s, u, n, tore, gegen, diff, punkte, rang }], offen: Array<teamId[]> }` – nur Spiele mit `status 'beendet'`; `offen` listet Gleichstandsgruppen, die erst das Los (`turnier.los[gruppe]`) auflöst und noch nicht aufgelöst sind. `gruppeFertig(turnier, gruppe) → boolean`.

- [ ] **Step 1: Failing tests:** Punkte 3/1/0; Reihenfolge nach Punkten, dann Diff, dann Tore; direkter Vergleich entscheidet bei Gleichheit in allen drei (zwei Teams: Sieger des direkten Duells vorn; drei Teams: Mini-Tabelle); vollständiger Gleichstand → `offen` enthält die Teams, mit `los` gesetzt → Reihenfolge laut `los`, `offen` leer; unbeendete Spiele zählen nicht.
- [ ] **Steps 2–5:** FAIL → implementieren → PASS → Commit.

### Task 5: K.-o.-Phase und Endplatzierung

**Files:** Create `src/core/ko.js`, `test/ko.test.js`

**Interfaces:**
- Consumes: `tabelle`, `gruppeFertig` (Task 4).
- Produces:
  - `koSpiele(turnier) → Spiel[]` (ids `k1…`, Reihenfolge):
    - liga + finale: `finale` {gruppe A rang 1} – {A rang 2}
    - 2 Gruppen: (`p7` 4A–4B, `p5` 3A–3B nur wenn `platzierungsspiele` und beide Gruppen den Rang haben), `hf` 1A–2B, `hf` 1B–2A, `p3` Verlierer HF1–Verlierer HF2, `finale` Sieger HF1–Sieger HF2
    - 4 Gruppen: `vf` 1A–2B, 1B–2A, 1C–2D, 1D–2C, dann `hf` (Sieger VF1–VF3, VF2–VF4), `p3`, `finale`
  - `loeseAuf(turnier, ref) → teamId|null` (Gruppenrang erst, wenn Gruppe fertig und ohne `offen`; Sieger/Verlierer erst nach Ende inkl. Neunmeter)
  - `sieger(spiel) → teamId|null`, `verlierer(spiel) → teamId|null`
  - `konflikt(turnier, spiel) → boolean` – angepfiffenes/beendetes Spiel, dessen feste `heimTeam/gastTeam` nicht mehr zu `loeseAuf` passen
  - `endplatzierung(turnier) → Array<{ rang, teamId }>` (liga ohne Finale = Tabelle; mit K.-o. aus Finale/p3/p5/p7, übrige gleichrangig nach Ausscheiden, Gruppenletzte nach Gruppenrang)

- [ ] **Step 1: Failing tests:** 8 Teams/2 Gruppen/Platzierung an → 6 K.-o.-Spiele in Reihenfolge p7, p5, hf, hf, p3, finale (gesamt mit Gruppe 18); ohne Platzierung → 4; Platzhalter lösen erst nach fertiger Gruppe auf; Unentschieden mit `neunmeter [4,3]` → Heim Sieger; Unentschieden ohne Neunmeter → `sieger null`; Gruppenergebnis nach Anpfiff des HF geändert → `konflikt true` und `heimTeam` unverändert (Review Focus 2); `endplatzierung` für komplettes 8er-Turnier → Ränge 1–8 eindeutig.
- [ ] **Steps 2–5:** FAIL → implementieren → PASS → Commit.

### Task 6: Turnier-Operationen und Speicher

**Files:** Create `src/core/turnier.js`, `src/core/speicher.js`, `test/turnier.test.js`, `test/speicher.test.js`

**Interfaces:**
- Consumes: Tasks 2–5.
- Produces:
  - `neuesTurnier(e) → Turnier` (e: name, datum, start, spielzeitSek, pauseSek, modus, gruppenAnzahl, finale, platzierungsspiele, teamNamen, zufall?) – Standard bei 8 Teams: gruppen-ko, 2 Gruppen, platzierungsspiele true. Wirft `Error` mit deutscher Meldung bei < 3 oder > 16 Teams, leerem oder doppeltem Namen (Groß/Klein egal).
  - `pruefeEinstellungen(e) → string[]` (Meldungen, leer = gültig) – von UI genutzt.
  - `anpfiff(t, spielId, jetzt) → Turnier` (setzt heimTeam/gastTeam fest, status 'laeuft', `uhr` neu oder fortgesetzt), `pause(t, jetzt)`, `tor(t, spielId, seite: 'heim'|'gast', delta: 1|-1) → Turnier` (nie < 0), `abpfiff(t, spielId) → Turnier` (status 'beendet', uhr null), `setzeErgebnis(t, spielId, tore, neunmeter?)`, `setzeLos(t, gruppe, teamIds)`, `dupliziere(t, neuerName) → Turnier` (gleiche Teams/Einstellungen, neue ids, keine Ergebnisse)
  - Speicher: `ladeAlle(storage) → Turnier[]`, `speichere(storage, t)`, `loesche(storage, id)`, `exportiere(t) → string` (JSON), `importiere(text) → Turnier` (prüft formatVersion, wirft verständlichen Fehler), Schlüssel `turnierapp.turniere`.
- [ ] **Step 1: Failing tests:** Standardwerte bei 8 Teams; Fehlermeldungen für 2 Teams, leeren Namen, „FC A“/„fc a“; Ablauf anpfiff → 3× tor → pause → JSON-Runde durch Speicher (Fake-Storage-Objekt) → Uhr-Rest gleich (Review Focus 1) → abpfiff → Tabelle zählt das Spiel; `tor` -1 bei 0 bleibt 0; `importiere('{"x":1}')` wirft „keine TurnierApp-Datei“; `dupliziere` ohne Ergebnisse.
- [ ] **Steps 2–5:** FAIL → implementieren → PASS → Commit.

### Task 7: Töne und Wachhalten

**Files:** Create `src/core/klaenge.js`, `src/ui/toene.js`, `src/ui/wach.js`, `test/klaenge.test.js`, `test/wach.test.js`

**Interfaces:**
- Produces:
  - `klangPlan(name) → Array<{ typ: OscillatorType, freq: number, bis?: number, start: number, dauer: number, lautstaerke: number }>` für `pfiff` (zwei Triller ~2,8 kHz, gesamt ~1,2 s), `hupe` (Sägezahn ~420 Hz, 1,5 s), `gong` (Sinus 520 Hz + 1040 Hz, abklingend 2,5 s), `piep` (Sinus 1 kHz, 0,12 s), `klick` (Rechteck 2 kHz, 0,03 s), `holz` (Dreieck 800 Hz, 0,08 s), `piep-letzter` (1,5 kHz, 0,4 s).
  - `toene.js`: `freischalten()` (AudioContext anlegen/resume beim ersten Tippen, `navigator.audioSession.type = 'playback'` wenn vorhanden), `spiele(name, lautstaerke)`, `ladeToene()/speichereToene()` (Schlüssel `turnierapp.toene`, Standard aus Datenmodell).
  - `wach.js`: `halteWach() → Promise<'wakelock'|'video'|'nichts'>`, `loesen()`; versucht `navigator.wakeLock.request('screen')`, bei Fehler/Fehlen nosleep.js; fordert nach `visibilitychange` (wieder sichtbar) erneut an.
- [ ] **Step 1: Failing tests:** jeder Klangname liefert einen nichtleeren Plan mit Dauer > 0, unbekannter Name wirft; `halteWach` mit Fake-`navigator.wakeLock` → `'wakelock'`, mit werfendem → `'video'` (nosleep gestubbt), nach `visibilitychange` erneute Anforderung.
- [ ] **Steps 2–5:** FAIL → implementieren (`npm install nosleep.js@0.12.0`) → PASS → Commit.

### Task 8: Oberfläche – Turnierliste und Einrichten

**Files:** Create `src/ui/app.js` (Hash-Router: `#/`, `#/neu`, `#/t/<id>`, `#/t/<id>/spiel/<sid>`, `#/toene`), `src/ui/liste.js`, `src/ui/einrichten.js`; Modify `src/main.js`, `src/style.css`; Test `test/ui-einrichten.test.js`, Helfer `test/helfer-ui.js` (jsdom-Fenster, Fake-Storage, wie NetPort Doku)

**Interfaces:**
- Consumes: `neuesTurnier`, `pruefeEinstellungen`, Speicher (Task 6).
- Produces: `starteApp(fenster, { storage, jetzt }) → { navigiere(hash) }`.
- Einrichten-Formular: Name, Datum (heute), Startzeit, Spielzeit (mm:ss, Standard 7:00), Pause (mm:ss, Standard 2:00), Mannschaften als Liste mit +/-, Modus, Gruppen (1/2/4), Finale/Platzierungsspiele je nach Modus, Auslosung „zufällig“ oder „von Hand“ (Teams per Antippen den Gruppen zuweisen).
- Liste: Turniere mit Datum, Öffnen, Duplizieren, Löschen (mit Rückfrage), Sicherung exportieren/importieren.

- [ ] **Step 1: Failing tests:** 8 Namen eingeben → Speichern → Turnier im Storage mit 18 Spielen und Ansicht `#/t/<id>`; doppelter Name → Meldung sichtbar, nichts gespeichert (Review Focus 4); Spielzeit „7:30“ → `spielzeitSek 450`.
- [ ] **Steps 2–5:** FAIL → implementieren → PASS → Commit.

### Task 9: Oberfläche – Spielplan, Tabellen, Ergebnisse

**Files:** Create `src/ui/plan.js`, `test/ui-plan.test.js`

**Interfaces:**
- Consumes: `anstosszeiten`, `verschiebe`, `tabelle`, `loeseAuf`, `konflikt`, `setzeErgebnis`, `setzeLos`.
- Reiter „Spielplan“ (Uhrzeit, Paarung mit aufgelösten Namen oder Platzhaltertext „1. Gruppe A“, „Sieger HF 1“, Ergebnis, ▶ zur Uhr, ✎ korrigieren, ↑/↓ verschieben solange offen; Konflikt-Spiele rot mit Hinweis), Reiter „Tabellen“ (je Gruppe, offener Gleichstand → Knopf „Los entscheiden“ mit Reihenfolge-Auswahl), Reiter „Ergebnis“ (Endplatzierung, Knopf „PDF erstellen“).
- [ ] **Step 1: Failing tests:** Platzhaltertext vor Gruppenende, Teamname danach; Ergebnis korrigieren aktualisiert Tabelle; Gleichstand zeigt Los-Knopf und nach Auswahl die Reihenfolge; ↑ verschiebt Spiel und Anstoßzeiten ändern sich.
- [ ] **Steps 2–5:** FAIL → implementieren → PASS → Commit.

### Task 10: Oberfläche – Uhr (Vollbild)

**Files:** Create `src/ui/uhr-ansicht.js`, `src/ui/toene-ansicht.js`, `test/ui-uhr.test.js`

**Interfaces:**
- Consumes: `restMs`, `faelligeSignale` (Task 2), `anpfiff/pause/tor/abpfiff` (Task 6), `spiele`, `freischalten`, `halteWach` (Task 7).
- Anzeige: Restzeit mm:ss sehr groß (min. 30 vw), Paarung, Spielstand mit großen +/- je Seite, Start/Pause, „Abpfiff übernehmen“; Takt `requestAnimationFrame`/250-ms-Intervall, Signale aus `faelligeSignale` (tick → countdownKlang, letzte Sekunde → `piep-letzter`, ende → endKlang); bei 0 blinkt die Anzeige, Ergebnis bleibt bis „Abpfiff übernehmen“ (dann bei K.-o. mit Unentschieden Neunmeter-Eingabe). Nach Ende: „Nächstes Spiel“.
- Ton-Ansicht `#/toene`: Endsignal, Countdown-Sekunden (0–30), Countdown-Klang, Lautstärke, je ▶ Probehören; Hinweis „iPhone: Lautstärketasten und Stummschalter prüfen“.
- Beim Öffnen der Uhr `halteWach()`, beim Verlassen `loesen()`; Zustand nach jeder Änderung gespeichert.
- [ ] **Step 1: Failing tests (Fake-Zeit, Fake-Töne):** Spielzeit 420 s, countdownSek 10, Fake-Zeit in 250-ms-Schritten bis 425 s → genau 10 Countdown-Töne (bei 10…2 Rest der countdownKlang, bei 1 `piep-letzter`) und genau ein Endsignal; Neuaufbau der Ansicht mitten im Spiel (Reload-Simulation) zeigt richtige Restzeit; Tor +1 Heim speichert sofort; K.-o.-Unentschieden verlangt Neunmeter vor Übernahme.
- [ ] **Steps 2–5:** FAIL → implementieren → PASS → Commit.

### Task 11: PDF-Auswertung und Teilen

**Files:** Create `src/core/auswertung.js`, `src/ui/pdf.js`, `test/auswertung.test.js`, `test/pdf.test.js`

**Interfaces:**
- Consumes: `endplatzierung`, `tabelle`, `anstosszeiten`.
- Produces: `auswertung(turnier) → { titel, datum, platzierung: [{rang, name}], tabellen: [{gruppe, zeilen}], spiele: [{zeit, phaseText, heim, gast, ergebnis}] }` (Ergebnis z. B. `2:2 (4:3 n. N.)`); `erstellePdf(turnier) → Blob` (jsPDF A4 hoch, Seite 1 Platzierung + Tabellen, danach Spiele, Kopf- und Fußzeile mit Seitenzahl); `teile(blob, dateiname)` → `navigator.share({ files })` wenn `canShare`, sonst Download. Dateiname `Turnier_<Name>_<Datum>.pdf` (Sonderzeichen ersetzt).
- [ ] **Step 1: Failing tests:** `auswertung` für komplettes 8er-Turnier: 8 Platzierungen, 2 Tabellen, 18 Spiele, Neunmeter-Text; Umlaute bleiben erhalten; `erstellePdf` liefert Blob mit Typ `application/pdf` und beginnt mit `%PDF`.
- [ ] **Steps 2–5:** FAIL → implementieren (`npm install jspdf@3`) → PASS → Commit.

### Task 12: Installierbar und offline

**Files:** Create `src/manifest.webmanifest`, `src/sw.js`, `scripts/icons.mjs` (minimaler PNG-Encoder mit zlib: grüner Kreis, weißes Ball-Symbol), `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png` (180); Modify `build.mjs`, `src/index.html`, `src/main.js`; Test `test/build.test.js`

**Interfaces:**
- `build()` kopiert Manifest, Icons und `sw.js` nach `dist/`; `sw.js` cacht `./`, `index.html`, Manifest, Icons unter Cache-Name `turnierapp-<version>-<commit>` und löscht alte Caches; `main.js` registriert `sw.js` nur unter `https:`/`localhost`.
- `index.html`: `<link rel="manifest">`, `apple-touch-icon`, `apple-mobile-web-app-capable`, `theme-color`.
- [ ] **Step 1: Failing tests:** dist enthält alle Dateien; Manifest `display: "standalone"`, `lang: "de"`, Icons 192/512; `sw.js` enthält den Cache-Namen mit Version.
- [ ] **Steps 2–5:** FAIL → implementieren → PASS → Commit.

### Task 13: Veröffentlichen

**Files:** Create `.github/workflows/pages.yml` (npm ci → npm test → npm run build → upload-pages-artifact `dist` → deploy-pages, bei Push auf `main`), `docs/TESTLISTE.md` (Handtest am iPhone/Android: Installieren, Offline, Ton mit Stummschalter, Bildschirm bleibt an, PDF teilen); Modify `README.md`

- [ ] **Step 1:** Repo `joschnurr/TurnierApp` öffentlich anlegen (gh im Container code-server), Remote per SSH, Push mit `GIT_SSH_COMMAND` (Schlüssel `~/.ssh/id_ed25519_github`), Pages auf „GitHub Actions“ stellen (`gh api -X POST repos/joschnurr/TurnierApp/pages -f build_type=workflow`).
- [ ] **Step 2:** Workflow-Lauf abwarten. Expected: grün, Seite unter `https://joschnurr.github.io/TurnierApp/` liefert 200 und Manifest.
- [ ] **Step 3:** Homer-Kachel „TurnierApp“ in `smarthome/stacks/homer/assets/config.yml` (Gruppe wie NetPort Doku), URL der GitHub-Pages-Seite.
- [ ] **Step 4:** Tag `v0.1.0` + GitHub-Release mit Kurzbeschreibung.
