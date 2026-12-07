import { useTranslation } from 'react-i18next';
import { AppLayout } from './layouts/AppLayout.tsx';
import { EmptyState } from './components/ui/EmptyState.tsx';
import { StatusBadge } from './components/ui/StatusBadge.tsx';

export default function App() {
  const { t } = useTranslation(['common', 'rides']);

  return (
    <AppLayout
      navSlot={<span className="font-medium text-white">{t('common:nav.discover')}</span>}
      rightSlot={
        <StatusBadge tone="brand" className="border-white/30">
          {t('common:location.musanzeInes')}
        </StatusBadge>
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <EmptyState
          title={t('rides:discovery.title')}
          description={t('rides:discovery.subtitle')}
        />
      </div>
    </AppLayout>
  );
}
