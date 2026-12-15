# TurnierApp – Design

Stand: 15.12.2026 · Status: von Johannes freigegeben (15.12.2026)

## Wozu

Johannes richtet Fußballturniere aus (meist 8 Mannschaften, ein Platz) und bedient dabei alles
selbst am Handy: Spielplan, Uhr, Ergebnisse. Am Ende soll eine Auswertung als PDF entstehen, die
er direkt vom Handy weitergibt (z. B. WhatsApp). Die App muss auf Android und iPhone laufen.

Erfolg heißt: Ein ganzes Turnier läuft ohne Zettel durch – die Uhr pfeift zuverlässig und hörbar
ab, Tabellen und K.-o.-Paarungen ergeben sich von selbst, und das PDF ist sofort nach dem Finale
verschickt.

## Ziele

1. **Turnier anlegen:** Name, Datum, Mannschaften (Anzahl 3–16, Namen frei), Modus, Spielzeit
   (mm:ss, z. B. 7:00), Pause zwischen den Spielen, Startzeit des ersten Spiels.
2. **Modi:**
   - *Jeder gegen jeden* (eine Gruppe), optional mit Finale 1. gegen 2.
   - *Gruppen + K.-o.:* Anzahl Gruppen (1–4) wählbar, Auslosung zufällig oder von Hand,
     daraus Halbfinale (1A–2B, 1B–2A), Spiel um Platz 3, Finale. Bei 8 Mannschaften ist das der
     Standard (2 Gruppen à 4).
   - *Platzierungsspiele* für die übrigen Plätze (bei 8 Mannschaften: Spiel um Platz 5 zwischen den
     Gruppendritten, um Platz 7 zwischen den Gruppenvierten) – bei 8 Mannschaften **standardmäßig
     an** (Entscheidung Johannes), abschaltbar.
3. **Spielplan:** automatisch, ein Platz, Spiele nacheinander mit berechneter Anstoßzeit
   (Spielzeit + Pause). Gruppen wechseln sich ab; keine Mannschaft spielt zweimal direkt
   hintereinander, wo es sich vermeiden lässt. Die Reihenfolge lässt sich von Hand ändern.
   K.-o.-Spiele stehen mit Platzhaltern („Sieger Gruppe A“) im Plan und füllen sich, sobald die
   Gruppen fertig sind.
4. **Uhr:** große Vollbild-Anzeige mit Start/Pause/Fortsetzen/Abbrechen, Restzeit groß, Paarung
   und Spielstand darunter, Tore per +/- direkt während des Spiels. Die Zeit wird aus Zeitstempeln
   gerechnet (keine Drift, übersteht kurzes Wegwischen der App und Neuladen).
5. **Töne:**
   - Endsignal (Auswahl: Pfiff, Hupe, Gong – in der App erzeugt).
   - Countdown für die letzten *x* Sekunden (x einstellbar, 0 = aus), eigener Ton je Sekunde,
     letzter Ton anders.
   - Lautstärke, Probehören-Knopf. Auf dem iPhone soll der Ton auch bei Stummschalter klingen,
     soweit Safari es erlaubt.
6. **Bildschirm bleibt an**, solange ein Turnier geöffnet ist (Wake Lock, Ersatz über stummes
   Video für ältere iOS-Versionen).
7. **Ergebnisse:** Ergebnis wird beim Abpfiff übernommen und ist danach korrigierbar. Unentschieden
   im K.-o.-Spiel → Neunmeterschießen-Ergebnis eintragen.
8. **Tabelle:** Punkte 3/1/0, dann Tordifferenz, dann erzielte Tore, dann direkter Vergleich;
   bleibt es gleich, entscheidet der Bediener (Los) per Auswahl.
9. **Auswertung als PDF:** Turniername, Datum, Endplatzierung, Gruppentabellen, alle Spiele mit
   Ergebnis und Uhrzeit, K.-o.-Baum als Liste. Teilen über das Teilen-Menü des Handys, sonst
   Download.
10. **Daten:** bleiben auf dem Handy, mehrere Turniere gespeichert, Turnier duplizieren
    (gleiche Mannschaften fürs nächste Jahr), Sicherung als Datei exportieren/importieren.

## Nicht-Ziele

- Mehrere Plätze gleichzeitig (Datenmodell bekommt aber eine Platznummer, damit es später ohne
  Umbau dazukommen kann).
- Mehrere Bediener, Synchronisation, Server, Konten.
- Eigene Tondateien.
- Großbildschirm/Hallenanzeige, Torschützen- oder Spielerstatistik, Halbzeiten.
- App-Store-Veröffentlichung (Weg C – Verpacken mit Capacitor – bleibt offen).

## Was auf keinen Fall passieren darf

- Die Uhr geht falsch oder bleibt hängen, ohne dass man es merkt.
- Ein Neuladen, Anruf oder versehentliches Schließen verliert das laufende Turnier.
- Der Abpfiff ist nicht zu hören, ohne dass die App es vorher sichtbar macht (Probehören-Knopf,
  Hinweis bei stumm geschaltetem Ton).

## Randbedingungen

- Läuft im Browser von iPhone (Safari, iOS 16.4+) und Android (Chrome), als Homescreen-App
  installierbar, danach vollständig offline.
- Bedienung mit einer Hand, große Knöpfe, auch draußen in der Sonne lesbar (hoher Kontrast).
- Sprache Deutsch.
- iOS spielt Töne erst nach einer Berührung ab – der Start-Knopf der Uhr schaltet den Ton frei.
- Keine privaten Daten im öffentlichen Repo (Beispielmannschaften erfunden).

## Wege (betrachtet)

| Weg | Vorteil | Nachteil |
|---|---|---|
| **A: installierbare Web-App** (gewählt) | ein Code für beide Systeme, kein Store, offline, gleicher Werkzeugkasten wie NetPort Doku | Uhr/Töne nur bei geöffneter App – durch Wach-Halten des Bildschirms gelöst |
| B: native App (Flutter) | Töne auch bei gesperrtem Bildschirm | Apple-Konto 99 €/Jahr + Mac, Store-Updates, hier nicht bau-/testbar |
| C: A, später mit Capacitor verpackt | Store-App ohne Neuschreiben | erst nötig, falls A nicht reicht |

Johannes hat Weg A gewählt; Anforderung: Bildschirmsperre darf während der App nicht zuschlagen.

## Wie (entschieden)

- **Technik:** wie NetPort Doku – reines JavaScript ohne Framework, esbuild, Tests mit
  `node --test` + jsdom, in Kernlogik (ohne DOM) und Oberfläche getrennt.
- **Kernmodule (rein, getestet):** Spielplan-Erzeugung, Tabellenberechnung samt
  Gleichstandsregeln, K.-o.-Fortschreibung, Zeitberechnung der Uhr, PDF-Inhalt.
- **PDF:** im Handy erzeugt (jsPDF, eingebettet), Teilen über die Web-Share-API.
- **Töne:** Web Audio (Klänge in der App erzeugt, keine Fremddateien). Eigene Tondateien sind
  ausdrücklich nicht vorgesehen – die eingebauten Klänge reichen (Entscheidung Johannes).
- **Speicher:** IndexedDB bzw. localStorage, Speichern nach jeder Änderung.
- **Offline/Installieren:** Web-App-Manifest + Service Worker.
- **Bereitstellung:** öffentliches GitHub-Repo `joschnurr/TurnierApp` mit GitHub Pages (echtes
  HTTPS, von überall erreichbar) – von Johannes freigegeben; zusätzlich Kachel auf der Homer-Seite.
- **Lokaler Ordner:** `/home/johannes/TurnierApp`, Versionen und Releases wie bei NetPort Doku.

## Meine Entscheidungen (Claude), von Johannes mit freigegeben

- Tabellen-Reihenfolge wie in Ziel 8; Los durch den Bediener.
- Unentschieden im K.-o.-Spiel → sofort Neunmeterschießen, keine Verlängerung.
- Keine Halbzeiten.

## Dem Bauenden überlassen

Gestaltung im Einzelnen, Farben, Symbole, Aufteilung der Bildschirme, genaue Klangformen,
Algorithmus der Spielreihenfolge (solange die Regeln aus Ziel 3 gelten).
