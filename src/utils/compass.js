// "Genre Compass": every genre has a place on a 2D map. A title is pulled toward the average
// position of its genres, so pure genres sit in the corners and hybrids (action-comedy...) land between them.
export const COMPASS_RX = 430;
export const COMPASS_RY = 250;

//  x: -1 left ... +1 right     y: -1 top ... +1 bottom
const A = {
  18: [-0.85, -0.7], 10749: [-0.7, -0.25], 36: [-0.75, -0.85], 99: [-0.92, -0.4], 10402: [-0.55, -0.1], 10766: [-0.8, -0.3],
  28: [0.85, -0.65], 12: [0.7, -0.85], 10752: [0.6, -0.45], 37: [0.55, -0.9], 10759: [0.8, -0.72], 10768: [0.6, -0.45],
  878: [0.95, -0.1], 14: [0.45, 0.15], 10765: [0.82, 0.0],
  35: [-0.75, 0.75], 10751: [-0.6, 0.9], 16: [-0.35, 0.9], 10762: [-0.5, 0.95], 10764: [-0.92, 0.5], 10770: [-0.5, 0.3],
  27: [0.85, 0.8], 53: [0.55, 0.65], 80: [0.3, 0.85], 9648: [0.4, 0.55],
};

export function compassTarget(genreIds = []) {
  const pts = genreIds.map((g) => A[g]).filter(Boolean);
  if (!pts.length) return [0, 0];
  let x = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  let y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  // averaging pulls multi-genre titles toward the middle; stretch the direction so every zone is actually used
  const len = Math.hypot(x, y);
  if (len > 0) { const k = Math.min(1.1, len * 2.1) / len; x *= k; y *= k; }
  return [x, y];
}

export const COMPASS_ZONES = [
  { id: 'tl', x: -1, y: -1 },
  { id: 'tr', x: 1, y: -1 },
  { id: 'bl', x: -1, y: 1 },
  { id: 'br', x: 1, y: 1 },
];
