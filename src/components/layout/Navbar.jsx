import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiMoon, FiSun, FiMenu, FiX, FiLogOut } from 'react-icons/fi';
import { APP_NAME } from '../../config';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

const iconBtn = 'rounded-full p-2 text-fern transition hover:bg-fern/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:text-sand dark:hover:bg-sand/10';

function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" className="fill-ink dark:fill-gold" />
      <path d="M32 32L15 18M32 32l18-10M32 32l12 20" stroke="#F3EFE6" strokeWidth="2.5" strokeLinecap="round" className="dark:stroke-ink" />
      <circle cx="32" cy="32" r="7" fill="#F6D9A0" className="dark:fill-ink" />
      <circle cx="15" cy="18" r="4.5" fill="#E8A23A" className="dark:fill-ink" /><circle cx="50" cy="22" r="4.5" fill="#9AA7B8" className="dark:fill-ink" /><circle cx="44" cy="52" r="4.5" fill="#E8A23A" className="dark:fill-ink" />
    </svg>
  );
}

export default function Navbar() {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLanguage } = useLanguage();
  const { user, logOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const linkCls = ({ isActive }) =>
    `relative px-1 py-1 text-sm font-semibold transition after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded after:bg-gold after:transition-transform ${isActive ? 'text-ink after:scale-x-100 dark:text-cream' : 'text-slate-600 after:scale-x-0 hover:text-ink hover:after:scale-x-100 dark:text-slate-300 dark:hover:text-cream'}`;

  const handleLogout = async () => { await logOut(); setOpen(false); navigate('/'); };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-300 bg-bg/85 backdrop-blur dark:border-slate-700 dark:bg-bg-dark/85">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 font-display text-2xl font-bold italic text-ink dark:text-cream"><Logo /> {APP_NAME}</Link>
          <div className="hidden items-center gap-6 md:flex">
            <NavLink to="/" end className={linkCls}>{t('nav.home')}</NavLink>
            <NavLink to="/explore" className={linkCls}>{t('nav.explore')}</NavLink>
            <NavLink to="/map" className={linkCls}>{t('nav.map')}</NavLink>
            {user && <NavLink to="/watchlist" className={linkCls}>{t('nav.watchlist')}</NavLink>}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={toggleTheme} className={iconBtn} aria-label={t('nav.toggle_theme')}>{theme === 'dark' ? <FiSun size={18} /> : <FiMoon size={18} />}</button>
          <button onClick={toggleLanguage} className={`${iconBtn} text-sm font-bold`} aria-label={t('nav.toggle_language')}>{lang === 'en' ? 'عربي' : 'EN'}</button>
          <div className="ms-2 hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <Link to="/profile" className="flex items-center rounded-full p-0.5 ring-2 ring-gold/60 transition hover:ring-gold" aria-label={t('nav.profile')}>
                  {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" />
                    : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-fern text-sm font-bold text-cream dark:bg-gold dark:text-ink">{(user.displayName || user.email || '?')[0].toUpperCase()}</span>}
                </Link>
                <button onClick={handleLogout} className={iconBtn} aria-label={t('nav.logout')}><FiLogOut size={18} /></button>
              </>
            ) : (
              <>
                <Link to="/login" className="px-3 py-1.5 text-sm font-semibold text-fern hover:underline dark:text-sand">{t('nav.login')}</Link>
                <Link to="/register" className="btn-primary !px-4 !py-1.5 text-sm">{t('nav.signup')}</Link>
              </>
            )}
          </div>
          <button className={`${iconBtn} md:hidden`} onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>{open ? <FiX size={20} /> : <FiMenu size={20} />}</button>
        </div>
      </nav>
      {open && (
        <div className="flex flex-col gap-3 border-t border-slate-300 px-4 py-4 dark:border-slate-700 md:hidden" onClick={() => setOpen(false)}>
          <NavLink to="/" end className={linkCls}>{t('nav.home')}</NavLink>
          <NavLink to="/explore" className={linkCls}>{t('nav.explore')}</NavLink>
          <NavLink to="/map" className={linkCls}>{t('nav.map')}</NavLink>
          {user ? (<>
            <NavLink to="/watchlist" className={linkCls}>{t('nav.watchlist')}</NavLink>
            <NavLink to="/profile" className={linkCls}>{t('nav.profile')}</NavLink>
            <button onClick={handleLogout} className="text-start text-sm font-semibold text-clay">{t('nav.logout')}</button>
          </>) : (<>
            <NavLink to="/login" className={linkCls}>{t('nav.login')}</NavLink>
            <NavLink to="/register" className={linkCls}>{t('nav.signup')}</NavLink>
          </>)}
        </div>
      )}
    </header>
  );
}
