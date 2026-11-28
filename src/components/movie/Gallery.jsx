import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { FiPlay, FiX, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { getImageUrl } from '../../api/tmdb';
import TrailerModal from '../ui/TrailerModal';

const VIDEO_ORDER = { Trailer: 0, Teaser: 1, Clip: 2, Featurette: 3, 'Behind the Scenes': 4 };

function Lightbox({ items, index, onClose, onIndex }) {
  const { t } = useTranslation();
  const go = useCallback((d) => onIndex((index + d + items.length) % items.length), [index, items.length, onIndex]);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [go, onClose]);
  const nav = 'absolute top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 text-white transition hover:bg-black/80';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={onClose} role="dialog" aria-modal="true">
      <button onClick={onClose} aria-label={t('common.close')} className="absolute end-4 top-4 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"><FiX size={22} /></button>
      <button onClick={(e) => { e.stopPropagation(); go(-1); }} className={`${nav} start-3`} aria-label="Previous"><FiChevronLeft size={26} /></button>
      <AnimatePresence mode="wait">
        <motion.img key={items[index].full} src={items[index].full} alt="" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()} className="max-h-[88vh] max-w-[92vw] rounded-lg object-contain shadow-2xl" />
      </AnimatePresence>
      <button onClick={(e) => { e.stopPropagation(); go(1); }} className={`${nav} end-3`} aria-label="Next"><FiChevronRight size={26} /></button>
      <span className="absolute bottom-4 rounded-full bg-black/60 px-3 py-1 text-sm text-white">{index + 1} / {items.length}</span>
    </motion.div>
  );
}

// Videos / photos / posters of a title, with a lightbox viewer
export default function Gallery({ videos = [], backdrops = [], posters = [] }) {
  const { t } = useTranslation();
  const vids = videos.filter((v) => v.site === 'YouTube').sort((a, b) => (VIDEO_ORDER[a.type] ?? 9) - (VIDEO_ORDER[b.type] ?? 9)).slice(0, 12);
  const photos = [...backdrops].sort((a, b) => b.vote_average - a.vote_average).slice(0, 24)
    .map((b) => ({ thumb: getImageUrl(b.file_path, 'w500'), full: getImageUrl(b.file_path, 'w1280') }));
  const pics = [...posters].sort((a, b) => b.vote_average - a.vote_average).slice(0, 16)
    .map((b) => ({ thumb: getImageUrl(b.file_path, 'w342'), full: getImageUrl(b.file_path, 'w780') }));
  const tabs = [['videos', vids.length], ['photos', photos.length], ['posters', pics.length]].filter(([, n]) => n);
  const [tab, setTab] = useState(tabs[0]?.[0]);
  const [box, setBox] = useState(null);
  const [play, setPlay] = useState(null);
  if (!tabs.length) return null;
  const active = tabs.find(([k]) => k === tab) ? tab : tabs[0][0];
  const images = active === 'photos' ? photos : pics;

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl font-bold text-ink dark:text-cream">{t('details.media')}</h2>
        <div className="inline-flex rounded-full border border-fern/30 p-0.5 dark:border-sand/30">
          {tabs.map(([k, n]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1 text-sm font-semibold transition ${active === k ? 'bg-fern text-cream dark:bg-gold dark:text-ink' : 'text-fern dark:text-sand'}`}>
              {t(`details.${k}`)} <span className="opacity-70">{n}</span>
            </button>
          ))}
        </div>
      </div>

      {active === 'videos' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vids.map((v) => (
            <motion.button key={v.key} whileHover={{ y: -4 }} onClick={() => setPlay(v.key)} className="group overflow-hidden rounded-xl border border-slate-200 bg-surface text-start dark:border-slate-700 dark:bg-surface-dark">
              <div className="relative aspect-video overflow-hidden bg-slate-800">
                <img src={`https://i.ytimg.com/vi/${v.key}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/40">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold text-ink shadow-lg"><FiPlay size={22} className="ms-1" /></span>
                </span>
              </div>
              <div className="p-3"><p className="line-clamp-1 text-sm font-semibold text-ink dark:text-cream">{v.name}</p><p className="text-xs text-slate-500">{v.type}</p></div>
            </motion.button>
          ))}
        </div>
      )}

      {active !== 'videos' && (
        <div className={active === 'photos' ? 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4' : 'grid grid-cols-3 gap-3 md:grid-cols-5 lg:grid-cols-6'}>
          {images.map((im, i) => (
            <motion.button key={im.full} whileHover={{ scale: 1.03, zIndex: 2 }} onClick={() => setBox(i)}
              className={`overflow-hidden rounded-lg bg-slate-200 shadow-md dark:bg-slate-700 ${active === 'photos' ? `aspect-video ${i === 0 ? 'col-span-2 row-span-2' : ''}` : 'aspect-[2/3]'}`}>
              <img src={active === 'photos' && i === 0 ? im.full : im.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
            </motion.button>
          ))}
        </div>
      )}

      <AnimatePresence>{box != null && <Lightbox items={images} index={box} onClose={() => setBox(null)} onIndex={setBox} />}</AnimatePresence>
      {play && <TrailerModal videoKey={play} onClose={() => setPlay(null)} />}
    </section>
  );
}
