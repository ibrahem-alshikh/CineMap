import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiShuffle, FiHeart, FiMap, FiStar, FiSliders } from 'react-icons/fi';
import { discover, getImageUrl } from '../../api/tmdb';
import { discoverParams, ERAS } from '../../utils/discoverParams';
import GenrePicker from '../ui/GenrePicker';
import { useAuth } from '../../context/AuthContext';
import { useWatchlist } from '../../context/WatchlistContext';
import { useLanguage } from '../../context/LanguageContext';
import { getTitle, getItemDate, getYear } from '../../utils/helpers';

const MOODS = [
  { id: 'cozy', emoji: '🛋️', genres: [35, 10749, 10751], mode: 'any', rating: 6.5 },
  { id: 'adrenaline', emoji: '💥', genres: [28, 12], mode: 'any', rating: 6.5 },
  { id: 'thrill', emoji: '😰', genres: [53, 80, 9648], mode: 'any', rating: 7 },
  { id: 'mind', emoji: '🌀', genres: [878, 9648], mode: 'any', rating: 7.2 },
  { id: 'cry', emoji: '😢', genres: [18, 10749], mode: 'all', rating: 7 },
  { id: 'scare', emoji: '👻', genres: [27], mode: 'any', rating: 6 },
  { id: 'family', emoji: '🍿', genres: [10751, 16], mode: 'any', rating: 6.5 },
];
const RATINGS = [0, 5, 6, 6.5, 7, 7.5, 8, 8.5];
const LANGS = ['', 'en', 'ar', 'ko', 'ja', 'hi', 'tr', 'fr', 'es'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// better-rated titles are more likely, but anything in the pool can win
const weighted = (items) => {
  const w = items.map((i) => Math.pow(Math.max(1, i.vote_average || 1), 2.5));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  return items.find((_, i) => (r -= w[i]) <= 0) || items[0];
};

export default function PickerGame() {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isInWatchlist, addToWatchlist } = useWatchlist();
  const [f, setF] = useState({ type: 'all', genres: [], genreMode: 'any', minRating: 0, era: 'any', runtime: '', lang: '', pool: 'popular', skipList: true });
  const [mood, setMood] = useState(null);
  const [more, setMore] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | spinning | done | empty
  const [frame, setFrame] = useState(null);
  const [result, setResult] = useState(null);
  const busy = useRef(false);
  const seen = useRef(new Set());
  const set = (patch) => { setF((s) => ({ ...s, ...patch })); setMood(null); };

  const applyMood = (m) => { setMood(m.id); setF((s) => ({ ...s, genres: m.genres, genreMode: m.mode, minRating: m.rating })); };

  const spin = async () => {
    if (busy.current) return;
    busy.current = true;
    setPhase('spinning');
    setResult(null);
    try {
      const types = f.type === 'all' ? ['movie', 'tv'] : [f.type];
      const queries = types.map((tp) => ({ tp, params: discoverParams(tp, f) })).filter((q) => q.params);
      if (!queries.length) { setPhase('empty'); return; }
      const maxPages = f.pool === 'popular' ? 8 : 4;
      let items = [];
      await Promise.all(queries.map(async ({ tp, params }) => {
        const first = (await discover(tp, { ...params, page: 1 })).data;
        let res = first.results;
        const page = 1 + Math.floor(Math.random() * Math.min(first.total_pages || 1, maxPages));
        if (page > 1) res = [...res, ...(await discover(tp, { ...params, page })).data.results];
        res.forEach((r) => items.push({ ...r, media_type: tp }));
      }));
      const keys = new Set();
      items = items.filter((i) => {
        const k = `${i.media_type}-${i.id}`;
        if (!i.poster_path || keys.has(k) || seen.current.has(k) || (f.skipList && isInWatchlist(i.media_type, i.id))) return false;
        keys.add(k);
        return true;
      });
      if (!items.length) { setPhase('empty'); return; }
      const final = weighted(items);
      seen.current.add(`${final.media_type}-${final.id}`);
      // slot-machine reel: flips fast, slows down, lands on the winner
      for (let i = 0; i < 16; i++) { setFrame(pick(items)); await sleep(55 + i * i * 2.2); }
      setResult(final);
      setPhase('done');
    } catch { toast.error(t('errors.network_error')); setPhase('idle'); }
    finally { busy.current = false; }
  };

  const save = async () => {
    if (!user) { toast(t('explore.login_required'), { icon: '🔒' }); navigate('/login'); return; }
    try { await addToWatchlist(result, result.media_type); toast.success(t('watchlist.added')); } catch { toast.error(t('errors.network_error')); }
  };

  const pill = (on) => `chip ${on ? 'chip-active' : 'hover:bg-fern/10 dark:hover:bg-sand/10'}`;
  const label = 'mb-1.5 block text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400';
  const shown = phase === 'done' ? result : frame;
  const poster = shown && getImageUrl(shown.poster_path, 'w500');
  const langName = (c) => (c ? new Intl.DisplayNames([lang], { type: 'language' }).of(c) : t('picker.any'));

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-ink bg-surface p-6 hard-shadow dark:border-gold dark:bg-surface-dark md:p-10">
      <div className="grid gap-8 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">🎲 {t('picker.kicker')}</p>
          <h2 className="mt-1 font-display text-3xl font-bold text-ink dark:text-cream md:text-4xl">{t('picker.title')}</h2>
          <p className="mt-2 max-w-xl text-slate-600 dark:text-slate-300">{t('picker.subtitle')}</p>

          <div className="mt-6 space-y-5">
            <div>
              <span className={label}>{t('picker.moods')}</span>
              <div className="flex flex-wrap gap-2">{MOODS.map((m) => <button key={m.id} onClick={() => applyMood(m)} className={pill(mood === m.id)}>{m.emoji} {t(`picker.mood_${m.id}`)}</button>)}</div>
            </div>
            <div>
              <span className={label}>{t('explore.type')}</span>
              <div className="flex gap-2">{[['all', t('common.all')], ['movie', t('common.movies')], ['tv', t('common.tv_shows')]].map(([v, l]) => <button key={v} onClick={() => set({ type: v })} className={pill(f.type === v)}>{l}</button>)}</div>
            </div>
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{t('picker.genre')} <span className="font-medium normal-case tracking-normal">· {t('picker.genre_hint')}</span></span>
                <div className="flex items-center gap-2">
                  {f.genres.length > 1 && (
                    <div className="inline-flex rounded-full border border-fern/30 p-0.5 text-xs dark:border-sand/30">
                      {[['any', t('picker.any_of')], ['all', t('picker.all_of')]].map(([v, l]) => (
                        <button key={v} onClick={() => set({ genreMode: v, genres: f.genres })} className={`rounded-full px-2.5 py-0.5 font-semibold ${f.genreMode === v ? 'bg-fern text-cream dark:bg-gold dark:text-ink' : 'text-fern dark:text-sand'}`}>{l}</button>
                      ))}
                    </div>
                  )}
                  {f.genres.length > 0 && <button onClick={() => set({ genres: [] })} className="text-xs font-semibold text-clay hover:underline">{t('picker.clear')}</button>}
                </div>
              </div>
              <GenrePicker value={f.genres} onChange={(genres) => set({ genres })} />
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <div>
                <span className={label}>{t('picker.min_rating')}</span>
                <div className="flex flex-wrap gap-2">{RATINGS.map((r) => <button key={r} onClick={() => set({ minRating: r })} className={pill(f.minRating === r)}>{r ? `★ ${r}+` : t('picker.any')}</button>)}</div>
              </div>
              <div>
                <span className={label}>{t('picker.era')}</span>
                <div className="flex flex-wrap gap-2">{Object.keys(ERAS).map((e) => <button key={e} onClick={() => set({ era: e })} className={pill(f.era === e)}>{t(`picker.era_${e}`)}</button>)}</div>
              </div>
            </div>

            <button onClick={() => setMore((v) => !v)} className="flex items-center gap-2 text-sm font-semibold text-fern hover:underline dark:text-sand"><FiSliders /> {more ? t('picker.fewer') : t('picker.more_filters')}</button>
            <AnimatePresence initial={false}>
              {more && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-5 overflow-hidden">
                  <div>
                    <span className={label}>{t('picker.pool')}</span>
                    <div className="flex flex-wrap gap-2">{['popular', 'top', 'gems', 'new'].map((p) => <button key={p} onClick={() => set({ pool: p })} className={pill(f.pool === p)}>{t(`picker.pool_${p}`)}</button>)}</div>
                  </div>
                  <div className="flex flex-wrap gap-x-8 gap-y-4">
                    <div>
                      <span className={label}>{t('picker.runtime')}</span>
                      <div className="flex flex-wrap gap-2">{['', 'short', 'medium', 'long'].map((r) => <button key={r} onClick={() => set({ runtime: r })} className={pill(f.runtime === r)}>{r ? t(`picker.runtime_${r}`) : t('picker.any')}</button>)}</div>
                    </div>
                    <div>
                      <span className={label}>{t('picker.language')}</span>
                      <div className="flex flex-wrap gap-2">{LANGS.map((l) => <button key={l} onClick={() => set({ lang: l })} className={pill(f.lang === l)}>{langName(l)}</button>)}</div>
                    </div>
                  </div>
                  {user && <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={f.skipList} onChange={(e) => set({ skipList: e.target.checked })} className="h-4 w-4 accent-gold" /> {t('picker.skip_watchlist')}</label>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button onClick={spin} disabled={phase === 'spinning'} className="btn-primary mt-7 text-lg">
            <FiShuffle className={phase === 'spinning' ? 'animate-spin' : ''} /> {phase === 'done' ? t('picker.again') : t('picker.spin')}
          </button>
        </div>

        <div className="mx-auto w-56 lg:w-64">
          <div className="sticky top-24 rounded-2xl border-2 border-ink bg-ink p-2 dark:border-gold">
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-forest">
              <AnimatePresence mode="popLayout">
                {poster ? (
                  <motion.img key={shown.id + phase} src={poster} alt="" initial={phase === 'done' ? { scale: 1.25, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 160, damping: 14 }} className={`absolute inset-0 h-full w-full object-cover ${phase === 'spinning' ? 'blur-[1.5px]' : ''}`} />
                ) : <div className="absolute inset-0 flex items-center justify-center text-6xl opacity-60">🎬</div>}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {phase === 'empty' && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 text-center text-slate-600 dark:text-slate-300">{t('picker.empty')}</motion.p>}
        {phase === 'done' && result && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 rounded-2xl border border-gold/50 bg-gold/10 p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-gold">{t('picker.tonight')}</p>
            <h3 className="mt-1 font-display text-2xl font-bold text-ink dark:text-cream">{getTitle(result)}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <span className="chip">{result.media_type === 'movie' ? t('common.movie') : t('common.tv_show')}</span>
              <span>{getYear(getItemDate(result))}</span>
              <span className="flex items-center gap-1 font-semibold text-gold"><FiStar className="fill-current" />{result.vote_average?.toFixed(1)}</span>
            </p>
            <p className="mt-2 line-clamp-3 max-w-2xl text-sm text-slate-700 dark:text-slate-200">{result.overview || t('common.no_overview')}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/${result.media_type}/${result.id}`} className="btn-primary !py-2 text-sm">{t('panel.details')}</Link>
              <Link to={`/map?focus=${result.media_type}-${result.id}`} className="btn-ghost !py-2 text-sm"><FiMap /> {t('details.view_in_map')}</Link>
              <button onClick={save} className="btn-ghost !py-2 text-sm"><FiHeart className={isInWatchlist(result.media_type, result.id) ? 'fill-clay text-clay' : ''} /> {t('panel.save')}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
