import { useTranslation } from 'react-i18next';
import { SIMILAR_OPTIONS, MAX_NODES_OPTIONS } from '../../config';

const sel = 'rounded-full border border-fern/30 bg-white px-3 py-1 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-sand/30 dark:bg-forest dark:text-cream';

function Seg({ value, options, onChange }) {
  return (
    <div className="inline-flex rounded-full border border-fern/30 p-0.5 dark:border-sand/30">
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} aria-pressed={value === v}
          className={`rounded-full px-3 py-0.5 text-sm font-medium transition ${value === v ? 'bg-fern text-cream dark:bg-gold dark:text-ink' : 'text-fern hover:bg-fern/10 dark:text-sand'}`}>{label}</button>
      ))}
    </div>
  );
}

export default function GraphSettings({ settings, onChange }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
      <Seg value={settings.typeFilter} onChange={(v) => onChange({ typeFilter: v })}
        options={[['all', t('common.all')], ['movie', t('common.movies')], ['tv', t('common.tv_shows')]]} />
      <Seg value={settings.layout} onChange={(v) => onChange({ layout: v })}
        options={[['free', t('layout.free')], ['compass', t('layout.compass')]]} />
      <label className="flex items-center gap-2">{t('explore.similar_count')}
        <select className={sel} value={settings.similarCount} onChange={(e) => onChange({ similarCount: Number(e.target.value) })}>
          {SIMILAR_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2">{t('explore.max_nodes')}
        <select className={sel} value={settings.maxNodes} onChange={(e) => onChange({ maxNodes: Number(e.target.value) })}>
          {MAX_NODES_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
    </div>
  );
}
