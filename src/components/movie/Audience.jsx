import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { FiStar } from 'react-icons/fi';
import { getImageUrl } from '../../api/tmdb';
import { formatDate } from '../../utils/helpers';
import { useLanguage } from '../../context/LanguageContext';

const strip = (s = '') => s.replace(/\r/g, '').replace(/[*_#>`]/g, '').replace(/\n{3,}/g, '\n\n').trim();
const avatar = (p) => (!p ? null : p.startsWith('/http') ? p.slice(1) : getImageUrl(p, 'w185'));

function Ring({ value }) {
  const pct = Math.round((value || 0) * 10);
  const C = 2 * Math.PI * 44;
  return (
    <div className="relative h-32 w-32 flex-none">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r="44" fill="none" strokeWidth="9" className="stroke-slate-200 dark:stroke-slate-700" />
        <motion.circle cx="50" cy="50" r="44" fill="none" strokeWidth="9" strokeLinecap="round" stroke={pct >= 70 ? '#8BC96B' : pct >= 50 ? '#E8A23A' : '#F07C63'}
          strokeDasharray={C} initial={{ strokeDashoffset: C }} whileInView={{ strokeDashoffset: C * (1 - pct / 100) }} viewport={{ once: true }} transition={{ duration: 1.1, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-ink dark:text-cream">{value ? value.toFixed(1) : '—'}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">/ 10</span>
      </div>
    </div>
  );
}

// TMDB user score + the reviews people wrote
export default function Audience({ score, votes, reviews = [], type, id }) {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState({});
  if (!votes && !reviews.length) return null;
  const list = showAll ? reviews : reviews.slice(0, 3);

  return (
    <section>
      <h2 className="mb-5 font-display text-3xl font-bold text-ink dark:text-cream">{t('details.audience')}</h2>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="paper flex flex-col items-center gap-3 p-6 text-center">
          <Ring value={score} />
          <p className="font-semibold text-ink dark:text-cream">{t('details.audience_score')}</p>
          <p className="text-sm text-slate-500">{t('details.votes', { n: (votes || 0).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US') })}</p>
          <a href={`https://www.themoviedb.org/${type}/${id}/reviews`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-fern hover:underline dark:text-sand">{t('details.all_reviews')}</a>
        </div>
        <div className="space-y-4">
          {!reviews.length && <p className="text-slate-500">{t('details.no_reviews')}</p>}
          {list.map((r) => {
            const text = strip(r.content);
            const long = text.length > 420;
            const isOpen = open[r.id];
            const rating = r.author_details?.rating;
            const av = avatar(r.author_details?.avatar_path);
            return (
              <article key={r.id} className="paper p-5">
                <header className="flex items-center gap-3">
                  {av ? <img src={av} alt="" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-fern font-bold text-cream dark:bg-gold dark:text-ink">{(r.author || '?')[0].toUpperCase()}</span>}
                  <div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink dark:text-cream">{r.author}</p><p className="text-xs text-slate-500">{formatDate(r.created_at, lang)}</p></div>
                  {rating != null && <span className="flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-sm font-bold text-gold"><FiStar className="fill-current" size={13} /> {rating}</span>}
                </header>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">{long && !isOpen ? `${text.slice(0, 420)}…` : text}</p>
                {long && <button onClick={() => setOpen((o) => ({ ...o, [r.id]: !o[r.id] }))} className="mt-2 text-sm font-semibold text-fern hover:underline dark:text-sand">{isOpen ? t('common.less') : t('common.read_more')}</button>}
              </article>
            );
          })}
          {reviews.length > 3 && <button onClick={() => setShowAll((v) => !v)} className="btn-ghost">{showAll ? t('common.less') : t('common.more', { n: reviews.length - 3 })}</button>}
        </div>
      </div>
    </section>
  );
}
