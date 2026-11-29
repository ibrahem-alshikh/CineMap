import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { getImageUrl } from '../../api/tmdb';
import { getTitle } from '../../utils/helpers';

// Cinema-ticket card: poster on top, torn stub with the date underneath
export default function UpcomingCard({ item }) {
  const { t, i18n } = useTranslation();
  const d = item.release_date ? new Date(item.release_date) : null;
  const days = d ? Math.ceil((d - new Date()) / 86400000) : null;
  const status = days == null ? '' : days <= 0 ? t('upcoming.out_now') : days === 1 ? t('upcoming.tomorrow') : t('upcoming.in_days', { n: days });
  const loc = i18n.language === 'ar' ? 'ar-SA' : 'en-US';
  const poster = getImageUrl(item.poster_path, 'w500');
  return (
    <motion.div whileHover={{ y: -8, rotate: -1 }} className="w-44 flex-none snap-start sm:w-48">
      <Link to={`/movie/${item.id}`} className="relative block overflow-hidden rounded-xl border-2 border-ink bg-white hard-shadow dark:border-gold dark:bg-forest">
        <div className="aspect-[2/3] bg-slate-200 dark:bg-slate-700">
          {poster && <img src={poster} alt={getTitle(item)} loading="lazy" className="h-full w-full object-cover" />}
        </div>
        <div className="relative border-t-2 border-dashed border-ink/50 px-3 pb-3 pt-4 dark:border-gold/60">
          <span className="absolute -start-2.5 -top-2.5 h-5 w-5 rounded-full border-2 border-ink bg-bg dark:border-gold dark:bg-bg-dark" />
          <span className="absolute -end-2.5 -top-2.5 h-5 w-5 rounded-full border-2 border-ink bg-bg dark:border-gold dark:bg-bg-dark" />
          <p className="line-clamp-1 font-display text-sm font-bold text-ink dark:text-cream">{getTitle(item)}</p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              {d ? d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
            </span>
          </div>
          <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${days != null && days <= 0 ? 'bg-moss text-cream' : 'bg-gold text-ink'}`}>{status}</span>
        </div>
      </Link>
    </motion.div>
  );
}
