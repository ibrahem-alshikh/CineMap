import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiSearch } from 'react-icons/fi';
import useDebounce from '../../hooks/useDebounce';
import { searchMulti, getImageUrl } from '../../api/tmdb';
import { getTitle, getItemDate, getYear } from '../../utils/helpers';

// Type to see suggestions (debounced 400ms). Enter / button = search the typed text.
export default function SearchBar({ onSearch, onSelect, initialValue = '', typeFilter = 'all' }) {
  const { t } = useTranslation();
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const debounced = useDebounce(value, 400);
  const boxRef = useRef(null);
  const picked = useRef('');

  useEffect(() => {
    if (debounced === picked.current || debounced.trim().length < 2) { setSuggestions([]); setOpen(false); return; }
    let cancelled = false;
    searchMulti(debounced.trim())
      .then(({ data }) => {
        if (cancelled) return;
        const list = data.results
          .filter((r) => (r.media_type === 'movie' || r.media_type === 'tv' || (r.media_type === 'person' && typeFilter === 'all' && r.profile_path)) && (typeFilter === 'all' || r.media_type === typeFilter))
          .slice(0, 6);
        setSuggestions(list);
        setOpen(list.length > 0);
      })
      .catch(() => setSuggestions([]));
    return () => { cancelled = true; };
  }, [debounced, typeFilter]);

  useEffect(() => {
    const close = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    setOpen(false);
    if (value.trim()) onSearch(value.trim());
  };

  const pick = (item) => {
    picked.current = getTitle(item);
    setValue(getTitle(item));
    setOpen(false);
    onSelect?.(item, item.media_type);
  };

  return (
    <div ref={boxRef} className="relative w-full">
      <form onSubmit={submit} className="flex gap-2" role="search">
        <div className="relative flex-1">
          <FiSearch className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => suggestions.length && setOpen(true)}
            placeholder={t('explore.search_placeholder')}
            aria-label={t('explore.search_placeholder')}
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pe-3 ps-10 text-slate-900 placeholder-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <button type="submit" className="px-5 py-2.5 font-semibold btn-primary">
          {t('explore.search')}
        </button>
      </form>

      {open && (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800">
          {suggestions.map((s) => (
            <li key={`${s.media_type}-${s.id}`}>
              <button type="button" onClick={() => pick(s)}
                className="flex w-full items-center gap-3 px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-700">
                {s.poster_path || s.profile_path ? (
                  <img src={getImageUrl(s.poster_path || s.profile_path, 'w200')} alt="" className={`h-12 w-8 object-cover ${s.media_type === 'person' ? 'rounded-full' : 'rounded'}`} />
                ) : <div className="h-12 w-8 rounded bg-slate-200 dark:bg-slate-600" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{getTitle(s)}</span>
                  <span className="text-xs text-slate-500">{s.media_type === 'person' ? t(`person.dept.${s.known_for_department}`, { defaultValue: s.known_for_department || '' }) : `${getYear(getItemDate(s))} · ${s.media_type === 'movie' ? t('common.movie') : t('common.tv_show')}`}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
