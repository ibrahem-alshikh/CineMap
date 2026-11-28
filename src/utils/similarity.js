// ─────────────────────────────────────────────────────────────────────────────
//  CineMap "Affinity Engine"
//  Instead of trusting one endpoint, we collect EVIDENCE for each candidate title from
//  independent sources and score it:
//    story   – TMDB recommendations/similar rank + how many of the origin's plot keywords it shares
//    genre   – Jaccard overlap of genres (genres are translated between movie <-> TV ids)
//    people  – shared actors, director, writer/creator
//    quality – small prior so well-rated titles win ties
//  Titles backed by several independent kinds of evidence get a "triangulation bonus".
//  The final pick is re-ranked to avoid franchise spam and to keep a movie/TV balance.
// ─────────────────────────────────────────────────────────────────────────────
import { translateGenres } from './genres';
import { toNode } from './graph';

const GENERIC_KW = new Set([
  'based on novel or book', 'sequel', 'duringcreditsstinger', 'aftercreditsstinger', 'woman director', 'remake',
  'based on comic', 'based on true story', 'based on a true story', 'franchise', 'reboot', 'miniseries', 'anime', 'based on young adult novel',
]);
export const ROLE_JOBS = { Director: ['Director'], Writer: ['Writer', 'Screenplay', 'Story', 'Novel'], Creator: ['Creator'] };

const uniqBy = (arr, f) => { const s = new Set(); return arr.filter((x) => (s.has(f(x)) ? false : s.add(f(x)))); };

// TMDB details (+credits +keywords) -> compact profile of the origin title
export function extractProfile(type, d) {
  const kws = (type === 'movie' ? d.keywords?.keywords : d.keywords?.results) || [];
  const crew = d.credits?.crew || [];
  const people = [];
  crew.filter((p) => p.job === 'Director').slice(0, 2).forEach((p) => people.push({ id: p.id, name: p.name, role: 'Director' }));
  (d.created_by || []).slice(0, 2).forEach((p) => people.push({ id: p.id, name: p.name, role: 'Creator' }));
  crew.filter((p) => ROLE_JOBS.Writer.includes(p.job)).slice(0, 2).forEach((p) => people.push({ id: p.id, name: p.name, role: 'Writer' }));
  return {
    type, id: d.id, title: d.title || d.name || '',
    genres: (d.genres || []).map((g) => g.id),
    keywords: kws.filter((k) => !GENERIC_KW.has(k.name.toLowerCase())).slice(0, 12),
    cast: (d.credits?.cast || []).slice(0, 5).map((p) => ({ id: p.id, name: p.name })),
    crew: uniqBy(people, (p) => `${p.id}-${p.role}`),
  };
}

// ── evidence pool ───────────────────────────────────────────────────────────
export const createPool = () => new Map();

export function addHit(pool, item, type, kind, payload) {
  if (!item || !item.poster_path) return;
  const key = `${type}-${item.id}`;
  let c = pool.get(key);
  if (!c) {
    c = { key, type, item, rec: null, sim: null, kw: new Set(), cast: new Set(), crew: new Map() };
    pool.set(key, c);
  }
  if (kind === 'rec') c.rec = c.rec == null ? payload : Math.min(c.rec, payload);
  else if (kind === 'sim') c.sim = c.sim == null ? payload : Math.min(c.sim, payload);
  else if (kind === 'kw') c.kw.add(payload);
  else if (kind === 'cast') c.cast.add(payload);
  else if (kind === 'crew') c.crew.set(payload.name, payload.role);
}

// ── scoring ─────────────────────────────────────────────────────────────────
const WEIGHTS = {
  smart: { story: 1.0, genre: 0.8, people: 0.9, quality: 0.4 },
  story: { story: 1.3, genre: 0.35, people: 0.1, quality: 0.3 },
  genre: { story: 0.15, genre: 2.0, people: 0, quality: 0.5 },
  cast: { story: 0.1, genre: 0.1, people: 1.6, quality: 0.2 },
  crew: { story: 0.1, genre: 0.1, people: 1.6, quality: 0.2 },
};
const ROLE_W = { Director: 0.8, Creator: 0.8, Writer: 0.6 };
const rankScore = (r) => (r == null ? 0 : 1 / (1 + r / 6));

export function scorePool(pool, profile, lens) {
  const w = WEIGHTS[lens] || WEIGHTS.smart;
  const out = [];
  pool.forEach((c) => {
    if (c.key === `${profile.type}-${profile.id}`) return;
    const it = c.item;
    const mine = new Set(translateGenres(profile.genres, profile.type, c.type));
    const theirs = it.genre_ids || [];
    const shared = theirs.filter((g) => mine.has(g));
    const union = new Set([...mine, ...theirs]);
    const genre = union.size ? shared.length / union.size : 0;

    const kwScore = 1 - Math.pow(0.6, c.kw.size);
    const story = 1 - (1 - rankScore(c.rec)) * (1 - rankScore(c.sim) * 0.7) * (1 - kwScore);
    const castScore = 1 - Math.pow(0.5, c.cast.size);
    let crewScore = 0;
    let crewLeft = 1;
    c.crew.forEach((role) => { crewLeft *= 1 - (ROLE_W[role] || 0.5); });
    crewScore = 1 - crewLeft;
    const people = lens === 'cast' ? castScore : lens === 'crew' ? crewScore : 1 - (1 - castScore) * (1 - crewScore);
    const quality = (Math.min(10, it.vote_average || 0) / 10) * Math.min(1, (it.vote_count || 0) / 400);

    let score = w.story * story + w.genre * genre + w.people * people + w.quality * quality;
    const families = (story > 0.25 ? 1 : 0) + (genre > 0.4 ? 1 : 0) + (people > 0 ? 1 : 0);
    if (families >= 2) score *= 1 + 0.2 * (families - 1); // triangulation bonus
    if (lens === 'cast' && !c.cast.size) score *= 0.15;
    if (lens === 'crew' && !c.crew.size) score *= 0.15;
    if (lens === 'genre' && genre === 0) score *= 0.15;

    const contrib = { story: w.story * story, genre: w.genre * genre, cast: w.people * castScore, crew: w.people * crewScore };
    const kind = lens === 'cast' || lens === 'crew' ? lens : Object.entries(contrib).sort((a, b) => b[1] - a[1])[0][0];

    const reasons = [];
    if (c.cast.size) reasons.push({ kind: 'cast', values: [...c.cast].slice(0, 3) });
    if (c.crew.size) reasons.push({ kind: 'crew', values: [...c.crew].slice(0, 2).map(([name, role]) => ({ name, role })) });
    if (c.kw.size) reasons.push({ kind: 'story', values: [...c.kw].slice(0, 3) });
    else if (c.rec != null && c.rec < 12) reasons.push({ kind: 'rec' });
    if (shared.length) reasons.push({ kind: 'genre', values: shared.slice(0, 3) });

    out.push({
      key: c.key, type: c.type, item: it, score, kind, reasons,
      match: Math.max(35, Math.min(99, Math.round(100 * (1 - Math.exp(-score * 0.85))))),
    });
  });
  return out.sort((a, b) => b.score - a.score);
}

// ── picking ─────────────────────────────────────────────────────────────────
const norm = (s = '') => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
function sameFranchise(a, b) {
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  return i >= 7 && i >= Math.min(x.length, y.length) * 0.6;
}

export function pickTop(scored, { count, filter, nodeType, existing, rootTitle }) {
  let pool = scored.filter((c) => !existing.has(`${c.type}-${c.item.id}`) && (filter === 'all' || c.type === filter));
  const titles = [rootTitle];
  const picks = [];
  const title = (c) => c.item.title || c.item.name || '';
  const take = (c) => { picks.push(c); titles.push(title(c)); pool = pool.filter((x) => x !== c); };
  const best = (list) => {
    let top = null, topS = -1;
    list.forEach((c) => {
      const s = c.score * (titles.some((t) => sameFranchise(t, title(c))) ? 0.55 : 1); // franchise damping
      if (s > topS) { top = c; topS = s; }
    });
    return top;
  };
  // keep a movie/TV mix when the user wants both and we have both
  const crossQuota = filter === 'all' && picks.length === 0 ? Math.floor(count * 0.35) : 0;
  for (let i = 0; i < crossQuota; i++) {
    const c = best(pool.filter((x) => x.type !== nodeType && x.score > 0.25));
    if (c) take(c);
  }
  while (picks.length < count && pool.length) take(best(pool));
  return picks.map((c) => ({
    node: { ...toNode(c.item, c.type), match: c.match },
    kind: c.kind, reasons: c.reasons, score: c.score,
  }));
}
