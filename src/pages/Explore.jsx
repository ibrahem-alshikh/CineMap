import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiSearch, FiSliders, FiX } from 'react-icons/fi';
import { searchMulti, discover, getPopularPeople } from '../api/tmdb';
import { discoverParams } from '../utils/discoverParams';
import { matchesGenres } from '../utils/genres';
import { rankResults } from '../utils/searchRank';
import { getItemDate } from '../utils/helpers';
import useDebounce from '../hooks/useDebounce';
import ResultCard from '../components/search/ResultCard';
import FilterPanel from '../components/search/FilterPanel';
import SkeletonCard from '../components/ui/SkeletonCard';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';

const DEFAULT = { type: 'all', genres: [], genreMode: 'any', minRating: 0, yearFrom: '', yearTo: '', sort: 'popular' };
const SEARCH_PAGES = 5;

// Old links (/explore?focus=…, /explore?person=…) now live on the map page
export default function ExploreRoute() {
  const [p] = useSearchParams();
  if (p.get('focus') || p.get('person')) return <Navigate to={`/map?${p.toString()}`} replace />;
  return <ExplorePage />;
}

function ExplorePage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') || '').trim();
  const [input, setInput] = useState(params.get('q') || '');
  const debounced = useDebounce(input, 450);
  const [f, setF] = useState(DEFAULT);
  const [showFilters, setShowFilters] = useState(false);
  const [raw, setRaw] = useState([]);
  const [pg, setPg] = useState({ page: 0, total: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [shown, setShown] = useState(10);
  const req = useRef(0);

  // typing updates the URL (live search); opening the page with ?q= fills the box
  useEffect(() => {
    const v = debounced.trim();
    if (v !== q && (v.length >= 2 || v === '')) setParams(v ? { q: v } : {}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  useEffect(() => { if ((params.get('q') || '') !== input.trim()) setInput(params.get('q') || ''); /* eslint-disable-next-line */ }, [params.get('q')]);

  const active = Boolean(f.genres.length || f.minRating || f.yearFrom || f.yearTo);
  const fKey = JSON.stringify(f);

  const loadSearch = useCallback(async (n) => {
    const id = req.current;
    setLoading(true);
    try {
      const { data } = await searchMulti(q, n);
      if (id !== req.current) return;
      setRaw((r) => [...r, ...data.results.filter((x) => ['movie', 'tv', 'person'].includes(x.media_type))]);
      setPg({ page: n, total: data.total_pages || 1 });
    } catch { if (id === req.current) setError(true); }
    finally { if (id === req.current) setLoading(false); }
  }, [q]);

  const loadBrowse = useCallback(async (n) => {
    const id = req.current;
    setLoading(true);
    try {
      let items = [];
      let total = 1;
      if (f.type === 'person') {
        const { data } = await getPopularPeople(n);
        items = data.results.map((r) => ({ ...r, media_type: 'person' }));
        total = data.total_pages;
      } else {
        const types = f.type === 'all' ? ['movie', 'tv'] : [f.type];
        const res = await Promise.all(types.map(async (tp) => {
          const prm = discoverParams(tp, { ...f, pool: f.sort });
          return { tp, data: prm ? (await discover(tp, { ...prm, page: n })).data : { results: [], total_pages: 0 } };
        }));
        res.forEach(({ tp, data }) => { data.results.forEach((r) => items.push({ ...r, media_type: tp })); total = Math.max(total, data.total_pages || 1); });
      }
      if (id !== req.current) return;
      setRaw((r) => (n === 1 ? items : [...r, ...items]));
      setPg({ page: n, total: Math.min(total, 25) });
    } catch { if (id === req.current) setError(true); }
    finally { if (id === req.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fKey]);

  // new query (search mode) or new filters (browse mode) -> start over
  const trigger = q ? `s:${q}` : `b:${fKey}`;
  useEffect(() => {
    req.current += 1;
    setRaw([]); setPg({ page: 0, total: 1 }); setShown(10); setError(false);
    if (q) loadSearch(1); else loadBrowse(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  const items = useMemo(() => {
    const date = (r) => getItemDate(r);
    let list;
    if (q) {
      list = rankResults(raw, q).filter((r) => {
        if (f.type !== 'all' && r.media_type !== f.type) return false;
        if (r.media_type === 'person') return !active;
        if (!matchesGenres(r, r.media_type, f.genres, f.genreMode)) return false;
        if (f.minRating && (r.vote_average || 0) < f.minRating) return false;
        const y = Number(date(r).slice(0, 4)) || 0;
        if (f.yearFrom && y < Number(f.yearFrom)) return false;
        if (f.yearTo && y > Number(f.yearTo)) return false;
        return true;
      });
      if (f.sort === 'rating') list = [...list].filter((r) => (r.vote_count || 0) >= 10 || r.media_type === 'person').sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
      if (f.sort === 'newest') list = [...list].sort((a, b) => date(b).localeCompare(date(a)));
    } else {
      list = raw.filter((r) => r.poster_path || r.profile_path);
      if (f.sort === 'rating') list = [...list].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
      else if (f.sort === 'newest') list = [...list].sort((a, b) => date(b).localeCompare(date(a)));
      else list = [...list].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    }
    const seen = new Set();
    return list.filter((r) => { const k = `${r.media_type}-${r.id}`; return seen.has(k) ? false : seen.add(k); });
  }, [raw, q, f, active]);

  const canMore = q ? pg.page > 0 && pg.page < Math.min(pg.total, SEARCH_PAGES) : pg.page > 0 && pg.page < pg.total;
  // filters can hide most of a page: keep fetching until the list is long enough
  useEffect(() => {
    if (q && !loading && !error && canMore && items.length < shown) loadSearch(pg.page + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, loading, canMore, items.length, shown, pg.page]);

  const more = async () => {
    if (!q) { await loadBrowse(pg.page + 1); return; }
    if (items.length > shown) setShown((s) => s + 10);
    else if (canMore) { await loadSearch(pg.page + 1); setShown((s) => s + 10); }
  };
  const visible = q ? items.slice(0, shown) : items;
  const hasMore = q ? items.length > shown || canMore : canMore;
  const reset = () => setF(DEFAULT);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-4xl font-bold text-ink dark:text-cream md:text-5xl">{q ? t('search.results_for', { q }) : t('search.browse_title')}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">{q ? '' : t('search.browse_sub')}</p>

      <div className="mt-6 flex gap-2">
        <div className="relative flex-1">
          <FiSearch className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('explore.search_placeholder')} aria-label={t('explore.search_placeholder')}
            className="field !rounded-full !py-3 !ps-11 !pe-10 text-lg" />
          {input && <button onClick={() => setInput('')} aria-label={t('common.close')} className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-ink dark:hover:text-cream"><FiX /></button>}
        </div>
        <button onClick={() => setShowFilters((v) => !v)} className="btn-ghost lg:hidden"><FiSliders /> {t('search.filters')}{active && ' •'}</button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[300px_1fr]">
        <aside className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <div className="paper p-5 lg:sticky lg:top-24"><FilterPanel f={f} setF={setF} onReset={reset} active={active} /></div>
        </aside>

        <section aria-live="polite">
          {error ? <ErrorState message={t('errors.network_error')} onRetry={() => { setError(false); (q ? loadSearch : loadBrowse)(pg.page + 1 || 1); }} />
            : (
              <>
                {!loading && visible.length > 0 && q && <p className="mb-4 text-sm text-slate-500">{t('search.count', { n: items.length })}</p>}
                <div className="grid gap-4 xl:grid-cols-2">
                  {visible.map((it, i) => <ResultCard key={`${it.media_type}-${it.id}`} item={it} index={i} />)}
                  {loading && Array.from({ length: visible.length ? 2 : 6 }).map((_, i) => <div key={`s${i}`} className="paper h-44 animate-pulse" />)}
                </div>
                {!loading && visible.length === 0 && (
                  <EmptyState icon="🔎" message={t('search.none')} action={active ? <button onClick={reset} className="btn-ghost">{t('search.reset')}</button> : null} />
                )}
                {!loading && hasMore && visible.length > 0 && (
                  <div className="mt-8 text-center"><button onClick={more} className="btn-primary">{t('search.more')}</button></div>
                )}
              </>
            )}
        </section>
      </div>
    </div>
  );
}
