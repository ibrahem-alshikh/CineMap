import { useTranslation } from 'react-i18next';
import { KIND_COLORS, NODE_COLORS } from '../../utils/lenses';

export default function GraphLegend() {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
      {[['root', t('explore.legend_original')], ['movie', t('explore.legend_movies')], ['tv', t('explore.legend_shows')]].map(([k, label]) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-4 rounded-[4px] border-2" style={{ borderColor: NODE_COLORS[k] }} />{label}
        </li>
      ))}
      <li className="hidden h-3 w-px bg-slate-300 sm:block" />
      {Object.keys(KIND_COLORS).map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 rounded" style={{ background: KIND_COLORS[k] }} />{t(`lens.${k}.name`)}
        </li>
      ))}
    </ul>
  );
}
