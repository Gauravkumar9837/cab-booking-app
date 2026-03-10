import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RiderDashboard from './pages/RiderDashboard';
import DriverDashboard from './pages/DriverDashboard';
import AdminDashboard from './pages/AdminDashboard';
import RideHistoryPage from './pages/RideHistoryPage';
import NotFoundPage from './pages/NotFoundPage';

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400"></div>
    </div>
  );

  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/unauthorized" />;
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();

  const getDefaultRoute = () => {
    if (!user) return '/login';
    if (user.role === 'RIDER') return '/rider';
    if (user.role === 'DRIVER') return '/driver';
    if (user.role === 'ADMIN') return '/admin';
    return '/login';
  };

  return (
    <Routes>
      <Route path="/" element={<Navigate to={getDefaultRoute()} />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/rider" element={
        <PrivateRoute roles={['RIDER']}>
          <RiderDashboard />
        </PrivateRoute>
      } />
      <Route path="/driver" element={
        <PrivateRoute roles={['DRIVER']}>
          <DriverDashboard />
        </PrivateRoute>
      } />
      <Route path="/admin" element={
        <PrivateRoute roles={['ADMIN']}>
          <AdminDashboard />
        </PrivateRoute>
      } />
      <Route path="/history" element={
        <PrivateRoute roles={['RIDER', 'DRIVER']}>
          <RideHistoryPage />
        </PrivateRoute>
      } />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { background: '#1f2937', color: '#f9fafb', border: '1px solid #374151' },
            success: { iconTheme: { primary: '#facc15', secondary: '#1f2937' } },
          }}
        />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
