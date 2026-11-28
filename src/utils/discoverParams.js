import { translateGenres } from './genres';

export const ERAS = { any: null, 2020: [2020, 2029], 2010: [2010, 2019], 2000: [2000, 2009], 1990: [1990, 1999], 1980: [1980, 1989], classic: [1900, 1979] };
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Builds the TMDB /discover query for one media type from the picker / browse filters.
 * Returns null when this media type can't satisfy the filters (e.g. a genre TV doesn't have).
 *   f = { genres:[movieGenreIds], genreMode:'any'|'all', minRating, era, yearFrom, yearTo, runtime, lang, pool }
 *   pool: 'popular' | 'top' | 'gems' | 'new'
 */
export function discoverParams(type, f) {
  const p = { include_adult: false };
  const genres = f.genres || [];
  if (genres.length) {
    const g = type === 'movie' ? genres : translateGenres(genres, 'movie', 'tv');
    if (!g.length) return null;
    p.with_genres = g.join(f.genreMode === 'all' ? ',' : '|');
  }
  const dk = type === 'movie' ? 'primary_release_date' : 'first_air_date';
  const era = ERAS[f.era] || null;
  const from = f.yearFrom || era?.[0];
  const to = f.yearTo || era?.[1];
  if (from) p[`${dk}.gte`] = `${from}-01-01`;
  const toDate = to ? `${to}-12-31` : null;
  p[`${dk}.lte`] = toDate && toDate < today() ? toDate : today(); // never suggest unreleased titles
  if (f.minRating) p['vote_average.gte'] = f.minRating;
  if (f.runtime && type === 'movie') {
    if (f.runtime === 'short') p['with_runtime.lte'] = 89;
    if (f.runtime === 'medium') { p['with_runtime.gte'] = 90; p['with_runtime.lte'] = 120; }
    if (f.runtime === 'long') p['with_runtime.gte'] = 121;
  }
  if (f.lang) p.with_original_language = f.lang;

  const m = type === 'movie';
  switch (f.pool) {
    case 'top': return { ...p, sort_by: 'vote_average.desc', 'vote_count.gte': m ? 1500 : 400 };
    case 'gems': return { ...p, sort_by: 'vote_average.desc', 'vote_count.gte': 150, 'vote_count.lte': m ? 3000 : 1200, 'vote_average.gte': Math.max(f.minRating || 0, 7) };
    case 'new': return { ...p, sort_by: `${dk}.desc`, 'vote_count.gte': m ? 30 : 15 };
    case 'rating': return { ...p, sort_by: 'vote_average.desc', 'vote_count.gte': m ? 500 : 150 };
    case 'newest': return { ...p, sort_by: `${dk}.desc`, 'vote_count.gte': m ? 20 : 10 };
    default: return { ...p, sort_by: 'popularity.desc', 'vote_count.gte': m ? 100 : 60 };
  }
}
