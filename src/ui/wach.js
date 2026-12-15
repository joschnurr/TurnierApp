// Bildschirm wach halten, solange ein Turnier offen ist. Erst die Screen Wake Lock API; wo sie
// fehlt oder scheitert (Homescreen-App vor iOS 18.4), ein stummes Video in Schleife. Die Videos
// stammen aus nosleep.js (MIT); dessen Klasse selbst greift immer zur Wake Lock API und taugt
// deshalb nicht als Ersatz.
import medien from 'nosleep.js/src/media.js';

export class StummesVideo {
  constructor(document = globalThis.document) {
    const v = document.createElement('video');
    v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('loop', ''); v.setAttribute('title', 'Bildschirm wach');
    v.muted = true;
    for (const [typ, src] of [['webm', medien.webm], ['mp4', medien.mp4]]) {
      const s = document.createElement('source'); s.src = src; s.type = `video/${typ}`; v.appendChild(s);
    }
    this.video = v;
  }
  enable() { return Promise.resolve(this.video.play?.()); }
  disable() { this.video.pause?.(); }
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
        }
      };
      document.addEventListener('visibilitychange', beiRueckkehr);
      zustand = { art: 'wakelock', sperre, beiRueckkehr, document };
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
