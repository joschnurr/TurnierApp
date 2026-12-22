// Inhalt des Siegerbilds (Abschlusstabelle zum Teilen). Rein, ohne Canvas.
import { endplatzierung } from './ko.js';
import { tabelle } from './tabelle.js';
import { rundenVon } from './spielplan.js';
import { farbeVon } from './farben.js';
import { t } from './sprache.js';

export function siegerbildDaten(turnier) {
  const runden = rundenVon(turnier).length;
  // Punkte/Tore aus der Tageswertung (Liga) bzw. der eigenen Gruppe (Gruppenmodus).
  const werte = new Map();
  for (const g of Object.keys(turnier.gruppen)) for (const z of tabelle(turnier, g).zeilen) werte.set(z.teamId, z);
  const team = (id) => turnier.teams.find((x) => x.id === id);
  const zeilen = endplatzierung(turnier).map((p) => {
    const z = werte.get(p.teamId);
    const t = team(p.teamId);
    return { rang: p.rang, name: t?.name ?? '?', hex: farbeVon(t?.farbe)?.hex ?? null, punkte: z?.punkte ?? 0, tore: `${z?.tore ?? 0}:${z?.gegen ?? 0}` };
  });
  const erste = zeilen.filter((z) => z.rang === 1);
  return {
    titel: turnier.name,
    untertitel: runden > 1 ? t('tageswertung') : t('abschlusstabelle'),
    vorlaeufig: !turnier.spiele.every((s) => s.status === 'beendet'),
    zeilen,
    sieger: erste.length === 1 ? erste[0].name : null,
    // „Rot vor Grün nach Siebenmeterschießen 4:3“ – Sieger zuerst, höhere Trefferzahl zuerst
    hinweise: (turnier.entscheidungen ?? []).map((e) => {
      const [a, b] = e.tore[0] > e.tore[1] ? [0, 1] : [1, 0];
      return t('entscheidungBild', team(e.teams[a])?.name ?? '?', team(e.teams[b])?.name ?? '?', e.tore[a], e.tore[b]);
    }),
  };
}
