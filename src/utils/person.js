import { toNode } from './graph';

const TALK = [10767, 10763, 10764];
const WRITER_JOBS = ['Writer', 'Screenplay', 'Story', 'Creator'];

export const toPersonNode = (p) => ({
  id: `person-${p.id}`, tmdbId: p.id, type: 'person', label: p.name, poster: p.profile_path || null,
  rating: 0, votes: 0, year: '', dept: p.known_for_department || '', genres: [], overview: p.biography || '',
  tx: 0, ty: 0, expanded: false, isRoot: true,
});

// Turns a person's combined credits into ranked graph picks (their movies/series, best first).
export function personWorks(credits, person, { filter = 'all', existing = new Set() } = {}) {
  const map = new Map();
  const add = (e, role) => {
    if (!(e.media_type === 'movie' || e.media_type === 'tv') || !e.poster_path || (e.vote_count || 0) < 20) return;
    if ((e.genre_ids || []).some((g) => TALK.includes(g)) || /self|himself|herself|archive/i.test(e.character || '')) return;
    if (filter !== 'all' && e.media_type !== filter) return;
    const key = `${e.media_type}-${e.id}`;
    let w = map.get(key);
    if (!w) { w = { key, e, cast: false, chars: new Set(), crew: new Set() }; map.set(key, w); }
    if (role === 'cast') { w.cast = true; if (e.character) w.chars.add(e.character); } else w.crew.add(role);
  };
  (credits.cast || []).forEach((e) => add(e, 'cast'));
  (credits.crew || []).forEach((e) => { if (e.job === 'Director') add(e, 'Director'); else if (WRITER_JOBS.includes(e.job)) add(e, 'Writer'); });

  const works = [];
  map.forEach((w) => {
    if (existing.has(w.key)) return;
    const e = w.e;
    const score = (Math.min(10, e.vote_average || 0) / 10) * 0.5 + Math.min(1, (e.vote_count || 0) / 3000) * 0.3 + Math.min(1, (e.popularity || 0) / 100) * 0.2 + (w.crew.has('Director') ? 0.1 : 0);
    const reasons = [];
    if (w.cast) {
      reasons.push({ kind: 'cast', values: [person.label] });
      if (w.chars.size) reasons.push({ kind: 'role', values: [...w.chars].slice(0, 2) });
    }
    w.crew.forEach((role) => reasons.push({ kind: 'crew', values: [{ name: person.label, role }] }));
    works.push({ node: toNode(e, e.media_type), kind: w.cast ? 'cast' : 'crew', reasons, score });
  });
  works.sort((a, b) => b.score - a.score);
  return { works, total: map.size };
}
