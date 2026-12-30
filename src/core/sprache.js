// Sprache der Oberfläche, des PDFs und des Siegerbilds: Deutsch oder Englisch. Alle sichtbaren
// Texte stehen hier, je Eintrag [deutsch, englisch] – ein Text ist eine Zeichenkette oder eine
// Funktion der Werte, die er braucht. Rein, ohne DOM; die gewählte Sprache gilt für die ganze App.

export const SPRACHEN = ['de', 'en'];
let aktiv = 'de';

export const sprache = () => aktiv;
export function setzeSprache(code) { aktiv = SPRACHEN.includes(code) ? code : 'de'; }

// Wahl „auto“ folgt den Spracheinstellungen des Geräts: Deutsch, wenn dort zuerst Deutsch steht,
// sonst Englisch.
export function ermittleSprache(wahl, sprachenDesGeraets = []) {
  if (SPRACHEN.includes(wahl)) return wahl;
  const erste = [...sprachenDesGeraets].find(Boolean) ?? '';
  return /^de\b/i.test(erste) ? 'de' : 'en';
}

const rangEn = (n) => `${n}${[11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const mehrzahl = (n, eins, viele) => (n === 1 ? eins : viele);

const TEXTE = {
  // Allgemein
  zurueck: ['Zurück', 'Back'],
  abbrechen: ['Abbrechen', 'Cancel'],
  speichern: ['Speichern', 'Save'],
  einstellungen: ['Einstellungen', 'Settings'],
  version: [(v) => `Version ${v}`, (v) => `Version ${v}`],
  min: ['min', 'min'],
  minuten: [(m) => `${m} Minuten`, (m) => `${m} minutes`],
  standardTurnier: ['Turnier', 'Tournament'],

  // Spiele, Phasen, Platzhalter
  vf: ['Viertelfinale', 'Quarter-final'],
  hf: ['Halbfinale', 'Semi-final'],
  p7: ['Spiel um Platz 7', '7th place play-off'],
  p5: ['Spiel um Platz 5', '5th place play-off'],
  p3: ['Spiel um Platz 3', '3rd place play-off'],
  finale: ['Finale', 'Final'],
  runde: [(n) => `Runde ${n}`, (n) => `Round ${n}`],
  jederGegenJeden: ['Jeder gegen jeden', 'Round robin'],
  gruppe: [(g) => `Gruppe ${g}`, (g) => `Group ${g}`],
  gruppeRang: [(rang, g) => `${rang}. Gruppe ${g}`, (rang, g) => `${rangEn(rang)} Group ${g}`],
  siegerVon: [(titel) => `Sieger ${titel}`, (titel) => `Winner ${titel}`],
  verliererVon: [(titel) => `Verlierer ${titel}`, (titel) => `Loser ${titel}`],
  nachSiebenmeter: [(a, b) => ` (${a}:${b} n. 7m)`, (a, b) => ` (${a}:${b} pens)`],
  spieleUmPlatz5und7: ['Spiele um Platz 5 und 7', '5th and 7th place play-offs'],
  spielUmPlatz5: ['Spiel um Platz 5', '5th place play-off'],
  koRunde: ['K.-o.-Runde', 'Knockout stage'],
  platzierungsspiele: ['Platzierungsspiele', 'Placement matches'],

  // Tabellen
  tabelle: ['Tabelle', 'Table'],
  tageswertung: ['Tageswertung', 'Overall standings'],
  abschlusstabelle: ['Abschlusstabelle', 'Final table'],
  rundeMitZeit: [(n, zeit) => `Runde ${n} · ${zeit} min`, (n, zeit) => `Round ${n} · ${zeit} min`],
  rundeMitZeitPdf: [(n, zeit) => `Runde ${n} (${zeit} min)`, (n, zeit) => `Round ${n} (${zeit} min)`],
  spaltePlatzKurz: ['Pl.', 'Pos'],
  spaltePlatz: ['Platz', 'Place'],
  spalteMannschaft: ['Mannschaft', 'Team'],
  spalteSpiele: ['Sp', 'P'],
  spalteSiege: ['S', 'W'],
  spalteUnentschieden: ['U', 'D'],
  spalteNiederlagen: ['N', 'L'],
  spalteTore: ['Tore', 'Goals'],
  spalteDiff: ['Diff', 'GD'],
  spaltePunkte: ['Pkt', 'Pts'],
  laeuftNoch: [' (läuft)', ' (in progress)'],
  endplatzierung: ['Endplatzierung', 'Final standings'],
  platzierungVorlaeufig: ['Platzierung (vorläufig)', 'Standings (provisional)'],
  tageswertungVor: ['Tageswertung: ', 'Overall: '],
  tageswertungStrich: ['Tageswertung – ', 'Overall – '],
  punkteUndTore: [(p, tore) => `${p} Pkt · ${tore}`, (p, tore) => `${p} pts · ${tore}`],

  // Gleichstand und Siebenmeter
  gleichstandReihenfolge: [(namen) => `Gleichstand: ${namen} – Reihenfolge nach Siebenmeterschießen eintragen`,
    (namen) => `Tie: ${namen} – enter the order from the penalty shoot-out`],
  reihenfolgeAntippen: ['Mannschaften in der Reihenfolge antippen, die das Siebenmeterschießen (notfalls das Los) ergeben hat:',
    'Tap the teams in the order decided by the penalty shoot-out (or by drawing lots):'],
  bisher: [(folge) => `Bisher: ${folge}`, (folge) => `So far: ${folge}`],
  gleichstandZwei: [(a, b) => `Gleichstand: ${a} und ${b} – Entscheidungs-Siebenmeterschießen eintragen`,
    (a, b) => `Tie: ${a} and ${b} – enter the deciding penalty shoot-out`],
  losReihenfolge: [(folge) => `Reihenfolge nach Siebenmeterschießen bzw. Los: ${folge}`,
    (folge) => `Order from penalty shoot-out or lots: ${folge}`],
  reihenfolgeAendern: ['✎ Reihenfolge ändern', '✎ Change order'],
  siebenmeterVon: [(name) => `Siebenmeter ${name}`, (name) => `Penalties ${name}`],
  entscheidungTreffer: ['Entscheidungs-Siebenmeterschießen – Treffer eintragen:', 'Deciding penalty shoot-out – enter the goals scored:'],
  gleichstandDurchfuehren: [(namen) => `Gleichstand: ${namen} – bitte ein Entscheidungs-Siebenmeterschießen durchführen. `,
    (namen) => `Tie: ${namen} – please hold a deciding penalty shoot-out. `],
  ergebnisEintragen: ['Ergebnis eintragen ›', 'Enter result ›'],
  entscheidung: [(a, b, x, y) => `${a} – ${b}: Siebenmeterschießen ${x}:${y}`, (a, b, x, y) => `${a} – ${b}: penalty shoot-out ${x}:${y}`],
  entscheidungPdf: [(a, b, x, y) => `Gleichstand ${a} – ${b}: entschieden durch Siebenmeterschießen ${x}:${y}`,
    (a, b, x, y) => `Tie ${a} – ${b}: decided by penalty shoot-out ${x}:${y}`],
  entscheidungBild: [(a, b, x, y) => `${a} vor ${b} nach Siebenmeterschießen ${x}:${y}`,
    (a, b, x, y) => `${a} ahead of ${b} after penalty shoot-out ${x}:${y}`],

  // Startseite
  neuesTurnierKnopf: ['+ Neues Turnier', '+ New tournament'],
  keineTurniere: ['Noch keine Turniere gespeichert.', 'No tournaments saved yet.'],
  defekteDaten: ['Ein Teil der gespeicherten Turniere ist beschädigt und wird nicht angezeigt. Die Daten sind noch da: bitte zuerst sichern.', 'Some of the saved tournaments are damaged and not shown. The data is still there: please back it up first.'],
  defekteSichern: ['Beschädigte Daten sichern', 'Back up damaged data'],
  defekteVerwerfen: ['Verwerfen', 'Discard'],
  defekteVerwerfenFrage: ['Beschädigte Daten endgültig löschen? Das lässt sich nicht rückgängig machen.', 'Delete the damaged data for good? This cannot be undone.'],
  dateiDefekt: ['Beschaedigte_Turnierdaten', 'Damaged_tournament_data'],
  speicherVoll: ['Nicht gespeichert: Der Speicher des Browsers ist voll oder gesperrt. Bitte alte Turniere sichern und löschen.', 'Not saved: the browser storage is full or blocked. Please back up and delete old tournaments.'],
  sicherungImportieren: ['Sicherung importieren…', 'Import backup…'],
  eintragZeile: [(datum, teams, fertig, alle) => `${datum} · ${teams} Mannschaften · ${fertig}/${alle} Spiele`,
    (datum, teams, fertig, alle) => `${datum} · ${teams} teams · ${fertig}/${alle} matches`],
  bearbeiten: ['Bearbeiten', 'Edit'],
  duplizieren: ['Duplizieren', 'Duplicate'],
  sichern: ['Sichern', 'Back up'],
  loeschen: ['Löschen', 'Delete'],
  nameNeuesTurnier: ['Name des neuen Turniers:', 'Name of the new tournament:'],
  kopieName: [(name) => `${name} (Kopie)`, (name) => `${name} (copy)`],
  wirklichLoeschen: [(name) => `„${name}“ wirklich löschen?`, (name) => `Really delete “${name}”?`],
  alsKopieImportieren: [(name) => `„${name}“ ist schon vorhanden. Als Kopie importieren?`, (name) => `“${name}” already exists. Import it as a copy?`],
  keineTurnierDatei: ['Das ist keine TurnierApp-Datei (oder eine neuere Version).', 'This is not a TurnierApp file (or it is from a newer version).'],

  // Einrichten
  neuesTurnier: ['Neues Turnier', 'New tournament'],
  turnierBearbeiten: ['Turnier bearbeiten', 'Edit tournament'],
  turnierAnlegen: ['Turnier anlegen', 'Create tournament'],
  name: ['Name', 'Name'],
  datum: ['Datum', 'Date'],
  anstoss: ['Anstoß', 'Kick-off'],
  spielzeit: ['Spielzeit', 'Match time'],
  pause: ['Pause', 'Break'],
  spielzeitJeSpiel: ['Spielzeit je Spiel', 'Match length'],
  pauseZwischen: ['Pause zwischen den Spielen', 'Break between matches'],
  modus: ['Modus', 'Format'],
  gruppenKo: ['Gruppen + K.-o.-Runde', 'Groups + knockout stage'],
  gruppenAnzahl: [(n) => `${n} Gruppen`, (n) => `${n} groups`],
  gruppen: ['Gruppen', 'Groups'],
  finaleErsterZweiter: [' Finale 1. gegen 2.', ' Final 1st v 2nd'],
  gruppenAuslosen: ['Gruppen auslosen', 'Group draw'],
  zufaellig: [' zufällig', ' random'],
  vonHand: [' von Hand', ' by hand'],
  neuAuslosen: ['🎲 Neu auslosen', '🎲 Draw again'],
  mannschaften: ['Mannschaften', 'Teams'],
  mannschaftPlus: ['+ Mannschaft', '+ Team'],
  hoechstzahl: [(n) => `Höchstzahl ${n} Mannschaften erreicht.`, (n) => `Maximum of ${n} teams reached.`],
  farbeWaehlen: ['– Farbe –', '– Colour –'],
  farbeMannschaft: [(n) => `Farbe Mannschaft ${n}`, (n) => `Colour of team ${n}`],
  nameMannschaft: [(n) => `Name Mannschaft ${n} (optional)`, (n) => `Name of team ${n} (optional)`],
  mannschaftEntfernen: ['Mannschaft entfernen', 'Remove team'],
  vorschau: [(anzahl, dauer, ende) => `${anzahl} Spiele · Dauer ${dauer} · Ende ca. ${ende}`,
    (anzahl, dauer, ende) => `${anzahl} matches · duration ${dauer} · ends about ${ende}`],
  spielzeitFormat: ['Spielzeit bitte als mm:ss eingeben, z. B. 7:00.', 'Please enter the match time as mm:ss, e.g. 7:00.'],
  zeitFeld: [(name) => `${name} (mm:ss)`, (name) => `${name} (mm:ss)`],
  schrittMehr: [(name) => `30 Sekunden mehr (${name})`, (name) => `30 seconds more (${name})`],
  schrittWeniger: [(name) => `30 Sekunden weniger (${name})`, (name) => `30 seconds less (${name})`],
  schnellwahl: [(name) => `${name}: Schnellwahl in Minuten`, (name) => `${name}: quick choice in minutes`],

  // Prüfungen und Fehler (Kern)
  mindestens3: ['Es braucht mindestens 3 Mannschaften.', 'At least 3 teams are needed.'],
  hoechstens16: ['Es gehen höchstens 16 Mannschaften.', 'At most 16 teams are possible.'],
  nameLeer: ['Ein Mannschaftsname ist leer.', 'A team name is empty.'],
  nameDoppelt: [(name) => `Der Name „${name}“ ist doppelt.`, (name) => `The name “${name}” is used twice.`],
  spielzeitPositiv: ['Die Spielzeit muss größer als 0 sein.', 'The match time must be greater than 0.'],
  pauseNegativ: ['Die Pause darf nicht negativ sein.', 'The break must not be negative.'],
  startzeitFehlt: ['Die Startzeit fehlt (Format hh:mm).', 'The start time is missing (format hh:mm).'],
  gruppenAb5: ['Gruppen + K.-o.-Runde gibt es ab 5 Mannschaften.', 'Groups + knockout stage needs at least 5 teams.'],
  gruppen124: ['Es gehen 1, 2 oder 4 Gruppen.', 'Only 1, 2 or 4 groups are possible.'],
  gruppenMindestens: [(g) => `Für ${g} Gruppen braucht es mindestens ${g * 2} Mannschaften (2 je Gruppe).`,
    (g) => `${g} groups need at least ${g * 2} teams (2 per group).`],
  jedeEinerGruppe: ['Jede Mannschaft muss genau einer Gruppe zugeteilt sein.', 'Every team must be in exactly one group.'],
  gruppeMindestens2: ['Jede Gruppe braucht mindestens 2 Mannschaften.', 'Every group needs at least 2 teams.'],
  spielNichtGefunden: ['Spiel nicht gefunden.', 'Match not found.'],
  anderesSpielLaeuft: ['Es läuft noch ein anderes Spiel – erst abpfeifen.', 'Another match is still running – end it first.'],
  spielSchonBeendet: ['Das Spiel ist schon beendet.', 'The match has already ended.'],
  paarungOffen: ['Die Paarung steht noch nicht fest.', 'The pairing is not decided yet.'],
  koUnentschieden: ['Unentschieden im K.-o.-Spiel: bitte das Siebenmeterschießen eintragen.', 'Draw in a knockout match: please enter the penalty shoot-out.'],
  schonBegonnen: ['Es hat schon ein Spiel begonnen – Einstellungen sind nicht mehr änderbar.', 'A match has already started – the settings can no longer be changed.'],
  rundenNurLiga: ['Weitere Runden gibt es nur im Modus „Jeder gegen jeden“.', 'More rounds are only possible in the “Round robin” format.'],
  nichtAlleBeendet: ['Es sind noch nicht alle Spiele beendet.', 'Not all matches have ended yet.'],
  siebenmeterSieger: ['Das Siebenmeterschießen braucht einen Sieger.', 'The penalty shoot-out needs a winner.'],
  keinGleichstand: ['Zwischen diesen Mannschaften besteht kein Gleichstand.', 'These teams are not tied.'],
  spielzeitPauseFormat: ['Spielzeit und Pause bitte als mm:ss eingeben.', 'Please enter match time and break as mm:ss.'],

  // Spielplan
  reiterPlan: ['Spielplan', 'Schedule'],
  reiterTabellen: ['Tabellen', 'Tables'],
  reiterKo: ['Finalrunde', 'Finals'],
  reiterErgebnis: ['Ergebnis', 'Result'],
  toreHeim: ['Tore Heim', 'Home goals'],
  toreGast: ['Tore Gast', 'Away goals'],
  siebenmeterHeim: ['Siebenmeter Heim', 'Home penalties'],
  siebenmeterGast: ['Siebenmeter Gast', 'Away penalties'],
  siebenmeterDoppelpunkt: ['Siebenmeter:', 'Penalties:'],
  naechsteRunde: [(n) => `+ Nächste Runde (Runde ${n})`, (n) => `+ Next round (round ${n})`],
  rundeJederGegenJeden: [(n) => `Runde ${n} – jeder gegen jeden`, (n) => `Round ${n} – round robin`],
  rundeAnlegen: ['Runde anlegen', 'Create round'],
  paarungPruefen: ['Die Paarung passt nicht mehr zu den korrigierten Ergebnissen – bitte prüfen.', 'The pairing no longer matches the corrected results – please check.'],
  zurUhr: ['▶ Zur Uhr', '▶ To the clock'],
  anpfiff: ['▶ Anpfiff', '▶ Kick-off'],
  laeuftNochEintragen: ['Das Spiel läuft noch. Ergebnis jetzt eintragen und die Uhr beenden?', 'The match is still running. Enter the result now and stop the clock?'],
  korrigieren: ['✎ Korrigieren', '✎ Correct'],
  ergebnis: ['✎ Ergebnis', '✎ Result'],
  frueher: ['früher', 'earlier'],
  startpaarung: ['Startpaarung', 'Opening match'],
  startHeim: ['Startpaarung Heim', 'Opening match home'],
  startGast: ['Startpaarung Gast', 'Opening match away'],
  gegen: ['gegen', 'v'],
  neuMischen: ['🎲 Neu mischen', '🎲 Shuffle'],
  uebernehmen: ['Übernehmen', 'Apply'],
  startpaarungZwei: ['Bitte zwei verschiedene Mannschaften wählen.', 'Please choose two different teams.'],
  startpaarungGruppe: ['Die Startpaarung muss aus einer Gruppe kommen.', 'The opening match must be between two teams of the same group.'],
  startpaarungAngepfiffen: ['Die Startpaarung lässt sich nur ändern, solange in der Runde noch kein Spiel angepfiffen ist.', 'The opening match can only be changed before the first kick-off of the round.'],
  alsNaechstes: ['Als Nächstes', 'Play next'],
  nurOffeneVorziehen: ['Vorziehen lassen sich nur offene Gruppenspiele.', 'Only open group matches can be moved up.'],
  spaeter: ['später', 'later'],
  siegerbildTeilen: ['🏆 Siegerbild teilen', '🏆 Share winners picture'],
  pdfTeilen: ['PDF erstellen und teilen', 'Create and share PDF'],
  zeitAbgelaufen: ['Zeit abgelaufen ›', 'Time is up ›'],

  // Uhr
  zumSpielplan: ['Zum Spielplan', 'To the schedule'],
  siebenmeterschiessen: ['Siebenmeterschießen:', 'Penalty shoot-out:'],
  torHeim: ['Heim Tor', 'Home goal'],
  torHeimZurueck: ['Heim Tor zurück', 'Home goal undo'],
  torGast: ['Gast Tor', 'Away goal'],
  torGastZurueck: ['Gast Tor zurück', 'Away goal undo'],
  anderesSpiel: ['Es läuft noch ein anderes Spiel.', 'Another match is still running.'],
  pauseKnopf: ['❚❚ Pause', '❚❚ Pause'],
  weiter: ['▶ Weiter', '▶ Resume'],
  vorAblaufBeenden: ['Spiel vor Ablauf der Zeit beenden?', 'End the match before the time is up?'],
  abpfiffUebernehmen: ['Abpfiff übernehmen', 'Confirm final whistle'],
  spielBeenden: ['Spiel beenden', 'End match'],
  spielAbbrechenFrage: ['Spiel abbrechen? Ergebnis und Zeit werden verworfen, das Spiel ist wieder offen.', 'Abandon the match? Score and time are discarded, the match is open again.'],
  spielAbbrechen: ['Spiel abbrechen', 'Abandon match'],
  naechstesSpiel: ['Nächstes Spiel ›', 'Next match ›'],
  lautstaerkeNull: ['🔇 Lautstärke steht auf 0 – hier ändern', '🔇 Volume is set to 0 – change it here'],
  tonGesperrt: ['🔇 Ton ist gesperrt – hier antippen', '🔇 Sound is blocked – tap here'],

  // Einstellungen
  darstellung: ['Darstellung', 'Display'],
  hellDunkel: ['Hell oder dunkel', 'Light or dark'],
  sprache: ['Sprache', 'Language'],
  toene: ['Töne', 'Sounds'],
  endsignal: ['Endsignal', 'Final signal'],
  countdownSek: ['Countdown: letzte Sekunden (0 = aus)', 'Countdown: last seconds (0 = off)'],
  countdownKlang: ['Countdown-Klang', 'Countdown sound'],
  lautstaerke: ['Lautstärke', 'Volume'],
  probehoeren: ['Probehören', 'Play sample'],
  tonHinweis: ['iPhone: Lautstärketasten prüfen. Der Ton erklingt erst, nachdem einmal ein Knopf in der App angetippt wurde. Während die Uhr läuft, bleibt der Bildschirm an.',
    'iPhone: check the volume buttons. Sound only plays after a button in the app has been tapped once. While the clock is running, the screen stays on.'],
  themaAuto: ['Automatisch (vom Gerät übernehmen)', 'Automatic (follow the device)'],
  themaHell: ['Hell', 'Light'],
  themaDunkel: ['Dunkel', 'Dark'],
  spracheAuto: ['Automatisch (vom Gerät übernehmen)', 'Automatic (follow the device)'],
  klangPfiff: ['Pfiff', 'Whistle'],
  klangHupe: ['Hupe', 'Horn'],
  klangGong: ['Gong', 'Gong'],
  klangPiep: ['Piep', 'Beep'],
  klangKlick: ['Klick', 'Click'],
  klangHolz: ['Holzblock', 'Wood block'],

  // PDF und Siegerbild
  vorlaeufigerStand: [' · vorläufiger Stand', ' · provisional'],
  alleSpiele: ['Alle Spiele', 'All matches'],
  spalteZeit: ['Zeit', 'Time'],
  spalteRunde: ['Runde', 'Round'],
  spalteHeim: ['Heim', 'Home'],
  spalteErgebnis: ['Ergebnis', 'Score'],
  spalteGast: ['Gast', 'Away'],
  seiteVon: [(i, n) => `Seite ${i} von ${n} · TurnierApp`, (i, n) => `Page ${i} of ${n} · TurnierApp`],
  dateiPdf: ['Turnier', 'Tournament'],
  dateiBild: ['Siegerbild', 'Winners'],
  zwischenstand: ['Zwischenstand', 'Current standings'],
  turnierKopf: ['TURNIER –', 'TOURNAMENT –'],
  glueckwunsch: [(name) => `Glückwunsch an ${name}!`, (name) => `Congratulations, ${name}!`],
  starkesTurnier: ['Starkes Turnier!', 'Great tournament!'],
  toreZahl: [(tore) => `${tore} Tore`, (tore) => `${tore} goals`],
  punkteZahl: [(n) => `${n} ${mehrzahl(n, 'Punkt', 'Punkte')}`, (n) => `${n} ${mehrzahl(n, 'point', 'points')}`],
  bildschirmWach: ['Bildschirm wach', 'Screen awake'],
};

// Text in der aktiven Sprache; Funktionstexte bekommen die übrigen Werte.
export function t(schluessel, ...werte) {
  const eintrag = TEXTE[schluessel];
  if (!eintrag) throw new Error(`Unbekannter Text „${schluessel}“.`);
  const text = eintrag[aktiv === 'en' ? 1 : 0];
  return typeof text === 'function' ? text(...werte) : text;
}

export const alleTexte = () => TEXTE;

// Datum für die Anzeige: deutsch 24.12.2026, englisch 24/12/2026.
export function datumText(iso) {
  const [j, m, tag] = String(iso).split('-');
  if (!tag) return String(iso);
  return aktiv === 'en' ? `${tag}/${m}/${j}` : `${tag}.${m}.${j}`;
}
