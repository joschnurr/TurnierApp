// Siegerbild: Abschlusstabelle im Stadionlook (1080×1350), gezeichnet auf einem Canvas.
// Alles ist Grafik – kein Foto, keine Emoji –, damit es auf jedem Gerät gleich aussieht.
import { t as uebersetze } from '../core/sprache.js';
import { siegerbildDaten } from '../core/siegerbild-daten.js';
import { trikotPunkte } from '../core/trikot-form.js';
import { istHell, verlaufVon } from '../core/farben.js';

export const BREITE = 1080;
export const HOEHE = 1350;
const SCHRIFT = '"Arial Black", "Helvetica Neue", Arial, system-ui, sans-serif';
const GOLD = ['#fff3b0', '#f2c94c', '#b8860b'];
const MEDAILLE = { 1: ['#fff1a8', '#e0b12e', '#9a6b00'], 2: ['#ffffff', '#c9ced6', '#7d848e'], 3: ['#ffd2a6', '#cd7f32', '#7a4512'] };

function verlauf(c, x0, y0, x1, y1, stopps) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stopps.forEach((farbe, i) => g.addColorStop(i / (stopps.length - 1), farbe));
  return g;
}

function rundRechteck(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

// Text auf eine Breite begrenzen: erst verkleinern (bis 60 %), dann kürzen.
function passendeSchrift(c, text, groesse, maxBreite, stil = 'italic 900') {
  let g = groesse;
  c.font = `${stil} ${g}px ${SCHRIFT}`;
  while (c.measureText(text).width > maxBreite && g > groesse * 0.6) { g -= 2; c.font = `${stil} ${g}px ${SCHRIFT}`; }
  let t = text;
  while (c.measureText(t).width > maxBreite && t.length > 2) t = `${t.slice(0, -2)}…`;
  return t;
}

function hintergrund(c) {
  c.fillStyle = verlauf(c, 0, 0, 0, HOEHE, ['#02060d', '#07152a', '#0a1d33', '#06101c']);
  c.fillRect(0, 0, BREITE, HOEHE);
  // Tribüne angedeutet: feine helle Punkte im Dunst
  c.fillStyle = 'rgba(180,200,230,0.05)';
  for (let i = 0; i < 260; i++) {
    const x = (i * 97) % BREITE; const y = 300 + ((i * 53) % 820);
    c.beginPath(); c.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2); c.fill();
  }
  // Flutlichter oben links und rechts
  for (const [mx, my] of [[110, 70], [BREITE - 110, 70]]) {
    const schein = c.createRadialGradient(mx, my, 10, mx, my, 330);
    schein.addColorStop(0, 'rgba(220,235,255,0.55)'); schein.addColorStop(1, 'rgba(220,235,255,0)');
    c.fillStyle = schein; c.fillRect(mx - 330, my - 330, 660, 660);
    c.fillStyle = '#ffffff';
    for (let r = 0; r < 3; r++) for (let s = 0; s < 4; s++) {
      c.beginPath(); c.arc(mx - 60 + s * 38 + (r % 2) * 10, my - 30 + r * 32, 13, 0, Math.PI * 2); c.fill();
    }
  }
  // Rasen mit Seitenlinie
  const rasenY = 1180;
  c.fillStyle = verlauf(c, 0, rasenY, 0, HOEHE, ['#0d3a17', '#145a22', '#0b3314']);
  c.fillRect(0, rasenY, BREITE, HOEHE - rasenY);
  c.fillStyle = 'rgba(255,255,255,0.08)';
  for (let x = 0; x < BREITE; x += 120) c.fillRect(x, rasenY, 60, HOEHE - rasenY);
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(0, 1300); c.lineTo(BREITE, 1262); c.stroke();
}

function pokal(c, x, y, s) {
  c.save();
  c.fillStyle = verlauf(c, x - s, y, x + s, y, GOLD.concat(GOLD[0]));
  c.beginPath(); // Schale
  c.moveTo(x - s * 0.55, y); c.lineTo(x + s * 0.55, y);
  c.quadraticCurveTo(x + s * 0.5, y + s * 0.75, x, y + s * 0.8);
  c.quadraticCurveTo(x - s * 0.5, y + s * 0.75, x - s * 0.55, y);
  c.fill();
  c.lineWidth = s * 0.09; c.strokeStyle = GOLD[1]; // Henkel
  c.beginPath(); c.arc(x - s * 0.55, y + s * 0.22, s * 0.2, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
  c.beginPath(); c.arc(x + s * 0.55, y + s * 0.22, s * 0.2, Math.PI * 1.5, Math.PI * 0.5); c.stroke();
  c.fillRect(x - s * 0.08, y + s * 0.78, s * 0.16, s * 0.25); // Stiel und Sockel
  c.fillRect(x - s * 0.35, y + s * 1.02, s * 0.7, s * 0.16);
  c.restore();
}

// Ball wie im App-Icon: Glanzverlauf, Mittelfünfeck mit Nähten, angeschnittene Außenfelder.
function ball(c, x, y, r, ring = null) {
  const dunkel = '#16202a';
  c.save();
  const glanz = c.createRadialGradient(x - r * 0.24, y - r * 0.36, r * 0.05, x - r * 0.24, y - r * 0.36, r * 1.5);
  glanz.addColorStop(0, '#ffffff'); glanz.addColorStop(0.47, '#eef0f2'); glanz.addColorStop(0.67, '#b9bec4'); glanz.addColorStop(1, '#8d939a');
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = glanz; c.fill();
  c.clip();
  const fuenfeck = (cx, cy, rr, dreh) => {
    c.beginPath();
    for (let i = 0; i < 5; i++) { const w = dreh + (i * 2 * Math.PI) / 5; c[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(w), cy + rr * Math.sin(w)); }
    c.closePath(); c.fillStyle = dunkel; c.fill();
  };
  fuenfeck(x, y, r * 0.33, -Math.PI / 2);
  c.strokeStyle = dunkel; c.lineWidth = r * 0.05; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const w = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    c.beginPath(); c.moveTo(x + r * 0.33 * Math.cos(w), y + r * 0.33 * Math.sin(w)); c.lineTo(x + r * 0.72 * Math.cos(w), y + r * 0.72 * Math.sin(w)); c.stroke();
    fuenfeck(x + r * 0.95 * Math.cos(w), y + r * 0.95 * Math.sin(w), r * 0.27, w + Math.PI / 2 + Math.PI / 5);
  }
  // leichter Schatten unten rechts für Rundung
  const schatten = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.6, x, y, r * 1.05);
  schatten.addColorStop(0, 'rgba(0,0,0,0)'); schatten.addColorStop(1, 'rgba(0,0,0,0.28)');
  c.fillStyle = schatten; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
  if (ring) { c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.strokeStyle = ring; c.lineWidth = r * 0.12; c.stroke(); c.restore(); }
}

function lorbeer(c, x, y, r, farbe, seite) {
  c.save(); c.fillStyle = farbe;
  for (let i = 0; i < 6; i++) {
    const w = Math.PI / 2 + seite * (0.35 + i * 0.32);
    const bx = x + Math.cos(w) * r; const by = y + Math.sin(w) * r;
    c.beginPath(); c.ellipse(bx, by, r * 0.22, r * 0.09, w + seite * Math.PI / 2.4, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function medaille(c, x, y, r, rang) {
  const [hell, mitte, dunkel] = MEDAILLE[rang];
  c.save();
  c.fillStyle = '#c62828'; c.beginPath(); c.moveTo(x - r * 0.7, y - r * 2.1); c.lineTo(x - r * 0.15, y - r * 2.1); c.lineTo(x + r * 0.25, y - r * 0.7); c.lineTo(x - r * 0.25, y - r * 0.7); c.fill();
  c.fillStyle = '#1e3a8a'; c.beginPath(); c.moveTo(x + r * 0.7, y - r * 2.1); c.lineTo(x + r * 0.15, y - r * 2.1); c.lineTo(x - r * 0.25, y - r * 0.7); c.lineTo(x + r * 0.25, y - r * 0.7); c.fill();
  c.fillStyle = verlauf(c, x - r, y - r, x + r, y + r, [hell, mitte, dunkel]);
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = dunkel; c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r * 0.78, 0, Math.PI * 2); c.stroke();
  c.fillStyle = dunkel; c.font = `900 ${Math.round(r * 1.1)}px ${SCHRIFT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(rang), x, y + r * 0.06);
  c.restore();
}

function trikot(c, x, y, s, hex) {
  c.save();
  c.beginPath();
  trikotPunkte(x, y, s).forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px, py));
  c.closePath();
  const streifen = verlaufVon(hex);
  if (streifen) {
    const g = c.createLinearGradient(x, y, x + s, y);
    streifen.forEach((farbe, i) => { g.addColorStop(i / streifen.length, farbe); g.addColorStop((i + 1) / streifen.length, farbe); });
    c.fillStyle = g;
  } else c.fillStyle = hex ?? '#9aa3ad';
  c.fill();
  c.lineWidth = Math.max(2, s * 0.05); c.strokeStyle = hex && istHell(hex) ? '#5b6470' : 'rgba(255,255,255,0.85)'; c.stroke();
  c.restore();
}

function zeile(c, z, y, h) {
  const x = 50; const w = BREITE - 100; const erster = z.rang === 1;
  c.save();
  if (erster) { c.shadowColor = 'rgba(242,201,76,0.8)'; c.shadowBlur = 30; }
  rundRechteck(c, x, y, w, h, h * 0.22);
  c.fillStyle = erster ? verlauf(c, x, y, x + w, y, ['#0c2a5e', '#123b82', '#0c2a5e']) : 'rgba(18,24,34,0.88)';
  c.fill();
  c.shadowBlur = 0;
  c.lineWidth = erster ? 6 : 3; c.strokeStyle = erster ? GOLD[1] : 'rgba(210,220,235,0.55)'; c.stroke();
  c.restore();

  const mitte = y + h / 2; const s = Math.min(h / 110, 1.05);
  c.save(); c.textBaseline = 'middle';
  // Rang mit Lorbeer (1–3) bzw. schlichtem Kasten
  if (z.rang <= 3) {
    const farbe = MEDAILLE[z.rang][1];
    lorbeer(c, x + 72, mitte, 42 * s, farbe, 1); lorbeer(c, x + 72, mitte, 42 * s, farbe, -1);
    c.fillStyle = z.rang === 1 ? GOLD[1] : farbe; c.font = `italic 900 ${Math.round(50 * s)}px ${SCHRIFT}`; c.textAlign = 'center';
    c.fillText(`${z.rang}.`, x + 72, mitte);
    medaille(c, x + 172, mitte + 18 * s, 26 * s, z.rang);
  } else {
    const kb = Math.max(64, 76 * s);
    rundRechteck(c, x + 72 - kb / 2, mitte - 30 * s, kb, 60 * s, 8 * s);
    c.fillStyle = '#2b333f'; c.fill(); c.strokeStyle = '#9aa3ad'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#ffffff'; c.font = `900 ${Math.round(36 * s)}px ${SCHRIFT}`; c.textAlign = 'center';
    c.fillText(`${z.rang}.`, x + 72, mitte + 2 * s);
  }
  // Trikot und Name in Mannschaftsfarbe (dunkle Farben in Weiß, damit lesbar)
  const tx = x + 222; const ts = 70 * s;
  trikot(c, tx, mitte - ts / 2, ts, z.hex);
  // Punkte | Tore rechtsbündig; der Name bekommt den Platz bis davor
  c.font = `800 ${Math.round(Math.max(24, 32 * s))}px ${SCHRIFT}`;
  const tore = uebersetze('toreZahl', z.tore); const punkte = uebersetze('punkteZahl', z.punkte);
  const rechts = x + w - 30;
  const toreBreite = c.measureText(tore).width; const punkteBreite = c.measureText(punkte).width;
  const strich1 = rechts - toreBreite - 22; const strich2 = strich1 - 22 - punkteBreite - 22;
  c.textAlign = 'right'; c.fillStyle = '#ffffff';
  c.fillText(tore, rechts, mitte);
  c.fillText(punkte, strich1 - 22, mitte);
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.fillRect(strich1, mitte - 24 * s, 3, 48 * s);
  c.fillRect(strich2, mitte - 24 * s, 3, 48 * s);
  const nameX = tx + ts + 18;
  c.textAlign = 'left'; c.fillStyle = textFarbe(z.hex);
  c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 6;
  c.fillText(passendeSchrift(c, z.name, Math.round(Math.max(30, 56 * s)), strich2 - 18 - nameX), nameX, mitte);
  c.restore();
}

// Schriftfarbe für den Namen: Mannschaftsfarbe, aufgehellt, damit sie auf Dunkelblau lesbar bleibt.
function textFarbe(hex) {
  if (!hex) return '#ffffff';
  const l = luminanz(hex);
  if (l > 0.85) return hex;
  const anteil = l < 0.2 ? 0.55 : 0.35;
  const n = parseInt(hex.slice(1), 16);
  const mische = (k) => Math.round(k + (255 - k) * anteil);
  return `rgb(${mische(n >> 16)},${mische((n >> 8) & 255)},${mische(n & 255)})`;
}

const luminanz = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };

function banner(c, text) {
  const y = 1120; const h = 120;
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 25;
  c.beginPath(); c.moveTo(80, y + 18); c.lineTo(BREITE - 50, y - 10); c.lineTo(BREITE - 80, y + h - 18); c.lineTo(50, y + h + 10); c.closePath();
  c.fillStyle = verlauf(c, 0, y, BREITE, y + h, ['#b8860b', '#f7dc6f', '#f2c94c', '#c9971c']); c.fill();
  c.shadowBlur = 0;
  // Konfetti
  const bunt = ['#e53935', '#43a047', '#1e88e5', '#fdd835', '#8e24aa'];
  for (let i = 0; i < 18; i++) { c.fillStyle = bunt[i % 5]; c.fillRect(90 + (i * 37) % 160, y + 15 + (i * 23) % 90, 9, 4); }
  c.fillStyle = '#0b1f45'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.translate(BREITE / 2 + 20, y + h / 2); c.rotate(-0.02);
  const t = passendeSchrift(c, text, 72, 720);
  c.fillText(t, 0, 0);
  c.restore();
}

export function zeichneSiegerbild(c, daten) {
  hintergrund(c);
  c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  // Turniername klein oben
  c.fillStyle = '#ffffff';
  c.fillText(passendeSchrift(c, daten.vorlaeufig ? `${daten.titel} – ${uebersetze('zwischenstand')}` : daten.titel, 46, 640, 'italic 800'), BREITE / 2, 105);
  c.fillStyle = verlauf(c, 340, 0, 740, 0, ['rgba(242,201,76,0)', GOLD[1], 'rgba(242,201,76,0)']);
  c.fillRect(340, 125, 400, 4);
  // Überschrift
  c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 12;
  c.fillStyle = '#ffffff';
  c.fillText(passendeSchrift(c, uebersetze('turnierKopf'), 104, 560), BREITE / 2, 235);
  c.fillStyle = verlauf(c, 0, 260, 0, 345, GOLD);
  c.fillText(passendeSchrift(c, daten.untertitel.toUpperCase(), 100, 860), BREITE / 2, 345);
  c.shadowBlur = 0;
  c.restore();
  pokal(c, 175, 155, 78); pokal(c, BREITE - 175, 155, 78);
  // Linien, Lorbeer und Ball unter der Überschrift
  c.fillStyle = verlauf(c, 120, 0, 440, 0, ['rgba(242,201,76,0)', GOLD[1]]); c.fillRect(120, 383, 320, 4);
  c.fillStyle = verlauf(c, 640, 0, 960, 0, [GOLD[1], 'rgba(242,201,76,0)']); c.fillRect(640, 383, 320, 4);
  lorbeer(c, BREITE / 2, 385, 62, GOLD[1], 1); lorbeer(c, BREITE / 2, 385, 62, GOLD[1], -1);
  ball(c, BREITE / 2, 385, 34, GOLD[1]);

  // Zeilen: bis 8 Mannschaften volle Höhe, darüber schmaler
  // Platz für die Siebenmeter-Hinweise unter der Tabelle abziehen
  const hinweise = daten.hinweise ?? [];
  const hinweisHoehe = hinweise.length ? 14 + hinweise.length * 40 : 0;
  const oben = 450; const platz = 640 - hinweisHoehe; const n = Math.max(1, daten.zeilen.length);
  const abstand = n > 8 ? 8 : 20; const h = Math.min(132, (platz - abstand * (n - 1)) / n);
  const start = oben + (platz - (n * h + (n - 1) * abstand)) / 2;
  daten.zeilen.forEach((z, i) => zeile(c, z, start + i * (h + abstand), h));
  if (hinweise.length) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = GOLD[0];
    c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 8;
    hinweise.forEach((text, i) => {
      c.fillText(passendeSchrift(c, text, 34, 900, 'italic 800'), BREITE / 2, oben + platz + 34 + i * 40);
    });
    c.restore();
  }

  banner(c, daten.vorlaeufig ? uebersetze('zwischenstand') : daten.sieger ? uebersetze('glueckwunsch', daten.sieger) : uebersetze('starkesTurnier'));
  ball(c, BREITE - 90, HOEHE - 62, 68);
}

// Bild als data-URL (synchron – das Teilen muss in der Berührung bleiben, sonst sperrt iOS es).
export function siegerbildDataUrl(turnier, fenster = globalThis) {
  const canvas = fenster.document.createElement('canvas');
  canvas.width = BREITE; canvas.height = HOEHE;
  zeichneSiegerbild(canvas.getContext('2d'), siegerbildDaten(turnier));
  return canvas.toDataURL('image/png');
}

export function dataUrlZuBlob(url, fenster = globalThis) {
  const [kopf, daten] = url.split(',');
  const bytes = Uint8Array.from(fenster.atob(daten), (z) => z.charCodeAt(0));
  return new fenster.Blob([bytes], { type: /data:([^;]+)/.exec(kopf)[1] });
}
