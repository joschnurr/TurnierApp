// Testhelfer: kleines Turnier mit festen Ergebnissen.
let nr = 0;
export const spiel = (h, g, tore, extra = {}) => ({
  id: `g${++nr}`, phase: 'gruppe', gruppe: 'A', platz: 1, heim: { team: h }, gast: { team: g },
  heimTeam: tore ? h : null, gastTeam: tore ? g : null, tore, siebenmeter: null, status: tore ? 'beendet' : 'offen', ...extra,
});
export const turnierMit = (spiele, gruppen = { A: [...new Set(spiele.flatMap((s) => [s.heim.team, s.gast.team]))] }, los = {}) =>
  ({ gruppen, spiele, los });
export const fakeStorage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
