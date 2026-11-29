import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { collection, doc, onSnapshot, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from './AuthContext';
import { getTitle, getItemDate, getYear } from '../utils/helpers';

const WatchlistContext = createContext();
export const useWatchlist = () => useContext(WatchlistContext);

const keyOf = (mediaType, id) => `${mediaType}-${id}`;

export function WatchlistProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Live subscription: any add/remove (from any page or device) shows up instantly
  useEffect(() => {
    if (!user) { setItems([]); return; }
    setLoading(true);
    const ref = collection(db, 'users', user.uid, 'watchlist');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        const list = snap.docs.map((d) => ({ key: d.id, ...d.data() }));
        list.sort((a, b) => (b.addedAt?.seconds || 0) - (a.addedAt?.seconds || 0));
        setItems(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsub;
  }, [user]);

  const isInWatchlist = useCallback(
    (mediaType, id) => items.some((i) => i.key === keyOf(mediaType, id)),
    [items]
  );

  // `item` is a raw TMDB object or a graph node; both are normalised here
  const addToWatchlist = async (item, mediaType) => {
    if (!user) throw new Error('auth');
    // accepts a TMDB item, a graph node, or a saved watchlist entry (used by Undo)
    const id = item.tmdbId || item.movieId || item.id;
    const title = item.label || item.title || getTitle(item);
    const year = item.year || getYear(getItemDate(item));
    await setDoc(doc(db, 'users', user.uid, 'watchlist', keyOf(mediaType, id)), {
      movieId: id,
      mediaType,
      title,
      posterPath: item.poster || item.posterPath || item.poster_path || null,
      voteAverage: item.rating ?? item.voteAverage ?? item.vote_average ?? 0,
      year,
      addedAt: serverTimestamp(),
    });
  };

  const removeFromWatchlist = async (mediaType, id) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'watchlist', keyOf(mediaType, id)));
  };

  return (
    <WatchlistContext.Provider
      value={{ items, loading, isInWatchlist, addToWatchlist, removeFromWatchlist }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}
