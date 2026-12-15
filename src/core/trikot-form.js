// Umriss eines Trikots in Einheitskoordinaten (0…1, oben links), gemeinsam für SVG (Oberfläche),
// Canvas (Siegerbild) und PDF, damit das Trikot überall gleich aussieht.
export const TRIKOT = Object.freeze([
  [0.36, 0.04], [0.14, 0.12], [0, 0.34], [0.17, 0.46], [0.21, 0.4], [0.21, 1], [0.79, 1],
  [0.79, 0.4], [0.83, 0.46], [1, 0.34], [0.86, 0.12], [0.64, 0.04], [0.5, 0.16],
]);

export const trikotPunkte = (x, y, groesse) => TRIKOT.map(([u, v]) => [x + u * groesse, y + v * groesse]);
