import RecentlyViewed from '../components/home/RecentlyViewed';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Hero from '../components/home/Hero';
import Marquee from '../components/home/Marquee';
import Rail from '../components/home/Rail';
import UpcomingCard from '../components/home/UpcomingCard';
import CategoryBrowser from '../components/home/CategoryBrowser';
import PickerGame from '../components/home/PickerGame';
import MovieCard from '../components/movie/MovieCard';
import SkeletonCard from '../components/ui/SkeletonCard';
import ErrorState from '../components/ui/ErrorState';
import Reveal from '../components/ui/Reveal';
import SectionTitle from '../components/ui/SectionTitle';
import { getTrendingMovies, getTrendingTV, getUpcoming } from '../api/tmdb';
import { useLanguage } from '../context/LanguageContext';
import { getTitle } from '../utils/helpers';

export default function Home() {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const [movies, setMovies] = useState([]);
  const [shows, setShows] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [tab, setTab] = useState('movie');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = useRef(0);
  const load = useCallback(async () => {
    const mine = ++token.current; // a newer load (e.g. after a language switch) makes this one stale
    setLoading(true);
    setError(null);
    const res = await Promise.allSettled([getTrendingMovies(), getTrendingTV(), getUpcoming()]);
    if (mine !== token.current) return;
    if (res[0].status === 'rejected' && res[1].status === 'rejected') {
      setError(res[0].reason?.friendly === 'invalid_key' ? 'invalid_key' : 'network_error');
    } else {
      if (res[0].status === 'fulfilled') setMovies(res[0].value.data.results);
      if (res[1].status === 'fulfilled') setShows(res[1].value.data.results);
      if (res[2].status === 'fulfilled') setUpcoming(res[2].value.data.results.filter((r) => r.poster_path).slice(0, 14));
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load, lang]);

  const list = tab === 'movie' ? movies : shows;
  const tabBtn = (v, label) => (
    <button key={v} onClick={() => setTab(v)} className={`rounded-full px-4 py-1 text-sm font-semibold transition ${tab === v ? 'bg-fern text-cream dark:bg-gold dark:text-ink' : 'text-fern dark:text-sand'}`}>{label}</button>
  );

  return (
    <>
      <Hero posters={movies.filter((m) => m.poster_path)} />
      <Marquee items={[...movies, ...shows].slice(0, 14).map(getTitle)} label={t('home.trending_now')} />

      <div className="mx-auto max-w-7xl space-y-24 px-4 py-16">
        {error ? <ErrorState message={t(`errors.${error}`)} onRetry={load} /> : (
          <>
            <Reveal>
              <SectionTitle kicker={t('home.trending_now')} title={t('home.trending_title')}
                right={<div className="inline-flex rounded-full border border-fern/30 p-0.5 dark:border-sand/30">{tabBtn('movie', t('common.movies'))}{tabBtn('tv', t('common.tv_shows'))}</div>} />
              <Rail>
                {loading ? Array.from({ length: 7 }).map((_, i) => <div key={i} className="w-40 flex-none sm:w-44"><SkeletonCard /></div>)
                  : list.slice(0, 16).map((it, i) => <div key={it.id} className="w-40 flex-none snap-start sm:w-44"><MovieCard item={it} mediaType={tab} index={i} /></div>)}
              </Rail>
            </Reveal>

            {upcoming.length > 0 && (
              <Reveal>
                <SectionTitle kicker={t('upcoming.kicker')} title={t('upcoming.title')} />
                <Rail>{upcoming.map((it) => <UpcomingCard key={it.id} item={it} />)}</Rail>
              </Reveal>
            )}
          </>
        )}

        <Reveal>
          <SectionTitle kicker={t('home.browse_kicker')} title={t('home.browse_title')} />
          <CategoryBrowser />
        </Reveal>

        <Reveal><PickerGame /></Reveal>
        <RecentlyViewed />

        <Reveal>
          <div className="rounded-3xl bg-ink px-6 py-14 text-center text-cream dark:bg-forest">
            <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold md:text-5xl">{t('home.cta_title')}</h2>
            <p className="mx-auto mt-3 max-w-md text-sage">{t('home.cta_text')}</p>
            <Link to="/map" className="btn-primary mt-7 !bg-gold !text-ink hover:!bg-sand">{t('home.open_map')}</Link>
          </div>
        </Reveal>
      </div>
    </>
  );
}
