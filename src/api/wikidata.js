// Achievements (awards + nominations) come from Wikidata, which TMDB links through `external_ids.wikidata_id`.
// Wikidata's public API allows browser requests (origin=*), no key needed.
const API = 'https://www.wikidata.org/w/api.php';
const call = async (params) => {
  const r = await fetch(`${API}?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`);
  if (!r.ok) throw new Error('wikidata');
  return r.json();
};
const yearOf = (t) => { const m = /^[+-]?(\d{4})/.exec(t || ''); return m ? Number(m[1]) : null; };

const MAJORS = {
  oscar: /academy award/i, globe: /golden globe/i, bafta: /bafta|british academy/i, emmy: /emmy/i,
};

export async function getAwards(qid, lang = 'en') {
  const ent = await call({ action: 'wbgetentities', ids: qid, props: 'claims' });
  const claims = ent.entities?.[qid]?.claims || {};
  const read = (prop) => (claims[prop] || []).map((c) => ({
    id: c.mainsnak?.datavalue?.value?.id,
    year: yearOf(c.qualifiers?.P585?.[0]?.datavalue?.value?.time),
    work: c.qualifiers?.P1686?.[0]?.datavalue?.value?.id || null,
  })).filter((x) => x.id);
  const wins = read('P166');
  const noms = read('P1411');
  if (!wins.length && !noms.length) return { wins: [], noms: [], majors: {} };

  const ids = [...new Set([...wins, ...noms].flatMap((x) => [x.id, x.work]).filter(Boolean))].slice(0, 150);
  const chunks = [];
  for (let i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));
  const labels = {};
  const res = await Promise.all(chunks.map((c) => call({ action: 'wbgetentities', ids: c.join('|'), props: 'labels', languages: 'en|ar' })));
  res.forEach((r) => Object.entries(r.entities || {}).forEach(([id, e]) => {
    labels[id] = { en: e.labels?.en?.value, loc: e.labels?.[lang]?.value || e.labels?.en?.value };
  }));

  const shape = (list) => list.filter((x) => labels[x.id]).map((x) => ({
    id: x.id, label: labels[x.id].loc, labelEn: labels[x.id].en || '', year: x.year, work: x.work ? labels[x.work]?.loc || null : null,
  })).sort((a, b) => (b.year || 0) - (a.year || 0));
  const w = shape(wins), n = shape(noms);
  const majors = {};
  Object.entries(MAJORS).forEach(([k, re]) => {
    const mw = w.filter((x) => re.test(x.labelEn)).length;
    const mn = n.filter((x) => re.test(x.labelEn)).length;
    if (mw || mn) majors[k] = { wins: mw, noms: mn };
  });
  return { wins: w, noms: n, majors, totalWins: wins.length, totalNoms: noms.length };
}
