import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiLogOut } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useWatchlist } from '../context/WatchlistContext';
import { formatDate } from '../utils/helpers';

export default function Profile() {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const { user, logOut } = useAuth();
  const { items } = useWatchlist();
  const navigate = useNavigate();
  const movies = items.filter((i) => i.mediaType === 'movie').length;
  const shows = items.filter((i) => i.mediaType === 'tv').length;
  const name = user.displayName || user.email;

  const stat = (label, value) => (
    <div className="rounded-xl bg-slate-100 p-4 text-center dark:bg-slate-900">
      <div className="text-2xl font-bold text-primary dark:text-primary-dark">{value}</div>
      <div className="text-sm text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  );

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-700 dark:bg-slate-800">
        {user.photoURL ? (
          <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="mx-auto h-28 w-28 rounded-full object-cover" />
        ) : (
          <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full text-5xl font-bold btn-primary">
            {name[0].toUpperCase()}
          </div>
        )}
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">{user.displayName || '—'}</h1>
        <p className="text-slate-500 dark:text-slate-400">{user.email}</p>
        <p className="mt-1 text-sm text-slate-400">{t('profile.member_since')}: {formatDate(user.metadata?.creationTime, lang)}</p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          {stat(t('common.movies'), movies)}
          {stat(t('common.tv_shows'), shows)}
          {stat(t('common.total'), items.length)}
        </div>

        <button onClick={() => navigate('/watchlist')}
          className="mt-6 w-full rounded-lg border border-slate-300 py-2.5 font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-700">
          {t('nav.watchlist')}
        </button>
        <button onClick={async () => { await logOut(); navigate('/'); }}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-red-500 py-2.5 font-semibold text-white hover:bg-red-600">
          <FiLogOut /> {t('nav.logout')}
        </button>
      </div>
    </div>
  );
}
