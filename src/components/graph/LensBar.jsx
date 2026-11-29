import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { LENSES } from '../../utils/lenses';

export default function LensBar({ lens, onChange }) {
  const { t } = useTranslation();
  return (
    <div>
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label={t('lens.title')}>
        {LENSES.map(({ id, icon: Icon }) => {
          const active = lens === id;
          return (
            <button key={id} role="tab" aria-selected={active} onClick={() => onChange(id)} title={t(`lens.${id}.desc`)}
              className={`relative flex flex-none items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold ${active ? 'border-transparent text-cream dark:text-ink' : 'border-fern/25 text-fern hover:bg-fern/10 dark:border-sand/25 dark:text-sand dark:hover:bg-sand/10'}`}>
              {active && <motion.span layoutId="lens-pill" className="absolute inset-0 -z-0 rounded-full bg-fern dark:bg-gold" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <Icon className="relative" /> <span className="relative">{t(`lens.${id}.name`)}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t(`lens.${lens}.desc`)}</p>
    </div>
  );
}
