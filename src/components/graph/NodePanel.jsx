import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiX, FiSearch, FiHeart, FiArrowUpRight, FiStar } from 'react-icons/fi';
import { getImageUrl, getDetailsFull, getPerson } from '../../api/tmdb';
import { useAuth } from '../../context/AuthContext';
import { useWatchlist } from '../../context/WatchlistContext';
import { reasonLines } from '../../utils/reasons';
import { KIND_COLORS, KIND_ICONS, NODE_COLORS } from '../../utils/lenses';

const infoCache = new Map();
function useNodeInfo(node) {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    let off = false;
    const key = `${node.id}:${localStorage.getItem('lang') || 'en'}`;
    if (infoCache.has(key)) { setInfo(infoCache.get(key)); return undefined; }
    setInfo(null);
    getDetailsFull(node.type, node.tmdbId)
      .then(({ data }) => { infoCache.set(key, data); if (!off) setInfo(data); })
      .catch(() => {});
    return () => { off = true; };
  }, [node.id, node.type, node.tmdbId]);
  return info;
}

const personCache = new Map();
function PersonPanel({ node, onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [info, setInfo] = useState(personCache.get(node.tmdbId) || null);
  useEffect(() => {
    if (personCache.has(node.tmdbId)) return;
    getPerson(node.tmdbId).then(({ data }) => { personCache.set(node.tmdbId, data); setInfo(data); }).catch(() => {});
  }, [node.tmdbId]);
  const photo = getImageUrl(node.poster, 'w342');
  return (
    <motion.aside key={node.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="flex h-full flex-col overflow-y-auto bg-surface p-4 dark:bg-surface-dark">
      <button onClick={onClose} aria-label={t('common.close')} className="mb-2 self-end rounded-full bg-ink/70 p-1.5 text-cream hover:bg-ink"><FiX size={16} /></button>
      <div className="flex items-center gap-4">
        {photo && <img src={photo} alt={node.label} className="h-28 w-20 flex-none rounded-lg object-cover shadow-lg" />}
        <div>
          <span className="inline-block rounded-full bg-[#C792EA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">{t(`person.dept.${node.dept}`, { defaultValue: node.dept || t('common.person') })}</span>
          <h2 className="mt-1 font-display text-xl font-bold text-ink dark:text-cream">{node.label}</h2>
        </div>
      </div>
      <p className="mt-4 line-clamp-[10] text-sm leading-relaxed text-slate-600 dark:text-slate-300">{info?.biography || t('person.no_bio')}</p>
      <button onClick={() => navigate(`/person/${node.tmdbId}`)} className="btn-primary mt-5 w-full"><FiArrowUpRight className="rtl:-scale-x-100" /> {t('person.open_profile')}</button>
      <p className="mt-4 text-xs text-slate-400">{t('person.map_hint')}</p>
    </motion.aside>
  );
}

export default function NodePanel(props) {
  return props.node.type === 'person' ? <PersonPanel node={props.node} onClose={props.onClose} /> : <MediaPanel {...props} />;
}

function MediaPanel({ node, onClose, onExpand, expanding, reasons }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const info = useNodeInfo(node);
  const inList = isInWatchlist(node.type, node.tmdbId);
  const poster = getImageUrl(node.poster, 'w342');
  const backdrop = getImageUrl(info?.backdrop_path, 'w780');
  const lines = reasonLines(reasons, t);
  const director = info?.credits?.crew?.find((p) => p.job === 'Director')?.name || info?.created_by?.[0]?.name;
  const cast = info?.credits?.cast?.slice(0, 4) || [];
  const meta = [node.year, info?.runtime ? `${info.runtime} ${t('details.min')}` : info?.number_of_seasons ? `${info.number_of_seasons} ${t('details.seasons')}` : null].filter(Boolean).join(' · ');

  const handleWatchlist = async () => {
    if (!user) { toast(t('explore.login_required'), { icon: '🔒' }); navigate('/login?redirect=/map'); return; }
    try {
      if (inList) { await removeFromWatchlist(node.type, node.tmdbId); toast.success(t('watchlist.removed')); }
      else { await addToWatchlist(node, node.type); toast.success(t('watchlist.added')); }
    } catch { toast.error(t('errors.network_error')); }
  };

  return (
    <motion.aside key={node.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
      className="flex h-full flex-col overflow-y-auto bg-surface dark:bg-surface-dark" aria-label={node.label}>
      {/* header: backdrop + overlapping poster */}
      <div className="relative h-36 flex-none overflow-hidden bg-fern/30">
        {backdrop && <img src={backdrop} alt="" className="h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent dark:from-surface-dark dark:via-surface-dark/20" />
        <button onClick={onClose} aria-label={t('common.close')}
          className="absolute end-3 top-3 rounded-full bg-ink/70 p-1.5 text-cream backdrop-blur transition hover:bg-ink"><FiX size={16} /></button>
      </div>
      <div className="-mt-14 flex items-end gap-3 px-4">
        {poster ? <img src={poster} alt={node.label} className="relative h-32 w-[86px] flex-none rounded-lg border-4 border-surface object-cover shadow-lg dark:border-surface-dark" />
          : <div className="h-32 w-[86px] flex-none rounded-lg bg-slate-300 dark:bg-slate-700" />}
        <div className="min-w-0 pb-1">
          <span className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink" style={{ background: NODE_COLORS[node.type] }}>
            {node.type === 'movie' ? t('common.movie') : t('common.tv_show')}
          </span>
          <h2 className="mt-1 font-display text-xl font-bold leading-tight text-ink dark:text-cream">{node.label}</h2>
        </div>
      </div>

      <div className="space-y-4 px-4 pb-5 pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
          {meta && <span>{meta}</span>}
          <span className="flex items-center gap-1 font-semibold text-gold"><FiStar className="fill-current" /> {node.rating ? node.rating.toFixed(1) : '—'}</span>
        </div>

        {info?.genres?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">{info.genres.map((g) => <span key={g.id} className="chip">{g.name}</span>)}</div>
        )}

        {/* why it is here */}
        {lines.length > 0 && (
          <section className="rounded-xl border border-gold/40 bg-gold/10 p-3">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gold">
              <span>{t('reason.why')}</span>{node.match && <span>{t('reason.match', { n: node.match })}</span>}
            </div>
            {node.match && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <motion.div initial={{ width: 0 }} animate={{ width: `${node.match}%` }} transition={{ duration: 0.7, ease: 'easeOut' }} className="h-full rounded-full bg-gold" />
            </div>}
            <ul className="mt-3 space-y-1.5">
              {lines.map((l, i) => {
                const Icon = KIND_ICONS[l.kind];
                return (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <Icon className="mt-0.5 flex-none" style={{ color: KIND_COLORS[l.kind] || '#C0A04C' }} /> <span>{l.text}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{node.overview || t('common.no_overview')}</p>

        {(director || cast.length > 0) && (
          <div className="space-y-2 text-sm">
            {director && <p className="text-slate-600 dark:text-slate-300"><span className="font-semibold text-ink dark:text-cream">{t('panel.director')}:</span> {director}</p>}
            {cast.length > 0 && (
              <div className="flex gap-3">
                {cast.map((a) => (
                  <button key={a.id} onClick={() => navigate(`/person/${a.id}`)} className="w-14 text-center">
                    {a.profile_path ? <img src={getImageUrl(a.profile_path, 'w185')} alt={a.name} className="mx-auto h-12 w-12 rounded-full object-cover" /> : <div className="mx-auto h-12 w-12 rounded-full bg-slate-300 dark:bg-slate-700" />}
                    <p className="mt-1 line-clamp-2 text-[10px] leading-tight text-slate-500 dark:text-slate-400">{a.name}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button onClick={() => onExpand(node)} disabled={expanding} className="btn-primary w-full">
            <FiSearch /> {expanding ? t('common.loading') : t('explore.expand')}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={handleWatchlist} className="btn-ghost !px-3 text-sm">
              <FiHeart className={inList ? 'fill-clay text-clay' : ''} /> {inList ? t('explore.in_watchlist') : t('panel.save')}
            </button>
            <button onClick={() => navigate(`/${node.type}/${node.tmdbId}`)} className="btn-ghost !px-3 text-sm">
              <FiArrowUpRight className="rtl:-scale-x-100" /> {t('panel.details')}
            </button>
          </div>
        </div>
        <p className="text-xs text-slate-400">{t('explore.hint')}</p>
      </div>
    </motion.aside>
  );
}
