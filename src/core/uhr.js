// Spieluhr ohne DOM. Die Zeit wird nur aus Zeitstempeln gerechnet (keine gezählten Takte),
// damit sie nicht driftet und ein Neuladen der App die Restzeit nicht verfälscht.
// Uhr = { spielId, dauerMs, laufSeit: number|null, verbrauchtMs }

export const neueUhr = (spielId, dauerMs) => ({ spielId, dauerMs, laufSeit: null, verbrauchtMs: 0 });

const verbraucht = (uhr, jetzt) => uhr.verbrauchtMs + (uhr.laufSeit === null ? 0 : Math.max(0, jetzt - uhr.laufSeit));

export function starte(uhr, jetzt) {
  return uhr.laufSeit === null ? { ...uhr, laufSeit: jetzt } : uhr;
}

export function pausiere(uhr, jetzt) {
  return uhr.laufSeit === null ? uhr : { ...uhr, laufSeit: null, verbrauchtMs: verbraucht(uhr, jetzt) };
}

export const restMs = (uhr, jetzt) => Math.max(0, uhr.dauerMs - verbraucht(uhr, jetzt));
export const abgelaufen = (uhr, jetzt) => restMs(uhr, jetzt) === 0;
export const laeuft = (uhr) => uhr.laufSeit !== null;

// Angezeigte Sekunden: aufgerundet (0:01 bis zum letzten Augenblick, 0:00 erst am Ende).
export const anzeigeSek = (ms) => Math.ceil(ms / 1000);

// Welche Töne zwischen zwei Anzeigetakten fällig sind. Ein Countdown-Ton, wenn die angezeigte
// Sekunde auf einen Wert 1…countdownSek wechselt – bei übersprungenen Sekunden (App war im
// Hintergrund) nur EINER für die aktuelle. Beim Übergang auf 0 nur das Endsignal.
export function faelligeSignale(vorherMs, jetztMs, countdownSek) {
  const vorher = anzeigeSek(vorherMs);
  const jetzt = anzeigeSek(jetztMs);
  if (jetzt >= vorher) return [];
  if (jetzt === 0) return [{ art: 'ende' }];
  if (jetzt <= countdownSek) return [{ art: 'tick', sek: jetzt }];
  return [];
}

export function formatiere(ms) {
  const s = anzeigeSek(ms);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
