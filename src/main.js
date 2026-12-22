// Einstieg im Browser. __TURNIER_STAND__ setzt der Build (Version, Commit, Datum).
/* global __TURNIER_STAND__ */
import { t as tx } from './core/sprache.js';
import { starteApp } from './ui/app.js';
import { freischalten, spiele, tonBereit } from './ui/toene.js';
import { halteWach, loesen } from './ui/wach.js';
import { erstellePdf, teile } from './ui/pdf.js';
import { dateiname } from './core/auswertung.js';
import { siegerbildDataUrl, dataUrlZuBlob } from './ui/siegerbild.js';

const stand = typeof __TURNIER_STAND__ === 'object' ? __TURNIER_STAND__ : { version: '', commit: '', datum: '' };
starteApp(window, { dienste: { stand, freischalten: () => freischalten(window), tonBereit, spiele, halteWach, loesen,
  pdf: (t) => teile(erstellePdf(t, { siegerbild: siegerbildDataUrl(t, window) }), dateiname(t), window),
  siegerbild: (t) => teile(dataUrlZuBlob(siegerbildDataUrl(t, window), window), dateiname(t).replace(/^[^_]+_/, `${tx('dateiBild')}_`).replace(/\.pdf$/, '.png'), window) } });
// iOS gibt Ton erst nach einer Berührung frei und sperrt ihn nach Anruf oder Hintergrund wieder:
// jedes Antippen weckt ihn, solange er nicht läuft (click/touchend zählen als Nutzergeste).
for (const ereignis of ['click', 'touchend']) window.addEventListener(ereignis, () => { if (!tonBereit()) freischalten(window); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !tonBereit()) freischalten(window); });

// Offline-Betrieb: Service Worker nur über https (bzw. localhost) – file:// kennt keinen.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
