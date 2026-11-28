import { getRecs, getSimilar, discover, getPersonCredits } from './tmdb';
import { translateGenres } from '../utils/genres';
import { addHit, createPool, ROLE_JOBS } from '../utils/similarity';

const TALK = [10767, 10763, 10764]; // talk, news, reality: never useful as "similar"
const okEntry = (e) =>
  (e.media_type === 'movie' || e.media_type === 'tv') && e.poster_path && (e.vote_count || 0) >= 50 &&
  !(e.genre_ids || []).some((g) => TALK.includes(g)) && !/self|himself|herself|archive/i.test(e.character || '');
const byPop = (a, b) => (b.popularity || 0) - (a.popularity || 0);

// Collects evidence for one origin title. Which sources run depends on the lens.
// Individual failures are tolerated; if EVERYTHING fails we throw so the UI can show a retry.
export async function gatherCandidates(profile, lens) {
  const pool = createPool();
  const t = profile.type;
  const other = t === 'movie' ? 'tv' : 'movie';
  const tasks = [];
  let failed = 0;
  const run = (promise, handler) =>
    tasks.push(promise.then((r) => handler(r.data)).catch(() => { failed++; }));

  const story = lens === 'smart' || lens === 'story';
  const genre = lens === 'smart' || lens === 'genre';
  const cast = lens === 'smart' || lens === 'cast';
  const crew = lens === 'smart' || lens === 'crew';

  if (story) {
    run(getRecs(t, profile.id), (d) => d.results.forEach((it, i) => addHit(pool, it, t, 'rec', i)));
    run(getSimilar(t, profile.id), (d) => d.results.forEach((it, i) => addHit(pool, it, t, 'sim', i)));
    profile.keywords.slice(0, lens === 'story' ? 6 : 4).forEach((k) => {
      [t, other].forEach((tp) =>
        run(discover(tp, { with_keywords: k.id }), (d) => d.results.slice(0, 15).forEach((it) => addHit(pool, it, tp, 'kw', k.name))));
    });
  }
  if (genre && profile.genres.length) {
    const g = profile.genres.slice(0, 3);
    const og = translateGenres(g, t, other);
    const touch = (tp) => (d) => d.results.forEach((it) => addHit(pool, it, tp, 'pool'));
    run(discover(t, { with_genres: g.slice(0, 2).join(','), 'vote_count.gte': 200 }), touch(t));
    run(discover(t, { with_genres: g.join(','), 'vote_count.gte': 150, page: 2 }), touch(t));
    if (og.length) run(discover(other, { with_genres: og.slice(0, 2).join(lens === 'genre' ? ',' : '|'), 'vote_count.gte': 200 }), touch(other));
  }
  if (cast) {
    profile.cast.slice(0, lens === 'cast' ? 5 : 2).forEach((p) =>
      run(getPersonCredits(p.id), (d) =>
        (d.cast || []).filter(okEntry).sort(byPop).slice(0, 14).forEach((it) => addHit(pool, it, it.media_type, 'cast', p.name))));
  }
  if (crew) {
    profile.crew.slice(0, lens === 'crew' ? 4 : 2).forEach((p) =>
      run(getPersonCredits(p.id), (d) =>
        (d.crew || []).filter((c) => ROLE_JOBS[p.role].includes(c.job) && okEntry(c)).sort(byPop).slice(0, 14)
          .forEach((it) => addHit(pool, it, it.media_type, 'crew', { name: p.name, role: p.role }))));
  }

  await Promise.all(tasks);
  if (tasks.length && failed === tasks.length) throw Object.assign(new Error('network'), { friendly: 'network' });
  return pool;
}
