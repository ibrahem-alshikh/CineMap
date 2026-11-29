import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { FiStar } from 'react-icons/fi';
import { getImageUrl } from '../../api/tmdb';
import { getTitle, getItemDate, getYear } from '../../utils/helpers';
import { NODE_COLORS } from '../../utils/lenses';

const card = 'paper group flex gap-4 p-3 transition hover:-translate-y-1 hover:border-gold hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold';

export default function ResultCard({ item, index = 0 }) {
  const { t } = useTranslation();
  const type = item.media_type;
  const delay = Math.min(index, 8) * 0.04;

  if (type === 'person') {
    const known = (item.known_for || []).map(getTitle).filter(Boolean).slice(0, 3).join(' · ');
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
        <Link to={`/person/${item.id}`} className={card}>
          {item.profile_path ? <img src={getImageUrl(item.profile_path, 'w185')} alt="" loading="lazy" className="h-24 w-24 flex-none rounded-full object-cover" />
            : <div className="flex h-24 w-24 flex-none items-center justify-center rounded-full bg-slate-200 text-3xl dark:bg-slate-700">👤</div>}
          <div className="min-w-0 self-center">
            <span className="chip" style={{ borderColor: NODE_COLORS.person, color: NODE_COLORS.person }}>{t(`person.dept.${item.known_for_department}`, { defaultValue: t('common.person') })}</span>
            <h3 className="mt-1.5 truncate font-display text-lg font-bold text-ink group-hover:text-gold dark:text-cream">{item.name}</h3>
            {known && <p className="line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{known}</p>}
          </div>
        </Link>
      </motion.div>
    );
  }

  const genres = (item.genre_ids || []).slice(0, 3).map((g) => t(`genre.${g}`, { defaultValue: '' })).filter(Boolean);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Link to={`/${type}/${item.id}`} className={card}>
        {item.poster_path ? <img src={getImageUrl(item.poster_path, 'w185')} alt="" loading="lazy" className="h-36 w-24 flex-none rounded-lg object-cover shadow" />
          : <div className="h-36 w-24 flex-none rounded-lg bg-slate-200 dark:bg-slate-700" />}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full px-2 py-0.5 font-bold uppercase tracking-wide text-ink" style={{ background: NODE_COLORS[type] }}>{type === 'movie' ? t('common.movie') : t('common.tv_show')}</span>
            <span className="text-slate-500 dark:text-slate-400">{getYear(getItemDate(item))}</span>
            {item.vote_average > 0 && <span className="flex items-center gap-1 font-semibold text-gold"><FiStar className="fill-current" size={12} />{item.vote_average.toFixed(1)}</span>}
          </div>
          <h3 className="mt-1 line-clamp-1 font-display text-lg font-bold text-ink group-hover:text-gold dark:text-cream">{getTitle(item)}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{item.overview || t('common.no_overview')}</p>
          {genres.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{genres.map((g) => <span key={g} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{g}</span>)}</div>}
        </div>
      </Link>
    </motion.div>
  );
}
