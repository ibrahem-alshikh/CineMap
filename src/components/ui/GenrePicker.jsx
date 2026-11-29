import { useTranslation } from 'react-i18next';
import { GENRE_GROUPS } from '../../utils/genres';

// Multi-select genres, grouped by the same four colour zones as the Genre Compass map
export default function GenrePicker({ value, onChange }) {
  const { t } = useTranslation();
  const toggle = (g) => onChange(value.includes(g) ? value.filter((x) => x !== g) : [...value, g]);
  return (
    <div className="space-y-3">
      {GENRE_GROUPS.map((gr) => (
        <div key={gr.id}>
          <p className="mb-1.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            <span className="h-2 w-2 rounded-full" style={{ background: gr.color }} />{t(`zone.${gr.id}.title`)}
          </p>
          <div className="flex flex-wrap gap-2">
            {gr.ids.map((g) => {
              const on = value.includes(g);
              return (
                <button key={g} type="button" onClick={() => toggle(g)} aria-pressed={on} className="chip"
                  style={on ? { background: gr.color, borderColor: gr.color, color: '#161A24' } : { borderColor: `${gr.color}88` }}>
                  {on && '✓'} {t(`genre.${g}`)}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
