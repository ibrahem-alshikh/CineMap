import { useEffect } from 'react';
import { FiX } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';

export default function TrailerModal({ videoKey, onClose }) {
  const { t } = useTranslation();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose} role="dialog" aria-modal="true">
      <div className="relative aspect-video w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label={t('common.close')}
          className="absolute -top-10 end-0 text-white hover:text-slate-300"><FiX size={26} /></button>
        <iframe className="h-full w-full rounded-xl" title="Trailer"
          src={`https://www.youtube.com/embed/${videoKey}?autoplay=1`}
          allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
      </div>
    </div>
  );
}
