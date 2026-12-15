# Mannschaftsfarben, Trikots und Siegerbild – Design (kurz)

Stand: 16.12.2026 · Status: vom Ausrichter freigegeben

## Wozu
Gespielt wird oft mit Leibchen-Farben statt Vereinsnamen. Die Farbe soll die Mannschaft
kennzeichnen, ein Name ist optional. Am Ende soll eine Abschlusstabelle als ansprechendes Bild
(Vorbild: dunkler Stadionlook, Gold, Medaillen) verschickt werden können.

## Entscheidungen (Ausrichter)
- Feste Farbliste, kein freier Farbwähler.
- Name optional; ohne Namen heißt die Mannschaft wie ihre Farbe.
- Trikot-Symbol in Mannschaftsfarbe überall (Spielplan, Tabellen, Uhr, PDF).
- Siegerbild 1080×1350 (Hochformat) zum Teilen; zusätzlich als erste Seite im PDF.

## Entscheidungen (Claude)
- Farbliste (12): Blau, Grün, Weiß, Rot, Gelb, Schwarz, Orange, Lila, Hellblau, Pink, Grau, Bordeaux.
- Team: `{ id, name, farbe }`; `name` ist immer der angezeigte Name (leer eingegeben → Farbname),
  `farbe` die Farb-ID oder `null`. Ältere Turniere: Farbe aus dem Namen erkannt, sonst keine.
- Doppelte angezeigte Namen sind weiterhin unzulässig (zweimal „Blau“ ohne eigenen Namen geht nicht).
- Siegerbild per Canvas im Gerät gezeichnet, ohne Foto und ohne Emoji (die sähen je Gerät anders
  aus): Verlauf mit Flutlichtern und Rasenkante, goldene Überschrift, gezeichnete Medaillen,
  Lorbeer, Pokale und Ball. Rangliste = Endplatzierung (bei mehreren Runden die Tageswertung).
- Bis 8 Mannschaften volle Zeilenhöhe, darüber werden die Zeilen schmaler (max. 16).
