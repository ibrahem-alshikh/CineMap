import { useTranslation } from 'react-i18next';
import GenrePicker from '../ui/GenrePicker';

const Seg = ({ value, set, opts }) => (
  <div className="inline-flex flex-wrap rounded-full border border-fern/30 p-0.5 dark:border-sand/30">
    {opts.map(([v, l]) => <button key={v} onClick={() => set(v)} aria-pressed={value === v} className={`rounded-full px-3 py-1 text-sm font-semibold transition ${value === v ? 'bg-fern text-cream dark:bg-gold dark:text-ink' : 'text-fern dark:text-sand'}`}>{l}</button>)}
  </div>
);
const Label = ({ children }) => <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{children}</span>;
const num = 'field !py-1.5 text-sm';

export default function FilterPanel({ f, setF, onReset, active }) {
  const { t } = useTranslation();
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const hideMedia = f.type === 'person';
  return (
    <div className="space-y-5">
      <div><Label>{t('explore.type')}</Label>
        <Seg value={f.type} set={(type) => set({ type })} opts={[['all', t('common.all')], ['movie', t('common.movies')], ['tv', t('common.tv_shows')], ['person', t('search.people')]]} /></div>
      {!hideMedia && (
        <>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label>{t('picker.genre')}</Label>
              {f.genres.length > 1 && <Seg value={f.genreMode} set={(genreMode) => set({ genreMode })} opts={[['any', t('picker.any_of')], ['all', t('picker.all_of')]]} />}
            </div>
            <GenrePicker value={f.genres} onChange={(genres) => set({ genres })} />
          </div>
          <div><Label>{t('picker.min_rating')}</Label>
            <div className="flex flex-wrap gap-2">{[0, 5, 6, 7, 8].map((r) => <button key={r} onClick={() => set({ minRating: r })} className={`chip ${f.minRating === r ? 'chip-active' : ''}`}>{r ? `★ ${r}+` : t('picker.any')}</button>)}</div></div>
          <div><Label>{t('search.years')}</Label>
            <div className="flex items-center gap-2">
              <input type="number" min="1900" max="2100" placeholder={t('search.from')} value={f.yearFrom} onChange={(e) => set({ yearFrom: e.target.value })} className={num} aria-label={t('search.from')} />
              <span className="text-slate-400">–</span>
              <input type="number" min="1900" max="2100" placeholder={t('search.to')} value={f.yearTo} onChange={(e) => set({ yearTo: e.target.value })} className={num} aria-label={t('search.to')} />
            </div></div>
          <div><Label>{t('search.sort')}</Label>
            <Seg value={f.sort} set={(sort) => set({ sort })} opts={[['popular', t('search.sort_popular')], ['rating', t('search.sort_rating')], ['newest', t('search.sort_newest')]]} /></div>
        </>
      )}
      {active && <button onClick={onReset} className="text-sm font-semibold text-clay hover:underline">{t('search.reset')}</button>}
    </div>
  );
}
