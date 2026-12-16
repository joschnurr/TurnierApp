# Wie die TurnierApp die Spielreihenfolge festlegt

Gespielt wird auf **einem Platz**, ein Spiel nach dem anderen. Wie fair eine Reihenfolge ist, misst
die Fachliteratur mit drei Größen (W. Suksompong, *Scheduling asynchronous round-robin
tournaments*, Operations Research Letters 44, 2016, [arXiv:1804.04504](https://arxiv.org/abs/1804.04504)):

| Maß | Bedeutung | Ziel |
|---|---|---|
| Mindestpause | kleinste Zahl Spiele, die eine Mannschaft zwischen zwei eigenen Spielen pausiert | möglichst groß (0 = zweimal hintereinander) |
| Spielzahl-Abstand | größter Unterschied der bisher gespielten Spiele zweier Mannschaften, zu jedem Zeitpunkt | möglichst klein – fairer Zwischenstand |
| Pausen-Unterschied | größter Unterschied, wie lange die beiden Gegner vor einem Spiel ausgeruht sind | möglichst klein |

Die App sucht in dieser Rangfolge; danach gleicht sie die Pausen insgesamt an.

## Was erreichbar ist – und was die App erreicht

**Jeder gegen jeden, n Mannschaften:**

| n | Mindestpause | Spielzahl-Abstand | Pausen-Unterschied | Verfahren |
|---|---|---|---|---|
| 4 | 0 (rechnerisch unvermeidbar) | 1 | 1 | Kreismethode |
| ungerade (5, 7, 9 …) = 2k+1 | k−1 (5: 1, 7: 2, 9: 3) | 1 | 1 | Suche nach der Bestfolge – alle drei Bestwerte zugleich |
| gerade ab 6 = 2k | k−2 (6: 1, 8: 2, 10: 3) | 1 | 2 | Kreismethode – mehr geht nicht zugleich (bewiesen) |

Die App erreicht für 3 bis 16 Mannschaften genau diese Bestwerte (Test `test/spielplan.test.js`).

**Gruppen:** Jede Gruppe bekommt ihre Bestfolge, die Gruppen werden anteilig verschränkt und
danach nachgebessert. Bei Dreiergruppen gilt eine Grenze: Eine Mannschaft spielt das erste und das
letzte Gruppenspiel, ihr Gegner im letzten Spiel ist zwangsläufig um (Mindestpause + 1) Spiele
weniger ausgeruht.

Die Reihenfolge ist reproduzierbar: gleiche Mannschaften, gleicher Plan.
