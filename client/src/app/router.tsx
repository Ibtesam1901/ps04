import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ThirdPartyLayout } from '../layouts/ThirdPartyLayout';
import { Login } from '../pages/auth/Login';
import { Register } from '../pages/auth/Register';
import { Dashboard } from '../pages/dashboard/Dashboard';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { VaultPage } from '../pages/vault/VaultPage';
import { ApplicationsPage } from '../pages/applications/ApplicationsPage';
import { ApplicationFormPage } from '../pages/applications/ApplicationFormPage';
import { ConsentReviewPage } from '../pages/consent/ConsentReviewPage';
import { ConsentsPage } from '../pages/consent/ConsentsPage';
import { ActivityPage } from '../pages/activity/ActivityPage';
import { ThirdPartyPortalPage } from '../pages/third-party/ThirdPartyPortalPage';
import { useAuth } from './providers/AuthContext';

// Home Smart Redirect
const HomeRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-700 border-b-emerald-500"></div>
      </div>
    );
  }
  return <Navigate to={user ? '/app/dashboard' : '/auth/login'} replace />;
};

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-200 border-b-emerald-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  return <>{children}</>;
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomeRedirect />,
  },
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { index: true, element: <Navigate to="login" replace /> },
    ],
  },
  {
    path: '/app',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'vault', element: <VaultPage /> },
      { path: 'applications', element: <ApplicationsPage /> },
      { path: 'applications/:id', element: <ApplicationFormPage /> },
      { path: 'consent-requests/:id', element: <ConsentReviewPage /> },
      { path: 'consents', element: <ConsentsPage /> },
      { path: 'activity', element: <ActivityPage /> },
      { index: true, element: <Navigate to="dashboard" replace /> },
    ],
  },
  {
    path: '/demo-recipient',
    element: <ThirdPartyLayout />,
    children: [
      { index: true, element: <ThirdPartyPortalPage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/app/dashboard" replace />,
  },
]);
