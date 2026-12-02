import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiHeart, FiMap, FiPlay, FiArrowLeft, FiExternalLink } from 'react-icons/fi';
import { getDetailsPage, getImageUrl } from '../../api/tmdb';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useWatchlist } from '../../context/WatchlistContext';
import { formatDate, getTitle, getItemDate } from '../../utils/helpers';
import RatingStars from '../ui/RatingStars';
import ErrorState from '../ui/ErrorState';
import Loader from '../ui/Loader';
import Reveal from '../ui/Reveal';
import Rail from '../home/Rail';
import CastCard from './CastCard';
import MovieCard from './MovieCard';
import Gallery from './Gallery';
import Audience from './Audience';
import TrailerModal from '../ui/TrailerModal';

// One page component for both /movie/:id and /tv/:id
export default function MediaDetails({ mediaType }) {
  const { id } = useParams();
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const [data, setData] = useState(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const { data: d } = await getDetailsPage(mediaType, id);
      setData(d);
    } catch (e) { setError(e.friendly === 'not_found' ? 'not_found' : 'network_error'); }
  }, [id, mediaType]);

  // also reloads when the language changes, so titles/overviews follow the UI language
  useEffect(() => { setData(null); load(); }, [load, lang]);

  useEffect(() => {
    if (!data || String(data.id) !== String(id)) return;

    try {
      const old = JSON.parse(
          localStorage.getItem('recentlyViewed') || '[]'
      );

      const item = {
        id: data.id,
        title: data.title,
        name: data.name,
        poster_path: data.poster_path,
        vote_average: data.vote_average,
        release_date: data.release_date,
        first_air_date: data.first_air_date,
        media_type: mediaType
      };

      const updated = [
        item,
        ...old.filter(m =>
            m.id !== item.id ||
            m.media_type !== item.media_type
        )
      ].slice(0, 10);

      localStorage.setItem(
          'recentlyViewed',
          JSON.stringify(updated)
      );
    } catch (error) {
      console.error(error);
    }
  }, [data, mediaType, id]);

  if (error) return <ErrorState message={t(`errors.${error}`)} onRetry={error === 'network_error' ? load : () => navigate('/')} />;
  if (!data) return <div className="flex min-h-[60vh] items-center justify-center"><Loader size={48} /></div>;

  const title = getTitle(data);
  const inList = isInWatchlist(mediaType, data.id);
  const backdrop = getImageUrl(data.backdrop_path, 'w1280');
  const poster = getImageUrl(data.poster_path, 'w500');
  const cast = (data.credits?.cast || []).slice(0, 18);
  const crew = data.credits?.crew || [];
  const keyPeople = [
    ...crew.filter((p) => p.job === 'Director').slice(0, 2).map((p) => ({ ...p, role: t('panel.director') })),
    ...(data.created_by || []).slice(0, 2).map((p) => ({ ...p, role: t('details.creator') })),
    ...crew.filter((p) => ['Screenplay', 'Writer'].includes(p.job)).slice(0, 2).map((p) => ({ ...p, role: t('details.writer') })),
  ].filter((p, i, a) => a.findIndex((x) => x.id === p.id && x.role === p.role) === i);
  const videos = data.videos?.results || [];
  const trailer = videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') || videos.find((v) => v.site === 'YouTube');
  const recs = (data.recommendations?.results || []).filter((r) => r.poster_path).slice(0, 14);
  const money = (n) => (n ? new Intl.NumberFormat(lang === 'ar' ? 'ar-SA' : 'en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n) : null);
  const langName = data.original_language ? new Intl.DisplayNames([lang], { type: 'language' }).of(data.original_language) : null;

  const toggleWatchlist = async () => {
    if (!user) { toast(t('explore.login_required'), { icon: '🔒' }); navigate(`/login?redirect=/${mediaType}/${id}`); return; }
    try {
      if (inList) { await removeFromWatchlist(mediaType, data.id); toast.success(t('watchlist.removed')); }
      else { await addToWatchlist(data, mediaType); toast.success(t('watchlist.added')); }
    } catch { toast.error(t('errors.network_error')); }
  };

  const facts = (mediaType === 'movie'
    ? [[t('details.release_date'), formatDate(getItemDate(data), lang)], [t('details.runtime'), data.runtime ? `${data.runtime} ${t('details.min')}` : null], [t('details.budget'), money(data.budget)], [t('details.revenue'), money(data.revenue)]]
    : [[t('details.first_air_date'), formatDate(getItemDate(data), lang)], [t('details.seasons'), data.number_of_seasons], [t('details.episodes'), data.number_of_episodes], [t('details.networks'), data.networks?.map((n) => n.name).join(', ')]]
  ).concat([[t('details.status'), data.status], [t('details.language'), langName]]).filter(([, v]) => v);

  return (
    <article>
      <div className="relative isolate bg-ink text-cream">
        {backdrop && <img src={backdrop} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-ink/30" />
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-12 pt-16 md:flex-row">
          <button onClick={() => navigate(-1)} className="absolute start-4 top-4 flex items-center gap-1 text-sm text-slate-300 hover:text-white"><FiArrowLeft className="rtl:rotate-180" /> {t('common.back')}</button>
          {poster && <motion.img initial={{ opacity: 0, y: 20, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: -1 }} src={poster} alt={title} className="mx-auto w-56 flex-none self-start rounded-xl border-2 border-cream/80 shadow-2xl md:mx-0 md:w-72" />}
          <div>
            <h1 className="font-display text-3xl font-bold md:text-5xl">{title}</h1>
            {data.tagline && <p className="mt-2 italic text-sand">{data.tagline}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sand"><RatingStars rating={data.vote_average} /><span className="text-sm text-slate-300">({t('details.votes', { n: (data.vote_count || 0).toLocaleString() })})</span></div>
            <div className="mt-3 flex flex-wrap gap-2">{data.genres?.map((g) => <span key={g.id} className="rounded-full bg-white/15 px-3 py-1 text-xs">{g.name}</span>)}</div>
            <p className="mt-5 max-w-2xl leading-relaxed text-slate-100">{data.overview || t('common.no_overview')}</p>
            <dl className="mt-5 grid max-w-2xl grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
              {facts.map(([k, v]) => <div key={k}><dt className="text-slate-400">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
            {keyPeople.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {keyPeople.map((p) => <Link key={`${p.id}-${p.role}`} to={`/person/${p.id}`} className="rounded-full border border-white/30 px-3 py-1 text-sm hover:bg-white/10"><span className="text-slate-400">{p.role}:</span> {p.name}</Link>)}
              </div>
            )}
            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={toggleWatchlist} className="btn-primary"><FiHeart className={inList ? 'fill-current' : ''} /> {inList ? t('explore.in_watchlist') : t('explore.add_to_watchlist')}</button>
              <Link to={`/map?focus=${mediaType}-${data.id}`} className="btn-ghost !border-white/40 !text-white hover:!bg-white/10"><FiMap className="rtl:-scale-x-100" /> {t('details.view_in_map')}</Link>
              {trailer && <button onClick={() => setShowTrailer(true)} className="btn-ghost !border-white/40 !text-white hover:!bg-white/10"><FiPlay /> {t('details.trailer')}</button>}
              {data.external_ids?.imdb_id && <a href={`https://www.imdb.com/title/${data.external_ids.imdb_id}`} target="_blank" rel="noreferrer" className="btn-ghost !border-white/40 !text-white hover:!bg-white/10"><FiExternalLink /> IMDb</a>}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-12">
        {cast.length > 0 && (
          <Reveal>
            <h2 className="mb-4 font-display text-3xl font-bold text-ink dark:text-cream">{t('details.cast')}</h2>
            <div className="no-scrollbar flex gap-5 overflow-x-auto pb-3">{cast.map((a) => <CastCard key={a.id} actor={a} />)}</div>
          </Reveal>
        )}
        <Reveal><Gallery videos={videos} backdrops={data.images?.backdrops || []} posters={data.images?.posters || []} /></Reveal>
        <Reveal><Audience score={data.vote_average} votes={data.vote_count} reviews={data.reviews?.results || []} type={mediaType} id={data.id} /></Reveal>
        {recs.length > 0 && (
          <Reveal>
            <h2 className="mb-4 font-display text-3xl font-bold text-ink dark:text-cream">{t('details.more_like')}</h2>
            <Rail>{recs.map((r, i) => <div key={r.id} className="w-40 flex-none snap-start sm:w-44"><MovieCard item={r} mediaType={mediaType} index={i} /></div>)}</Rail>
          </Reveal>
        )}
      </div>
      {showTrailer && trailer && <TrailerModal videoKey={trailer.key} onClose={() => setShowTrailer(false)} />}
    </article>
  );
}
