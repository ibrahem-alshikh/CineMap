import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { discover } from '../../api/tmdb';
import { MOVIE_GENRES, TV_GENRES } from '../../utils/genres';
import MovieGrid from '../movie/MovieGrid';
import { useLanguage } from '../../context/LanguageContext';

export default function CategoryBrowser() {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const [type, setType] = useState('movie');
  const [genre, setGenre] = useState(28);
  const [sort, setSort] = useState('popularity.desc');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  const genres = type === 'movie' ? MOVIE_GENRES : TV_GENRES;
  const switchType = (tp) => { setType(tp); setGenre(tp === 'movie' ? 28 : 10759); };

  useEffect(() => {
    let off = false;
    setLoading(true);
    setError(null);
    discover(type, { with_genres: genre, sort_by: sort, 'vote_count.gte': sort === 'vote_average.desc' ? 800 : 150 })
      .then(({ data }) => { if (!off) setItems(data.results.filter((r) => r.poster_path).slice(0, 12)); })
      .catch(() => { if (!off) setError(true); })
      .finally(() => { if (!off) setLoading(false); });
    return () => { off = true; };
  }, [type, genre, sort, lang, tick]);

  const Seg = ({ value, set, opts }) => (
    <div className="inline-flex rounded-full border border-fern/30 p-0.5 dark:border-sand/30">
      {opts.map(([v, l]) => (
        <button key={v} onClick={() => set(v)} className={`rounded-full px-4 py-1 text-sm font-semibold transition ${value === v ? 'bg-fern text-cream dark:bg-gold dark:text-ink' : 'text-fern dark:text-sand'}`}>{l}</button>
      ))}
    </div>
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {Seg({ value: type, set: switchType, opts: [['movie', t('common.movies')], ['tv', t('common.tv_shows')]] })}
        {Seg({ value: sort, set: setSort, opts: [['popularity.desc', t('home.popular')], ['vote_average.desc', t('home.top_rated')]] })}
      </div>
      <div className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
        {genres.map((g) => (
          <button key={g} onClick={() => setGenre(g)} className={`chip flex-none ${genre === g ? 'chip-active' : 'hover:bg-fern/10 dark:hover:bg-sand/10'}`}>{t(`genre.${g}`)}</button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={`${type}-${genre}-${sort}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <MovieGrid items={items} mediaType={type} loading={loading} error={error ? t('errors.network_error') : null} onRetry={() => setTick((n) => n + 1)} emptyMessage={t('common.nothing_here')} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
