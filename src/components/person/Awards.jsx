import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiAward } from 'react-icons/fi';

const MAJOR_KEYS = ['oscar', 'globe', 'bafta', 'emmy'];

// Awards & nominations (Wikidata). Shows headline numbers first, full lists on demand.
export default function Awards({ data }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState('wins');
  const [all, setAll] = useState(false);
  if (!data || (!data.wins.length && !data.noms.length)) return null;
  const list = tab === 'wins' ? data.wins : data.noms;
  const shown = all ? list : list.slice(0, 8);

  return (
    <section className="paper p-5 md:p-7">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <FiAward className="text-gold" size={22} />
        <h2 className="font-display text-2xl font-bold text-ink dark:text-cream">{t('person.awards')}</h2>
        <span className="ms-auto text-xs text-slate-400">{t('person.awards_note')}</span>
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <div className="rounded-xl bg-gold/15 px-4 py-2 text-center"><div className="text-2xl font-bold text-gold">{data.totalWins}</div><div className="text-xs text-slate-600 dark:text-slate-300">{t('person.wins')}</div></div>
        <div className="rounded-xl bg-slate-100 px-4 py-2 text-center dark:bg-slate-800"><div className="text-2xl font-bold text-ink dark:text-cream">{data.totalNoms}</div><div className="text-xs text-slate-600 dark:text-slate-300">{t('person.nominations')}</div></div>
        {MAJOR_KEYS.filter((k) => data.majors[k]).map((k) => (
          <div key={k} className="rounded-xl border border-gold/40 px-4 py-2 text-center">
            <div className="text-lg font-bold text-ink dark:text-cream">🏆 {data.majors[k].wins}<span className="text-sm font-medium text-slate-500"> / {data.majors[k].wins + data.majors[k].noms}</span></div>
            <div className="text-xs text-slate-600 dark:text-slate-300">{t(`person.${k}`)}</div>
          </div>
        ))}
      </div>

      <div className="mb-3 inline-flex rounded-full border border-fern/30 p-0.5 dark:border-sand/30">
        {[['wins', t('person.wins')], ['noms', t('person.nominations')]].map(([k, l]) => (
          <button key={k} onClick={() => { setTab(k); setAll(false); }} className={`rounded-full px-4 py-1 text-sm font-semibold transition ${tab === k ? 'bg-fern text-cream dark:bg-gold dark:text-ink' : 'text-fern dark:text-sand'}`}>{l}</button>
        ))}
      </div>
      <ul className="divide-y divide-slate-200 dark:divide-slate-700">
        {shown.map((a, i) => (
          <li key={`${a.id}-${i}`} className="flex items-baseline gap-3 py-2 text-sm">
            <span className="w-12 flex-none font-semibold text-gold">{a.year || '—'}</span>
            <span className="text-ink dark:text-cream">{a.label}{a.work && <span className="text-slate-500 dark:text-slate-400"> — {a.work}</span>}</span>
          </li>
        ))}
        {!shown.length && <li className="py-3 text-sm text-slate-500">—</li>}
      </ul>
      {list.length > 8 && <button onClick={() => setAll((v) => !v)} className="mt-3 text-sm font-semibold text-fern hover:underline dark:text-sand">{all ? t('common.less') : t('common.more', { n: list.length - 8 })}</button>}
    </section>
  );
}
