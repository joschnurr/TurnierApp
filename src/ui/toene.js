// Töne abspielen (Web Audio) und Toneinstellungen speichern.
import { klangPlan, END_KLAENGE, COUNTDOWN_KLAENGE } from '../core/klaenge.js';

const SCHLUESSEL = 'turnierapp.toene';
export const STANDARD_TOENE = { endKlang: 'pfiff', countdownSek: 10, countdownKlang: 'piep', lautstaerke: 0.8 };

export function ladeToene(storage) {
  let roh = {};
  try { roh = JSON.parse(storage.getItem(SCHLUESSEL) ?? '{}') ?? {}; } catch { roh = {}; }
  const zahl = (v, min, max, std) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : std);
  return {
    endKlang: roh.endKlang in END_KLAENGE ? roh.endKlang : STANDARD_TOENE.endKlang,
    countdownSek: Math.round(zahl(roh.countdownSek, 0, 30, STANDARD_TOENE.countdownSek)),
    countdownKlang: roh.countdownKlang in COUNTDOWN_KLAENGE ? roh.countdownKlang : STANDARD_TOENE.countdownKlang,
    lautstaerke: zahl(roh.lautstaerke, 0, 1, STANDARD_TOENE.lautstaerke),
  };
}

export const speichereToene = (storage, toene) => storage.setItem(SCHLUESSEL, JSON.stringify(toene));

let kontext = null;

// Muss aus einer Berührung heraus aufgerufen werden (iOS gibt Ton erst danach frei).
export function freischalten(fenster = globalThis) {
  try {
    if (fenster.navigator?.audioSession) fenster.navigator.audioSession.type = 'playback'; // Stummschalter übergehen (Safari 16.4+)
  } catch { /* nicht unterstützt */ }
  const Klasse = fenster.AudioContext ?? fenster.webkitAudioContext;
  if (!Klasse) return null;
  kontext ??= new Klasse();
  // iOS lässt den Kontext nach Anruf/Hintergrund „suspended“ oder „interrupted“ – jedes Antippen weckt ihn.
  if (kontext.state !== 'running') Promise.resolve(kontext.resume?.()).catch(() => {});
  return kontext;
}

export const tonBereit = () => kontext?.state === 'running';

export function spiele(name, lautstaerke = STANDARD_TOENE.lautstaerke, ctx = kontext) {
  if (!ctx || lautstaerke <= 0) return;
  const jetzt = ctx.currentTime;
  for (const t of klangPlan(name)) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = t.typ;
    const beginn = jetzt + t.start; const ende = beginn + t.dauer;
    o.frequency.setValueAtTime(t.freq, beginn);
    if (t.bis) o.frequency.linearRampToValueAtTime(t.bis, ende);
    const spitze = Math.max(0.0001, t.lautstaerke * lautstaerke);
    g.gain.setValueAtTime(0.0001, beginn);
    g.gain.linearRampToValueAtTime(spitze, beginn + Math.min(0.005, t.dauer / 4));
    g.gain.exponentialRampToValueAtTime(t.dauer > 0.5 ? 0.0001 : spitze * 0.5, ende);
    o.connect(g); g.connect(ctx.destination);
    o.start(beginn); o.stop(ende + 0.02);
  }
}
