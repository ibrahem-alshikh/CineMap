import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { APP_NAME } from '../../config';

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-slate-200 py-8 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
        <p>© {new Date().getFullYear()} {APP_NAME}. {t('footer.powered_by')}{' '}
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="text-primary hover:underline dark:text-primary-dark">TMDB</a>
        </p>
        <div className="flex gap-4">
          <Link to="/" className="hover:text-slate-800 dark:hover:text-white">{t('nav.home')}</Link>
          <Link to="/explore" className="hover:text-slate-800 dark:hover:text-white">{t('nav.explore')}</Link>
          <Link to="/map" className="hover:text-slate-800 dark:hover:text-white">{t('nav.map')}</Link>
        </div>
      </div>
    </footer>
  );
}
