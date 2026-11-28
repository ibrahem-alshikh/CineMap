import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { WatchlistProvider } from './context/WatchlistContext';
import { GraphProvider } from './context/GraphContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Loader from './components/ui/Loader';
import Explore from './pages/Explore';
// the map pulls in the heavy graph library, so it loads only when opened
const MapPage = lazy(() => import('./pages/MapPage'));
import MovieDetails from './pages/MovieDetails';
import TVDetails from './pages/TVDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Watchlist from './pages/Watchlist';
import Person from './pages/Person';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <WatchlistProvider>
            <GraphProvider>
              <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
                <ScrollToTop />
                <Routes>
                  <Route element={<Layout />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/explore" element={<Explore />} />
                    <Route path="/map" element={<Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><Loader size={44} /></div>}><MapPage /></Suspense>} />
                    <Route path="/movie/:id" element={<MovieDetails />} />
                    <Route path="/tv/:id" element={<TVDetails />} />
                    <Route path="/person/:id" element={<Person />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                    <Route path="/watchlist" element={<ProtectedRoute><Watchlist /></ProtectedRoute>} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </BrowserRouter>
              <Toaster position="bottom-center" toastOptions={{ style: { background: '#1e293b', color: '#f1f5f9' } }} />
            </GraphProvider>
          </WatchlistProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
