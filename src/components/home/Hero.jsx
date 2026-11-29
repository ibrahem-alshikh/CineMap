import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { FiSearch } from 'react-icons/fi';
import { getImageUrl } from '../../api/tmdb';

const SPOTS = [
  { x: 4, y: 8, r: -7, w: 34 }, { x: 52, y: 0, r: 5, w: 38 }, { x: 28, y: 38, r: -2, w: 44 },
  { x: 70, y: 44, r: 8, w: 32 }, { x: 2, y: 62, r: 6, w: 34 }, { x: 52, y: 76, r: -6, w: 36 },
];
const LINKS = [[0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [2, 5]];
const center = (s) => [s.x + s.w / 2, s.y + (s.w * 1.5) / 2];

export default function Hero({ posters }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const go = (e, text) => { e?.preventDefault(); const v = (text ?? q).trim(); if (v) navigate(`/explore?q=${encodeURIComponent(v)}`); };

  return (
    <section className="relative overflow-hidden border-b border-slate-300 dark:border-slate-700">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-14 md:grid-cols-[1.1fr_1fr] md:pb-24 md:pt-20">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 inline-block -rotate-1 rounded-sm bg-gold px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-ink">
            {t('home.kicker')}
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.7 }}
            className="font-display text-5xl font-bold leading-[1.05] text-ink dark:text-cream md:text-7xl">
            {t('home.hero_a')} <em className="wavy font-semibold not-italic text-fern dark:text-sand">{t('home.hero_b')}</em>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mt-5 max-w-lg text-lg text-slate-600 dark:text-slate-300">
            {t('home.hero_subtitle')}
          </motion.p>
          <motion.form onSubmit={go} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
            className="mt-8 flex max-w-xl items-center gap-2 rounded-full border-2 border-ink bg-white p-1.5 hard-shadow dark:border-gold dark:bg-forest">
            <FiSearch className="ms-3 flex-none text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('explore.search_placeholder')} aria-label={t('explore.search_placeholder')}
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-ink placeholder-slate-400 focus:outline-none dark:text-cream" />
            <button type="submit" className="btn-primary !py-2">{t('home.search')}</button>
          </motion.form>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {t('explore.try_these')}:
            {['Interstellar', 'Dark', 'Spirited Away'].map((s) => <button key={s} onClick={() => go(null, s)} className="chip hover:bg-fern/10 dark:hover:bg-sand/10">{s}</button>)}
          </div>
        </div>

        {/* floating constellation of posters */}
        <div className="relative mx-auto hidden aspect-square w-full max-w-md md:block" aria-hidden="true">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {LINKS.map(([a, b], i) => {
              const [x1, y1] = center(SPOTS[a]); const [x2, y2] = center(SPOTS[b]);
              return <motion.line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E8A23A" strokeWidth="0.5" strokeDasharray="2 2" vectorEffect="non-scaling-stroke"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.6 + i * 0.15, duration: 0.8 }} />;
            })}
          </svg>
          {SPOTS.map((s, i) => {
            const p = posters[i];
            return (
              <motion.div key={i} className="absolute" style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%` }}
                initial={{ opacity: 0, scale: 0.6, rotate: s.r * 2 }} animate={{ opacity: 1, scale: 1, rotate: s.r }} transition={{ delay: 0.3 + i * 0.12, type: 'spring' }}>
                <motion.div animate={{ y: [0, -9, 0] }} transition={{ duration: 5 + i * 0.7, repeat: Infinity, ease: 'easeInOut' }}
                  className="overflow-hidden rounded-xl border-2 border-ink bg-forest hard-shadow dark:border-gold" style={{ aspectRatio: '2 / 3' }}>
                  {p?.poster_path && <img src={getImageUrl(p.poster_path, 'w342')} alt="" className="h-full w-full object-cover" />}
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
