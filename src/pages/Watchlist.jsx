import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useWatchlist } from '../context/WatchlistContext';
import MovieGrid from '../components/movie/MovieGrid';
import EmptyState from '../components/ui/EmptyState';

export default function Watchlist() {
  const { t } = useTranslation();
  const { items, loading, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const [tab, setTab] = useState('all');
  const [sort, setSort] = useState('recent');

  // watchlist docs -> TMDB-shaped objects so MovieCard can render them
  const shown = useMemo(() => {
    let list = tab === 'all' ? items : items.filter((i) => i.mediaType === tab);
    if (sort === 'rating') list = [...list].sort((a, b) => (b.voteAverage || 0) - (a.voteAverage || 0));
    return list.map((i) => ({
      id: i.movieId, media_type: i.mediaType, title: i.title, poster_path: i.posterPath,
      vote_average: i.voteAverage, release_date: i.year, _raw: i,
    }));
  }, [items, tab, sort]);

  const remove = async (item) => {
    const raw = item._raw;
    try {
      await removeFromWatchlist(raw.mediaType, raw.movieId);
      // Undo: re-add the same entry
      toast((tt) => (
        <span className="flex items-center gap-3">
          {t('watchlist.removed')}
          <button className="font-semibold text-primary underline" onClick={async () => {
            toast.dismiss(tt.id);
            try { await addToWatchlist(raw, raw.mediaType); } catch { toast.error(t('errors.network_error')); }
          }}>{t('watchlist.undo')}</button>
        </span>
      ), { duration: 5000 });
    } catch { toast.error(t('errors.network_error')); }
  };

  const tabCls = (k) =>
    `rounded-lg px-4 py-1.5 text-sm font-medium transition ${tab === k ? 'btn-primary' : 'text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700'}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          {t('watchlist.title')} <span className="text-lg font-normal text-slate-400">({items.length})</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {[['all', t('common.all')], ['movie', t('common.movies')], ['tv', t('common.tv_shows')]].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={tabCls(k)}>{label}</button>
          ))}
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('watchlist.sort')}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
            <option value="recent">{t('watchlist.sort_recent')}</option>
            <option value="rating">{t('watchlist.sort_rating')}</option>
          </select>
        </div>
      </div>

      {!loading && items.length === 0 ? (
        <EmptyState icon="🍿" title={t('watchlist.empty_title')} message={t('watchlist.empty_message')}
          action={<Link to="/explore" className="px-5 py-2.5 font-semibold btn-primary">{t('home.start_exploring')}</Link>} />
      ) : (
        <MovieGrid items={shown} loading={loading} emptyMessage={t('common.nothing_here')} onRemove={remove} />
      )}
    </div>
  );
}
