const norm = (s = '') => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

// Results whose title contains every typed word (as the start of a word) come first, then by popularity.
export function rankResults(results, query) {
  const words = norm(query).split(' ').filter(Boolean);
  const tier = (r) => {
    const titles = [r.title, r.name, r.original_title, r.original_name].filter(Boolean).map((x) => norm(x).split(' '));
    return titles.some((tw) => words.every((w) => tw.some((x) => x.startsWith(w)))) ? 2 : 1;
  };
  return results.map((r) => ({ r, t: tier(r) }))
    .sort((a, b) => b.t - a.t || (b.r.popularity || 0) - (a.r.popularity || 0))
    .map((x) => x.r);
}
