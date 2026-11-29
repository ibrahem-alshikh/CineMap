import { FiStar } from 'react-icons/fi';

// rating out of `max` (TMDB = 10), shown as 5 stars + number
export default function RatingStars({ rating = 0, max = 10 }) {
  const stars = (rating / max) * 5;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${rating.toFixed(1)} / ${max}`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <FiStar key={i} size={15}
          className={i + 0.5 <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-400'} />
      ))}
      <span className="ms-1 text-sm font-semibold">{rating ? rating.toFixed(1) : '—'}</span>
    </span>
  );
}
