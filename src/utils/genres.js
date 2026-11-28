export const MOVIE_GENRES = [28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 53, 10752, 37];
export const TV_GENRES = [10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10765, 10768, 37];

// Movie and TV use different genre ids (e.g. Action = 28 on movies but 10759 "Action & Adventure" on TV).
// These maps translate a genre list from one media type to the other.
const M2T = { 28: [10759], 12: [10759], 878: [10765], 14: [10765], 10752: [10768], 16: [16], 35: [35], 80: [80], 99: [99], 18: [18], 10751: [10751], 9648: [9648], 37: [37], 53: [80, 9648], 27: [9648], 10749: [18], 36: [18] };
const T2M = { 10759: [28, 12], 10765: [878, 14], 10768: [10752], 10762: [10751], 16: [16], 35: [35], 80: [80], 99: [99], 18: [18], 10751: [10751], 9648: [9648], 37: [37], 10766: [18] };

export function translateGenres(ids = [], from, to) {
  if (from === to) return [...ids];
  const map = from === 'movie' ? M2T : T2M;
  return [...new Set(ids.flatMap((i) => map[i] || []))];
}

// Genres grouped by the same four zones as the Genre Compass map (same colours too)
export const GENRE_GROUPS = [
  { id: 'tl', color: '#5B9BEF', ids: [18, 10749, 36, 10402, 99] },
  { id: 'tr', color: '#F0A04B', ids: [28, 12, 878, 14, 10752, 37] },
  { id: 'bl', color: '#4FB3A9', ids: [35, 10751, 16] },
  { id: 'br', color: '#E2725B', ids: [27, 53, 80, 9648] },
];

// Does an item of `type` match the selected (movie-style) genres?  mode: 'any' | 'all'
export function matchesGenres(item, type, selected, mode = 'any') {
  if (!selected.length) return true;
  const ids = item.genre_ids || [];
  const ok = (g) => (type === 'movie' ? [g] : M2T[g] || []).some((x) => ids.includes(x));
  return mode === 'all' ? selected.every(ok) : selected.some(ok);
}
