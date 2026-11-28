import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EmptyState from '../components/ui/EmptyState';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState icon="🎞️" title={t('notfound.title')} message={t('notfound.message')}
        action={<Link to="/" className="px-5 py-2.5 font-semibold btn-primary">{t('notfound.back')}</Link>} />
    </div>
  );
}
