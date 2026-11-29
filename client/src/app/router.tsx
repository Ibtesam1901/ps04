import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LandingPage } from '../pages/LandingPage';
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
import { useAuth } from './providers/AuthContext';

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF5E4]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2DDD0] border-b-[#1E3A2E]"></div>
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
    element: <LandingPage />,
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
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
