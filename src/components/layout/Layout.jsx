import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Navbar from './Navbar';
import Footer from './Footer';
import { hasTmdbKey } from '../../api/tmdb';
import { firebaseReady } from '../../firebase/config';

export default function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      {!online && <div className="bg-red-500 py-1.5 text-center text-sm text-white">{t('errors.offline')}</div>}
      {!hasTmdbKey() && <div className="bg-amber-500 py-1.5 text-center text-sm text-black">{t('errors.missing_tmdb')}</div>}
      {!firebaseReady && <div className="bg-amber-500 py-1.5 text-center text-sm text-black">{t('errors.missing_firebase')}</div>}
      <Navbar />
      <motion.main key={pathname} className="flex-1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}><Outlet /></motion.main>
      <Footer />
    </div>
  );
}
