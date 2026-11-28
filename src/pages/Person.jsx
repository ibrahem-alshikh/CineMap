import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { FiMap, FiArrowLeft, FiExternalLink } from 'react-icons/fi';
import { getPersonFull, getPerson, getImageUrl } from '../api/tmdb';
import { getAwards } from '../api/wikidata';
import { useLanguage } from '../context/LanguageContext';
import { formatDate } from '../utils/helpers';
import MovieCard from '../components/movie/MovieCard';
import Rail from '../components/home/Rail';
import Awards from '../components/person/Awards';
import Loader from '../components/ui/Loader';
import ErrorState from '../components/ui/ErrorState';
import Reveal from '../components/ui/Reveal';
import SectionTitle from '../components/ui/SectionTitle';

const TALK = [10767, 10763, 10764];
const WRITER_JOBS = ['Writer', 'Screenplay', 'Story', 'Creator'];
const dedupe = (list) => { const s = new Set(); return list.filter((e) => { const k = `${e.media_type}-${e.id}`; return s.has(k) ? false : s.add(k); }); };
const clean = (e) => e.poster_path && (e.media_type === 'movie' || e.media_type === 'tv') && !(e.genre_ids || []).some((g) => TALK.includes(g)) && !/self|himself|herself|archive/i.test(e.character || '');
const dateOf = (e) => e.release_date || e.first_air_date || '';

export default function Person() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [bio, setBio] = useState('');
  const [awards, setAwards] = useState(null);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState(null);
  const [kind, setKind] = useState('all');
  const [sort, setSort] = useState('popular');
  const [bioOpen, setBioOpen] = useState(false);

  useEffect(() => {
    let off = false;
    setData(null); setAwards(null); setError(null); setBioOpen(false);
    (async () => {
      try {
        const { data: d } = await getPersonFull(id);
        if (off) return;
        setData(d);
        setBio(d.biography || '');
        if (!d.biography && lang !== 'en') {          // many profiles have no Arabic biography: fall back to English
          getPerson(id, 'en-US').then((r) => { if (!off) setBio(r.data.biography || ''); }).catch(() => {});
        }
        const qid = d.external_ids?.wikidata_id;
        if (qid) getAwards(qid, lang).then((a) => { if (!off) setAwards(a); }).catch(() => {});
      } catch (e) { if (!off) setError(e.friendly === 'not_found' ? 'not_found' : 'network_error'); }
    })();
    return () => { off = true; };
  }, [id, lang, tick]);

  const groups = useMemo(() => {
    if (!data) return {};
    const cc = data.combined_credits || { cast: [], crew: [] };
    const g = {
      Acting: dedupe(cc.cast.filter(clean)),
      Directing: dedupe(cc.crew.filter((e) => e.job === 'Director' && clean(e))),
      Writing: dedupe(cc.crew.filter((e) => WRITER_JOBS.includes(e.job) && clean(e))),
    };
    return Object.fromEntries(Object.entries(g).filter(([, v]) => v.length));
  }, [data]);

  const tabs = Object.keys(groups);
  const activeTab = tab && groups[tab] ? tab : (groups[data?.known_for_department] ? data.known_for_department : tabs[0]);
  const base = groups[activeTab] || [];

  const stats = useMemo(() => {
    const all = dedupe(Object.values(groups).flat());
    const rated = all.filter((e) => (e.vote_count || 0) >= 100);
    const years = all.map((e) => Number(dateOf(e).slice(0, 4))).filter(Boolean);
    const gc = {};
    all.forEach((e) => (e.genre_ids || []).forEach((g) => { gc[g] = (gc[g] || 0) + 1; }));
    const top = Object.entries(gc).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const max = top[0]?.[1] || 1;
    return {
      total: all.length, movies: all.filter((e) => e.media_type === 'movie').length, tv: all.filter((e) => e.media_type === 'tv').length,
      avg: rated.length ? rated.reduce((s, e) => s + e.vote_average, 0) / rated.length : null,
      from: years.length ? Math.min(...years) : null, to: years.length ? Math.max(...years) : null,
      genres: top.map(([g, c]) => ({ g, c, pct: Math.round((c / max) * 100) })),
    };
  }, [groups]);

  const knownFor = useMemo(() => [...base].sort((a, b) => (b.vote_count || 0) * (b.vote_average || 0) - (a.vote_count || 0) * (a.vote_average || 0)).slice(0, 12), [base]);
  const bestRated = useMemo(() => base.filter((e) => (e.vote_count || 0) >= 300).sort((a, b) => b.vote_average - a.vote_average).slice(0, 12), [base]);
  const filmography = useMemo(() => {
    let l = kind === 'all' ? base : base.filter((e) => e.media_type === kind);
    if (sort === 'newest') l = [...l].sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
    else if (sort === 'rating') l = [...l].filter((e) => (e.vote_count || 0) >= 50).sort((a, b) => b.vote_average - a.vote_average);
    else l = [...l].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    return l;
  }, [base, kind, sort]);
  const [limit, setLimit] = useState(24);
  useEffect(() => setLimit(24), [kind, sort, activeTab, id]);

  if (error) return <ErrorState message={t(`errors.${error}`)} onRetry={error === 'network_error' ? () => setTick((n) => n + 1) : () => navigate('/')} />;
  if (!data) return <div className="flex min-h-[60vh] items-center justify-center"><Loader size={48} /></div>;

  const photo = getImageUrl(data.profile_path, 'w500');
  const age = data.birthday ? Math.floor(((data.deathday ? new Date(data.deathday) : new Date()) - new Date(data.birthday)) / 31557600000) : null;
  const seg = (value, set, opts) => (
    <div className="inline-flex rounded-full border border-fern/30 p-0.5 dark:border-sand/30">
      {opts.map(([v, l]) => <button key={v} onClick={() => set(v)} className={`rounded-full px-3.5 py-1 text-sm font-semibold transition ${value === v ? 'bg-fern text-cream dark:bg-gold dark:text-ink' : 'text-fern dark:text-sand'}`}>{l}</button>)}
    </div>
  );

  return (
    <article className="mx-auto max-w-7xl space-y-16 px-4 py-10">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-ink dark:hover:text-cream"><FiArrowLeft className="rtl:rotate-180" /> {t('common.back')}</button>

      <header className="grid gap-8 md:grid-cols-[260px_1fr]">
        <motion.div initial={{ opacity: 0, rotate: -3, y: 20 }} animate={{ opacity: 1, rotate: -1.5, y: 0 }} className="mx-auto w-56 md:w-full">
          {photo ? <img src={photo} alt={data.name} className="w-full rounded-2xl border-2 border-ink object-cover hard-shadow dark:border-gold" />
            : <div className="flex aspect-[2/3] items-center justify-center rounded-2xl bg-slate-200 text-6xl dark:bg-slate-700">👤</div>}
        </motion.div>
        <div>
          <span className="chip chip-active">{t(`person.dept.${data.known_for_department}`, { defaultValue: data.known_for_department || '' })}</span>
          <h1 className="mt-3 font-display text-4xl font-bold text-ink dark:text-cream md:text-6xl">{data.name}</h1>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
            {data.birthday && <span><b>{t('person.born')}:</b> {formatDate(data.birthday, lang)}{age != null && !data.deathday && ` · ${t('person.age', { n: age })}`}</span>}
            {data.deathday && <span><b>{t('person.died')}:</b> {formatDate(data.deathday, lang)}{age != null && ` (${age})`}</span>}
            {data.place_of_birth && <span>{data.place_of_birth}</span>}
          </p>
          <div className="mt-5 max-w-3xl">
            <h2 className="mb-1 text-xs font-bold uppercase tracking-widest text-gold">{t('person.biography')}</h2>
            <p className={`whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-200 ${bioOpen ? '' : 'line-clamp-6'}`}>{bio || t('person.no_bio')}</p>
            {bio.length > 420 && <button onClick={() => setBioOpen((v) => !v)} className="mt-1 text-sm font-semibold text-fern hover:underline dark:text-sand">{bioOpen ? t('common.less') : t('common.read_more')}</button>}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={`/map?person=${data.id}`} className="btn-primary"><FiMap className="rtl:-scale-x-100" /> {t('person.map_btn')}</Link>
            {data.external_ids?.imdb_id && <a href={`https://www.imdb.com/name/${data.external_ids.imdb_id}`} target="_blank" rel="noreferrer" className="btn-ghost"><FiExternalLink /> IMDb</a>}
            <a href={`https://www.themoviedb.org/person/${data.id}`} target="_blank" rel="noreferrer" className="btn-ghost"><FiExternalLink /> TMDB</a>
          </div>
          <dl className="mt-7 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[[t('person.works', { n: stats.total }), null], [t('common.movies'), stats.movies], [t('common.tv_shows'), stats.tv], [t('person.avg_rating'), stats.avg ? stats.avg.toFixed(1) : '—']].map(([label, val], i) => (
              <div key={i} className="rounded-xl bg-slate-100 p-3 text-center dark:bg-slate-800">
                <dd className="text-2xl font-bold text-gold">{val ?? stats.total}</dd><dt className="text-xs text-slate-600 dark:text-slate-300">{i === 0 ? t('person.works_label') : label}</dt>
              </div>
            ))}
          </dl>
          {stats.from && <p className="mt-3 text-sm text-slate-500">{t('person.years_active')}: {stats.from} – {stats.to}</p>}
        </div>
      </header>

      {awards && <Reveal><Awards data={awards} /></Reveal>}

      {knownFor.length > 0 && (
        <Reveal>
          <SectionTitle kicker={t('person.known_for')} title={t('person.known_for')} />
          <Rail>{knownFor.map((e, i) => <div key={`${e.media_type}-${e.id}`} className="w-40 flex-none snap-start sm:w-44"><MovieCard item={e} mediaType={e.media_type} index={i} /></div>)}</Rail>
        </Reveal>
      )}

      {stats.genres.length > 0 && (
        <Reveal>
          <SectionTitle kicker={t('person.fingerprint')} title={t('person.fingerprint')} />
          <div className="paper max-w-xl space-y-3 p-5">
            {stats.genres.map(({ g, pct }) => (
              <div key={g}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-semibold text-ink dark:text-cream">{t(`genre.${g}`, { defaultValue: g })}</span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <motion.div initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 0.9 }} className="h-full rounded-full bg-gold" />
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {bestRated.length > 0 && (
        <Reveal>
          <SectionTitle kicker={t('person.best_rated')} title={t('person.best_rated')} />
          <Rail>{bestRated.map((e, i) => <div key={`${e.media_type}-${e.id}`} className="w-40 flex-none snap-start sm:w-44"><MovieCard item={e} mediaType={e.media_type} index={i} /></div>)}</Rail>
        </Reveal>
      )}

      <section>
        <SectionTitle kicker={t('person.filmography')} title={t('person.filmography')}
          right={<div className="flex flex-wrap gap-2">
            {tabs.length > 1 && seg(activeTab, setTab, tabs.map((k) => [k, t(`person.dept.${k}`)]))}
            {seg(kind, setKind, [['all', t('common.all')], ['movie', t('common.movies')], ['tv', t('common.tv_shows')]])}
            {seg(sort, setSort, [['popular', t('person.sort_popular')], ['newest', t('person.sort_newest')], ['rating', t('person.sort_rating')]])}
          </div>} />
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filmography.slice(0, limit).map((e, i) => <MovieCard key={`${e.media_type}-${e.id}`} item={e} mediaType={e.media_type} index={i} />)}
        </div>
        {filmography.length > limit && <div className="mt-8 text-center"><button onClick={() => setLimit((n) => n + 24)} className="btn-ghost">{t('common.more', { n: filmography.length - limit })}</button></div>}
      </section>
    </article>
  );
}
