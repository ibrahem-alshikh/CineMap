import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiTrash2 } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import { getImageUrl } from '../../api/tmdb';
import { getTitle, getItemDate, getYear, formatRating } from '../../utils/helpers';

// A "printed photo": cream frame, rating stamp, small lift + tilt on hover.
export default function MovieCard({ item, mediaType, onRemove, index = 0 }) {
  const { t } = useTranslation();
  const type = mediaType || item.media_type || 'movie';
  const title = getTitle(item);
  const poster = getImageUrl(item.poster_path, 'w500');
  const tilt = index % 2 ? 1.2 : -1.2;

  return (
    <motion.div className="group relative" whileHover={{ y: -8, rotate: tilt }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
      <Link to={`/${type}/${item.id}`} className="block rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
        <div className="rounded-md border border-slate-300 bg-white p-1.5 pb-2 shadow-[3px_3px_0_0_rgba(22,26,36,.18)] transition group-hover:shadow-[6px_8px_0_0_rgba(22,26,36,.28)] dark:border-slate-600 dark:bg-forest dark:shadow-[3px_3px_0_0_rgba(0,0,0,.35)]">
          <div className="relative aspect-[2/3] overflow-hidden rounded-[3px] bg-slate-200 dark:bg-slate-700">
            {poster ? <img src={poster} alt={title} loading="lazy" className="h-full w-full object-cover" />
              : <div className="flex h-full items-center justify-center p-3 text-center text-sm text-slate-500">{title}</div>}
            <span className="absolute end-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-dashed border-gold bg-ink/85 text-xs font-bold text-sand">
              {formatRating(item.vote_average)}
            </span>
          </div>
          <h3 className="mt-2 line-clamp-1 px-0.5 font-display text-[15px] font-semibold text-ink dark:text-cream">{title}</h3>
          <p className="px-0.5 text-xs text-slate-500 dark:text-slate-400">{getYear(getItemDate(item))}</p>
        </div>
      </Link>
      {onRemove && (
        <button onClick={() => onRemove(item)} aria-label={t('common.remove')}
          className="absolute start-3 top-3 rounded-full bg-ink/80 p-2 text-cream opacity-100 transition hover:bg-clay md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100">
          <FiTrash2 size={14} />
        </button>
      )}
    </motion.div>
  );
}
