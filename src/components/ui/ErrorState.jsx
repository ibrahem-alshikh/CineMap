import { useTranslation } from 'react-i18next';

export default function ErrorState({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="text-5xl" aria-hidden="true">⚠️</div>
      <p className="mt-4 max-w-sm text-sm text-slate-700 dark:text-slate-300">{message || t('errors.network_error')}</p>
      {onRetry && (
        <button onClick={onRetry}
          className="mt-5 px-4 py-2 text-sm font-semibold btn-primary">
          {t('errors.try_again')}
        </button>
      )}
    </div>
  );
}
