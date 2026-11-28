export const truncate = (text = '', n = 180) =>
  text.length > n ? text.slice(0, n).trim() + '…' : text;

export const getYear = (date) => (date ? String(date).slice(0, 4) : '—');

export const formatDate = (date, lang = 'en') =>
  date
    ? new Date(date).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    : '—';

export const formatRating = (r) => (r ? Number(r).toFixed(1) : '—');

// "title" for movies, "name" for TV
export const getTitle = (item) => item?.title || item?.name || '';
export const getItemDate = (item) => item?.release_date || item?.first_air_date || '';

// Safe localStorage helpers
export const readLS = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : JSON.parse(v);
  } catch { return fallback; }
};
export const writeLS = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
};
