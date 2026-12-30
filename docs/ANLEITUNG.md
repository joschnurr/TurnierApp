# TurnierApp – Anleitung

*English version: [MANUAL.md](MANUAL.md)*

Die TurnierApp hilft, ein Fußballturnier vom Spielfeldrand aus zu leiten. Sie erstellt den
Spielplan und führt die Spieluhr mit Tönen. Tabellen und Finalrunde rechnet sie selbst, am Ende
gibt es ein Siegerbild und eine Auswertung als PDF. Alles läuft auf dem Handy, auch ohne
Internet. Die Daten verlassen das Gerät nur, wenn du selbst etwas teilst oder sicherst.

**App öffnen:** https://joschnurr.github.io/TurnierApp/

## Inhalt

1. [Installieren](#1-installieren)
2. [Startseite](#2-startseite)
3. [Neues Turnier anlegen](#3-neues-turnier-anlegen)
4. [Spielplan](#4-spielplan)
5. [Spieluhr](#5-spieluhr)
6. [Tabellen und Gleichstand](#6-tabellen-und-gleichstand)
7. [Finalrunde](#7-finalrunde)
8. [Weitere Runden und Tageswertung](#8-weitere-runden-und-tageswertung)
9. [Ergebnis, Siegerbild und PDF](#9-ergebnis-siegerbild-und-pdf)
10. [Einstellungen: Darstellung, Sprache, Töne](#10-einstellungen-darstellung-sprache-töne)
11. [Sichern, Duplizieren, Gerät wechseln](#11-sichern-duplizieren-gerät-wechseln)
12. [Tipps für den Turniertag](#12-tipps-für-den-turniertag)
13. [Häufige Fragen](#13-häufige-fragen)

## 1. Installieren

Die App ist eine Webseite, die sich wie eine App auf den Homescreen legen lässt.

- **iPhone/iPad:** Seite in Safari öffnen → Teilen-Symbol → „Zum Home-Bildschirm“.
- **Android:** Seite in Chrome öffnen → Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.

Danach startet die TurnierApp vom Homescreen im Vollbild und funktioniert auch ohne Netz.
Neue Versionen holt sie sich im Hintergrund, sobald Internet da ist. Sie gelten ab dem nächsten Öffnen.

## 2. Startseite

<img src="bilder/de/1-start.png" alt="Startseite mit gespeichertem Turnier" width="260" align="right">

Die Startseite listet alle gespeicherten Turniere, das neueste zuerst. Ein Tipp auf den Namen
öffnet das Turnier. Darunter hat jedes Turnier vier Knöpfe:

- **Bearbeiten** ändert die Einstellungen. Das geht nur, solange noch kein Spiel begonnen hat.
- **Duplizieren** fragt nach einem Namen und legt eine Kopie mit gleichen Mannschaften und Einstellungen für heute an. Die Kopie hat keine Ergebnisse, und die Gruppen werden neu ausgelost.
- **Sichern** lädt das Turnier als Datei (`.turnier.json`) herunter.
- **Löschen** entfernt das Turnier nach einer Rückfrage.

Mit **+ Neues Turnier** legst du ein Turnier an. **Sicherung importieren…** liest eine gesicherte
Datei wieder ein. Oben rechts öffnet ⚙️ die Einstellungen.

<br clear="right">

## 3. Neues Turnier anlegen

<img src="bilder/de/2-neu.png" alt="Formular Neues Turnier" width="260" align="right">

- **Name, Datum, Anstoß:** Der Anstoß ist mit der aktuellen Uhrzeit vorbelegt, aufgerundet auf die
  nächsten 5 Minuten.
- **Spielzeit je Spiel** und **Pause zwischen den Spielen:** Stelle sie mit − und + in
  30-Sekunden-Schritten ein, über die Schnellwahl in Minuten oder durch direktes Eintippen
  (`7:00`, `7` heißt 7 Minuten).
- **Modus:**
  - *Jeder gegen jeden* (3–16 Mannschaften). Optional mit **Finale 1. gegen 2.** nach den
    Gruppenspielen.
  - *Gruppen + K.-o.-Runde* (ab 5 Mannschaften). Wählbar sind 2 Gruppen oder ab 8 Mannschaften
    4 Gruppen. Danach folgen Viertelfinale (bei 4 Gruppen), Halbfinale, Spiel um Platz 3 und
    Finale. Bei 2 Gruppen kommen die **Spiele um Platz 5 und 7** dazu, wenn die Gruppen groß
    genug sind.
- **Gruppen auslosen:** *zufällig* zeigt die ausgeloste Einteilung sofort an, **🎲 Neu auslosen**
  lost noch einmal. *Von Hand* teilst du jede Mannschaft selbst einer Gruppe zu.

<br clear="right">

<img src="bilder/de/3-neu-gruppen.png" alt="Gruppen mit sichtbarer Auslosung" width="260" align="right">

- **Mannschaften:** Jede Mannschaft bekommt eine Trikotfarbe (16 Farben plus „Bunt“, jede nur
  einmal). Der Name ist freiwillig. Ohne Namen heißt die Mannschaft wie ihre Farbe, zum Beispiel
  „Blau“. **+ Mannschaft** fügt eine hinzu, ✕ entfernt sie. Neu angelegt sind vier Mannschaften in
  Orange, Grün, Blau und Hellblau; **+ Mannschaft** nimmt danach Bunt und dann die übrigen Farben.
- **Vorschau:** Unter den Mannschaften steht, wie viele Spiele es gibt, wie lange das Turnier
  dauert und wann es ungefähr endet. Die Vorschau folgt jeder Änderung.

**Turnier anlegen** erstellt den Spielplan. Bei „jeder gegen jeden“ wählt die App eine faire
Reihenfolge: möglichst lange Pausen für jede Mannschaft und nach Möglichkeit nie zwei Spiele
direkt hintereinander.

<br clear="right">

## 4. Spielplan

<img src="bilder/de/4-spielplan.png" alt="Spielplan" width="260" align="right">

Das Turnier hat oben die Reiter **Spielplan**, **Tabellen**, **Finalrunde** (nur mit K.-o.-Spielen)
und **Ergebnis**.

Jede Zeile im Spielplan zeigt Anstoßzeit, Runde bzw. Gruppe, Paarung und Ergebnis:

- **▶ Anpfiff** öffnet die Spieluhr für dieses Spiel. Läuft es schon, heißt der Knopf **▶ Zur Uhr**.
- **✎ Ergebnis** trägt ein Ergebnis ohne Uhr ein. Bei beendeten Spielen heißt der Knopf
  **✎ Korrigieren**.
- **Startpaarung:** Bis zum ersten Anpfiff steht oben im Spielplan die Auswahl „Startpaarung“. Wähle
  Heim und Gast (zum Beispiel Orange gegen Grün) und tippe **Übernehmen**. Der Plan beginnt dann mit
  diesem Spiel, die folgenden Spiele ordnet die App automatisch wieder fair – genauso fair wie beim
  Anlegen. Bei Gruppen kommen beide Mannschaften aus derselben Gruppe. **🎲 Neu mischen** verteilt
  die Mannschaften zufällig neu: andere Paarungen in anderer Reihenfolge, genauso fair. Die Gruppen
  bleiben dabei, wie sie sind.
- **Als Nächstes** zieht ein offenes Gruppenspiel nach vorn. Vor dem ersten Anpfiff legst du so
  ebenfalls die Startpaarung fest: Die App stellt den ganzen Plan neu auf, beginnend mit dieser Paarung,
  und er ist genauso fair wie beim Anlegen. Läuft das Turnier schon, kommt das Spiel direkt nach
  den gespielten dran (zum Beispiel weil eine Mannschaft noch fehlt), und die App ordnet die
  übrigen offenen Spiele dahinter wieder fair.
- **↑ / ↓** verschieben ein noch offenes Spiel innerhalb seiner Runde. Die Anstoßzeiten rechnen
  sich neu.
- Jedes offene Spiel lässt sich auch außer der Reihe direkt anpfeifen.
- K.-o.-Spiele zeigen zunächst Platzhalter wie „1. Gruppe A“ oder „Sieger Halbfinale 1“. Die Namen
  erscheinen, sobald die Ergebnisse feststehen.
- Ändert eine Korrektur die Tabelle so, dass eine schon gespielte K.-o.-Paarung nicht mehr
  stimmt, markiert die App das Spiel mit einem Hinweis.

Läuft gerade ein Spiel, steht oben eine Leiste mit Paarung und Restzeit. Ein Tipp darauf führt
zurück zur Uhr.

<br clear="right">

## 5. Spieluhr

<img src="bilder/de/7-uhr.png" alt="Spieluhr" width="260" align="right">

Die Uhr zeigt die Restzeit groß, darunter beide Mannschaften mit Trikot und Torzahl.

- **▶ Anpfiff** startet die Uhr. **❚❚ Pause** hält sie an, **▶ Weiter** setzt sie fort.
- **+** zählt ein Tor, **−** nimmt eines zurück.
- **Töne:** In den letzten Sekunden kommt ein Countdown-Ton, bei 0:00 das Endsignal, zum Beispiel
  ein Pfiff. Die Töne kommen auch, wenn du gerade im Spielplan oder in den Tabellen bist.
- **Spiel beenden** übernimmt das Ergebnis vor Ablauf der Zeit, nach einer Rückfrage. Nach
  Ablauf heißt der Knopf **Abpfiff übernehmen**.
- **Spiel abbrechen** verwirft Zeit und Tore, das Spiel ist danach wieder offen.
- Steht ein **K.-o.-Spiel** unentschieden, erscheint das Feld **Siebenmeterschießen**. Trage
  die Treffer ein, bevor du abpfeifst.
- Nach dem Abpfiff führt **Nächstes Spiel ›** direkt zur Uhr des nächsten Spiels.

Die Uhr rechnet mit der echten Uhrzeit. Sperrst du das Handy oder schließt die App, stimmt die
Restzeit beim Zurückkommen trotzdem. Solange ein Turnier offen ist, bleibt der Bildschirm an.

Erscheint **🔇 Ton ist gesperrt – hier antippen**, gib den Ton mit einem Tipp frei. iPhones tun
das erst nach einer Berührung. **🔇 Lautstärke steht auf 0** führt zu den Einstellungen.

<br clear="right">

## 6. Tabellen und Gleichstand

<img src="bilder/de/5-tabellen.png" alt="Tabellen" width="260" align="right">

Je Gruppe gibt es eine Tabelle mit Platz, Mannschaft, Spielen, Siegen, Unentschieden,
Niederlagen, Toren, Tordifferenz und Punkten. Solange noch Spiele fehlen, steht „(läuft)“ daneben.

So wird sortiert:
1. Punkte (Sieg 3, Unentschieden 1)
2. Tordifferenz
3. mehr geschossene Tore
4. direkter Vergleich der punktgleichen Mannschaften
5. Siebenmeterschießen bzw. Los

Bleiben am Ende einer Gruppe Mannschaften gleich, meldet die App das im Spielplan und in der
Tabelle:

- **Zwei Mannschaften:** Trage das Ergebnis des Entscheidungs-Siebenmeterschießens ein. Es
  erscheint auch im PDF und im Siegerbild.
- **Drei oder mehr:** Tippe die Mannschaften in der Reihenfolge an, die das Siebenmeterschießen
  oder notfalls das Los ergeben hat.

Vertippt? Unter der Tabelle steht danach das Siebenmeterschießen bzw. die Reihenfolge, mit
**✎ Korrigieren** bzw. **✎ Reihenfolge ändern** lässt es sich nachträglich ändern. Das
Siebenmeterschießen eines K.-o.-Spiels änderst du im Spielplan mit **✎ Korrigieren**.

<br clear="right">

## 7. Finalrunde

<img src="bilder/de/6-finalrunde.png" alt="Finalrunde als Turnierbaum" width="260" align="right">

Im Modus mit Gruppen (oder mit Finale) zeigt der Reiter **Finalrunde** den Turnierbaum:
Viertelfinale, Halbfinale und Finale nebeneinander, darunter die Platzierungsspiele. Sieger
stehen fett, noch offene Platzhalter kursiv. Ein Tipp auf ein Spiel springt im Spielplan zu
diesem Spiel.

<br clear="right">

## 8. Weitere Runden und Tageswertung

Im Modus *Jeder gegen jeden* erscheint nach dem letzten Spiel **+ Nächste Runde**. Eine neue
Runde bekommt eine eigene Spielzeit, eine eigene Pause und einen eigenen Anstoß. Vorgeschlagen
ist der Anstoß direkt nach dem letzten Spiel. Die neue Runde spielt die Paarungen in derselben Reihenfolge wie die Vorrunde,
auch mit einer dort gewählten Startpaarung; Heim und Gast sind getauscht. Eine andere Startpaarung
kannst du vor dem ersten Anpfiff der Runde wieder oben im Spielplan wählen.

Bei mehreren Runden zeigt der Reiter Tabellen zuerst die **Tageswertung** über alle Runden, dann
je Runde eine eigene Tabelle. Die Endplatzierung richtet sich nach der Tageswertung.

## 9. Ergebnis, Siegerbild und PDF

<img src="bilder/de/8-ergebnis.png" alt="Ergebnis" width="260" align="right">

Der Reiter **Ergebnis** zeigt die Platzierung mit Punkten und Torverhältnis. Solange Spiele
offen sind, steht „vorläufig“ dabei.

- **🏆 Siegerbild teilen** erzeugt ein Bild (1080 × 1350 Pixel) mit der Abschlusstabelle im
  Stadionlook. Es geht über das Teilen-Menü des Handys raus, zum Beispiel per WhatsApp an die Eltern.
- **PDF erstellen und teilen** erzeugt die Auswertung mit Siegerbild, Endplatzierung, allen
  Tabellen, dem Turnierbaum und allen Spielen.

Siegerbild und PDF erscheinen in der eingestellten Sprache.

<br clear="right">

## 10. Einstellungen: Darstellung, Sprache, Töne

<img src="bilder/de/9-einstellungen.png" alt="Einstellungen" width="260" align="right">

Erreichbar über ⚙️ auf der Startseite.

- **Hell oder dunkel:** Automatisch (wie das Handy), immer hell oder immer dunkel.
- **Sprache:**
  - *Automatisch* folgt der Sprache des Handys: Deutsch, wenn das Handy auf Deutsch steht,
    sonst Englisch.
  - *Deutsch* oder *English* legen die Sprache fest.
  - Die Wahl gilt sofort für die ganze App, das PDF und das Siegerbild.
- **Endsignal:** Pfiff, Hupe oder Gong. Mit ▶ probehören.
- **Countdown:** Ton in den letzten x Sekunden (0 = aus), Klang Piep, Klick oder Holzblock.
- **Lautstärke** der Töne in der App. Die Lautstärke des Handys gilt zusätzlich.

**Gut zu wissen:** Namen, die du selbst eingegeben hast, bleiben beim Sprachwechsel, wie sie sind.
Mannschaften ohne eigenen Namen heißen nach der Farbe in der Sprache, die beim Anlegen
eingestellt war.

<br clear="right">

## 11. Sichern, Duplizieren, Gerät wechseln

- Die Turniere liegen nur im Browser des Handys. Wer die Browserdaten löscht, löscht auch die Turniere.
- **Sichern** auf der Startseite lädt ein Turnier als Datei herunter. Über **Sicherung
  importieren…** kommt es zurück, auch auf ein anderes Handy. Gibt es das Turnier dort schon,
  fragt die App, ob sie eine Kopie anlegen soll.
- Meldet die Startseite **beschädigte Turnierdaten**, zuerst **Beschädigte Daten sichern** tippen und die Datei
  aufheben. **Verwerfen** löscht sie endgültig; alle übrigen Turniere bleiben erhalten.
- **Duplizieren** ist der schnellste Weg zum nächsten Turnier mit denselben Mannschaften.

## 12. Tipps für den Turniertag

- Lege das Turnier am Vortag an und prüfe die Vorschau mit Spielzahl und Ende.
- Teste die Töne vorher in den Einstellungen mit ▶, beim iPhone auch mit dem Stummschalter.
- Lade das Handy voll oder schließe eine Powerbank an, denn der Bildschirm bleibt an.
- Fehlt eine Mannschaft noch, zieh ein Spiel ohne sie mit **Als Nächstes** vor. Einzelne Spiele
  verschiebst du mit ↑/↓. Die Anstoßzeiten passen sich an.

## 13. Häufige Fragen

**Kein Ton auf dem iPhone?** Einmal einen Knopf in der App antippen, die Lautstärketasten
prüfen und in den Einstellungen die Lautstärke über 0 stellen.

**Falsches Ergebnis eingetragen?** Im Spielplan auf **✎ Korrigieren** tippen. Tabellen und
Finalrunde rechnen sich neu.

**Einstellungen lassen sich nicht mehr ändern?** Nach dem ersten Anpfiff sind Modus und
Mannschaften fest. Lege dann über **Duplizieren** ein neues Turnier an.

**Braucht die App Internet?** Nur beim ersten Öffnen und für Updates. Danach läuft sie offline.
