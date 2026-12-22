// Bildschirm wach halten, solange ein Turnier offen ist. Erst die Screen Wake Lock API; wo sie
// fehlt oder scheitert (Homescreen-App vor iOS 18.4), ein stummes Video in Schleife. Die Videos
// stammen aus nosleep.js (MIT); dessen Klasse selbst greift immer zur Wake Lock API und taugt
// deshalb nicht als Ersatz.
import { t } from '../core/sprache.js';
import medien from 'nosleep.js/src/media.js';

export class StummesVideo {
  constructor(document = globalThis.document) {
    const v = document.createElement('video');
    v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('loop', ''); v.setAttribute('title', t('bildschirmWach'));
    v.muted = true;
    for (const [typ, src] of [['webm', medien.webm], ['mp4', medien.mp4]]) {
      const s = document.createElement('source'); s.src = src; s.type = `video/${typ}`; v.appendChild(s);
    }
    this.video = v;
  }
  enable() { return Promise.resolve(this.video.play?.()); }
  disable() { this.video.pause?.(); }
}

// Homescreen-App auf iOS vor 18.4: wakeLock.request() gelingt, hält den Bildschirm aber nicht an
// (WebKit-Fehler 254545) – dort läuft das stumme Video zusätzlich.
export function brauchtVideo(navigator) {
  if (navigator?.standalone !== true) return false;
  const m = /OS (\d+)_(\d+)/.exec(navigator.userAgent ?? '');
  if (!m) return false;
  const [haupt, neben] = [Number(m[1]), Number(m[2])];
  return haupt < 18 || (haupt === 18 && neben < 4);
}

let zustand = null; // { art, sperre?, ersatz?, beiRueckkehr, document }

async function fordereAn(navigator) {
  const sperre = await navigator.wakeLock.request('screen');
  return sperre;
}

export async function halteWach({ navigator = globalThis.navigator, document = globalThis.document, NoSleep = StummesVideo } = {}) {
  await loesen();
  if (navigator?.wakeLock?.request) {
    try {
      const sperre = await fordereAn(navigator);
      const beiRueckkehr = async () => {
        if (document.visibilityState === 'visible' && zustand?.art === 'wakelock') {
          try { zustand.sperre = await fordereAn(navigator); } catch { /* nächster Versuch beim nächsten Wechsel */ }
          zustand?.ersatz?.enable().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', beiRueckkehr);
      zustand = { art: 'wakelock', sperre, beiRueckkehr, document };
      if (brauchtVideo(navigator)) {
        try {
          const ersatz = new NoSleep(document);
          await ersatz.enable();
          zustand.ersatz = ersatz;
          return 'wakelock+video';
        } catch { /* Wake Lock allein */ }
      }
      return 'wakelock';
    } catch { /* weiter mit dem Video */ }
  }
  try {
    const ersatz = new NoSleep(document);
    await ersatz.enable();
    zustand = { art: 'video', ersatz, document };
    return 'video';
  } catch {
    zustand = null;
    return 'nichts';
  }
}

export async function loesen() {
  const z = zustand; zustand = null;
  if (!z) return;
  if (z.beiRueckkehr) z.document.removeEventListener('visibilitychange', z.beiRueckkehr);
  try { await z.sperre?.release?.(); } catch { /* schon frei */ }
  z.ersatz?.disable();
}
