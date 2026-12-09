import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import { RealtimeProvider } from './context/RealtimeContext.tsx';
import { AppLayout } from './layouts/AppLayout.tsx';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { RideDiscoveryPage } from './pages/RideDiscoveryPage.tsx';
import { RideDetailsPage } from './pages/RideDetailsPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { MyBookingsPage } from './pages/MyBookingsPage.tsx';
import { BookingDetailsPage } from './pages/BookingDetailsPage.tsx';
import { MessagesPage } from './pages/MessagesPage.tsx';
import { DriverDashboardPage } from './pages/DriverDashboardPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { StaticPage } from './pages/StaticPage.tsx';

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <AppLayout>
          <Routes>
            <Route path="/" element={<RideDiscoveryPage />} />
            <Route path="/search" element={<RideDiscoveryPage />} />
            <Route path="/rides/:id" element={<RideDetailsPage />} />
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
            <Route
              path="/bookings"
              element={
                <ProtectedRoute>
                  <MyBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/:id"
              element={
                <ProtectedRoute>
                  <BookingDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/messages"
              element={
                <ProtectedRoute>
                  <MessagesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/driver"
              element={
                <ProtectedRoute allowedRoles={['DRIVER', 'ADMIN']}>
                  <DriverDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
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
      </RealtimeProvider>
    </AuthProvider>
  );
}
