import { useTranslation } from 'react-i18next';
import { FiRefreshCw, FiZoomIn, FiZoomOut, FiMaximize } from 'react-icons/fi';
import GraphLegend from './GraphLegend';

const btn = 'inline-flex h-9 items-center gap-1.5 rounded-full border border-fern/30 bg-white px-3 text-sm font-medium text-fern transition hover:-translate-y-0.5 hover:bg-fern/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-sand/30 dark:bg-forest dark:text-sand dark:hover:bg-sand/10';

export default function GraphControls({ onReset, onZoomIn, onZoomOut, onFit, stats, disabled }) {
  const { t } = useTranslation();
  const pct = Math.min(100, (stats.totalNodes / stats.maxNodes) * 100);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-surface/70 px-3 py-2 backdrop-blur dark:border-slate-700 dark:bg-surface-dark/70">
      <div className="flex items-center gap-2">
        <button className={btn} onClick={onReset} disabled={disabled}><FiRefreshCw /> {t('explore.reset')}</button>
        <button className={btn} onClick={onZoomIn} aria-label={t('explore.zoom_in')}><FiZoomIn /></button>
        <button className={btn} onClick={onZoomOut} aria-label={t('explore.zoom_out')}><FiZoomOut /></button>
        <button className={btn} onClick={onFit} aria-label={t('explore.fit')}><FiMaximize /></button>
      </div>
      <GraphLegend />
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
        <span>{t('explore.nodes')} {stats.totalNodes}/{stats.maxNodes}</span>
        <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <span className={`block h-full rounded-full transition-all ${stats.isAtLimit ? 'bg-clay' : 'bg-gold'}`} style={{ width: `${pct}%` }} />
        </span>
      </div>
    </div>
  );
}
