import { Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthProvider } from './context/AuthContext.tsx';
import { AppLayout } from './layouts/AppLayout.tsx';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { EmptyState } from './components/ui/EmptyState.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { StaticPage } from './pages/StaticPage.tsx';

function DiscoveryPlaceholder() {
  const { t } = useTranslation('rides');
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <EmptyState title={t('discovery.title')} description={t('discovery.subtitle')} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppLayout>
        <Routes>
          <Route path="/" element={<DiscoveryPlaceholder />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="/about" element={<StaticPage kind="about" />} />
          <Route path="/help" element={<StaticPage kind="help" />} />
          <Route path="/privacy" element={<StaticPage kind="privacy" />} />
          <Route path="/terms" element={<StaticPage kind="terms" />} />
          <Route path="*" element={<StaticPage kind="notFound" />} />
        </Routes>
      </AppLayout>
    </AuthProvider>
  );
}
