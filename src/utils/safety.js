// Keeps obviously indecent titles out of every list the site shows (search, discover, trending, map...).
// Edit these lists to taste. Matching is on WHOLE words only, so "Essex" or "Sussex" are not affected.
const BLOCKED = [
  // English
  'sex', 'sexy', 'sexual', 'sexually', 'porn', 'porno', 'pornos', 'pornographic', 'pornography', 'xxx', 'erotic', 'erotica',
  'nude', 'nudes', 'nudity', 'hentai', 'orgy', 'orgies', 'fetish', 'bdsm', 'milf', 'slut', 'sluts', 'whore', 'whores',
  'fuck', 'fucking', 'fucker', 'motherfucker', 'cunt', 'blowjob', 'handjob', 'gangbang', 'threesome', 'anal',
  // Arabic
  'سكس', 'جنس', 'جنسي', 'إباحي', 'اباحي', 'إباحية', 'اباحية', 'عاري', 'عارية', 'عراة', 'نيك', 'شرموطة', 'قحبة', 'عاهرة',
];
// words that, inside a description, clearly mark an adult film
const STRICT_OVERVIEW = ['porn', 'porno', 'pornographic', 'xxx', 'erotic', 'hentai', 'softcore', 'hardcore porn'];

const build = (list) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.join('|')})(?![\\p{L}\\p{N}])`, 'iu');
const TITLE_RE = build(BLOCKED);
const OVERVIEW_RE = build(STRICT_OVERVIEW);

export function isSafe(item) {
  if (!item || typeof item !== 'object') return true;
  if (item.adult === true) return false;
  const names = [item.title, item.name, item.original_title, item.original_name].filter(Boolean).join(' | ');
  if (names && TITLE_RE.test(names)) return false;
  if (item.overview && OVERVIEW_RE.test(item.overview)) return false;
  return true;
}
export const filterSafe = (list) => (Array.isArray(list) ? list.filter(isSafe) : list);

// Cleans a whole TMDB response in place (lists, credits, recommendations...)
export function sanitize(data) {
  if (!data || typeof data !== 'object') return data;
  ['results', 'cast', 'crew'].forEach((k) => { if (Array.isArray(data[k])) data[k] = data[k].filter(isSafe); });
  if (data.combined_credits) sanitize(data.combined_credits);
  if (data.recommendations) sanitize(data.recommendations);
  return data;
}
