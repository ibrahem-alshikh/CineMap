import { Link } from 'react-router-dom';
import { getImageUrl } from '../../api/tmdb';

export default function CastCard({ actor }) {
  const img = getImageUrl(actor.profile_path, 'w185');
  return (
    <Link to={`/person/${actor.id}`} className="group w-28 flex-none text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
      {img ? (
        <img src={img} alt={actor.name} loading="lazy" className="h-28 w-28 rounded-full border-2 border-transparent object-cover shadow transition group-hover:border-gold" />
      ) : (
        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-slate-200 text-3xl dark:bg-slate-700" aria-hidden="true">👤</div>
      )}
      <p className="mt-2 line-clamp-1 text-sm font-semibold text-ink group-hover:text-gold dark:text-cream">{actor.name}</p>
      <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{actor.character}</p>
    </Link>
  );
}
