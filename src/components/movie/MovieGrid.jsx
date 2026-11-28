import MovieCard from './MovieCard';
import SkeletonCard from '../ui/SkeletonCard';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';

export default function MovieGrid({ items = [], mediaType, loading, error, onRetry, emptyMessage, onRemove, skeletons = 12 }) {
  const grid = 'grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6';
  if (loading) return <div className={grid}>{Array.from({ length: skeletons }).map((_, i) => <SkeletonCard key={i} />)}</div>;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!items.length) return <EmptyState message={emptyMessage} />;
  return (
    <div className={grid}>
      {items.map((it, i) => <MovieCard key={`${mediaType || it.media_type}-${it.id}`} index={i} item={it} mediaType={mediaType} onRemove={onRemove} />)}
    </div>
  );
}
