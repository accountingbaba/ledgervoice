import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { PublicShell } from './components/layout/PublicShell.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { PublicOnlyRoute } from './components/layout/PublicOnlyRoute.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { AdminRoute } from './components/layout/AdminRoute.jsx';

import { LoginPage } from './pages/LoginPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from './pages/ResetPasswordPage.jsx';
import { OnboardingPage } from './pages/OnboardingPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DraftWorkspacePage } from './pages/DraftWorkspacePage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { PerformanceLogPage } from './pages/PerformanceLogPage.jsx';
import { SettingsLayout } from './pages/SettingsLayout.jsx';
import { SettingsProfilePage } from './pages/SettingsProfilePage.jsx';
import { SettingsKeysPage } from './pages/SettingsKeysPage.jsx';
import { SettingsTopicsPage } from './pages/SettingsTopicsPage.jsx';
import { SettingsPromptsPage } from './pages/SettingsPromptsPage.jsx';
import { AdminLayout } from './pages/AdminLayout.jsx';
import { AdminUsersPage } from './pages/AdminUsersPage.jsx';
import { AdminPromptsPage } from './pages/AdminPromptsPage.jsx';
import { AdminSourcesPage } from './pages/AdminSourcesPage.jsx';
import { AdminComplianceRulesPage } from './pages/AdminComplianceRulesPage.jsx';
import { AdminDeadlinesPage } from './pages/AdminDeadlinesPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route
        element={
          <PublicOnlyRoute>
            <PublicShell />
          </PublicOnlyRoute>
        }
      >
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/drafts/:id" element={<DraftWorkspacePage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/performance" element={<PerformanceLogPage />} />
        <Route path="/settings" element={<SettingsLayout />}>
          <Route index element={<Navigate to="profile" replace />} />
          <Route path="profile" element={<SettingsProfilePage />} />
          <Route path="keys" element={<SettingsKeysPage />} />
          <Route path="topics" element={<SettingsTopicsPage />} />
          <Route path="prompts" element={<SettingsPromptsPage />} />
        </Route>
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<Navigate to="users" replace />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="prompts" element={<AdminPromptsPage />} />
          <Route path="sources" element={<AdminSourcesPage />} />
          <Route path="compliance-rules" element={<AdminComplianceRulesPage />} />
          <Route path="deadlines" element={<AdminDeadlinesPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
