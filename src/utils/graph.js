import { getTitle, getItemDate, getYear } from './helpers';
import { compassTarget } from './compass';

// TMDB item -> graph node (tx/ty = where the Genre Compass wants this node)
export function toNode(item, type, { isRoot = false } = {}) {
  const genres = item.genre_ids || (item.genres || []).map((g) => g.id);
  const [tx, ty] = compassTarget(genres);
  return {
    id: `${type}-${item.id}`,
    tmdbId: item.id,
    type,
    label: getTitle(item),
    poster: item.poster_path || null,
    rating: item.vote_average || 0,
    votes: item.vote_count || 0,
    year: getYear(getItemDate(item)),
    genres,
    overview: item.overview || '',
    tx, ty,
    expanded: false,
    isRoot,
  };
}
