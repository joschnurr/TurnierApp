// Einstieg im Browser. __TURNIER_STAND__ setzt der Build (Version, Commit, Datum).
/* global __TURNIER_STAND__ */
import { starteApp } from './ui/app.js';
import { freischalten, spiele } from './ui/toene.js';
import { halteWach, loesen } from './ui/wach.js';
import { erstellePdf, teile } from './ui/pdf.js';
import { dateiname } from './core/auswertung.js';

const stand = typeof __TURNIER_STAND__ === 'object' ? __TURNIER_STAND__ : { version: '', commit: '', datum: '' };
starteApp(window, { dienste: { stand, freischalten: () => freischalten(window), spiele, halteWach, loesen,
  pdf: (t) => teile(erstellePdf(t), dateiname(t), window) } });
// iOS gibt Ton erst nach einer Berührung frei – die erste Berührung irgendwo genügt.
window.addEventListener('pointerdown', () => freischalten(window), { once: true });

// Offline-Betrieb: Service Worker nur über https (bzw. localhost) – file:// kennt keinen.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
