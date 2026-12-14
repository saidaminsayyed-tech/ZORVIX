import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  GoogleCallbackPage,
} from './pages/auth/AuthPages';
import { DashboardPage } from './pages/student/DashboardPage';
import { DiscoverTalentPage } from './pages/student/DiscoverTalentPage';
import { CareersPage } from './pages/student/CareersPage';
import { LessonsPage } from './pages/student/LessonsPage';
import { TestsPage } from './pages/student/TestsPage';
import { ChatAndMentorPage } from './pages/student/ChatAndMentorPage';
import { VoiceInterviewPage } from './pages/student/VoiceInterviewPage';
import { ProjectsPage, PublicProjectPage } from './pages/student/ProjectsPage';
import { ChallengesPage, SkillBattlePage } from './pages/student/ChallengesAndBattlePage';
import {
  SkillUniversePage,
  MyProgressPage,
  RoadmapPage,
} from './pages/student/SkillUniverseProgressRoadmap';
import { SettingsPage } from './pages/student/SettingsPage';
import {
  AdminOverviewPage,
  AdminUsersPage,
  AdminContentPage,
  AdminLogsPage,
} from './pages/admin/AdminPages';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
              <Route path="/portfolio/:slug" element={<PublicProjectPage />} />

              {/* Student Dashboard Routes */}
              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/interests" element={<Navigate to="/dashboard" replace />} />
                <Route path="/onboarding" element={<Navigate to="/dashboard" replace />} />
                <Route path="/discover" element={<DiscoverTalentPage />} />
                <Route path="/careers" element={<CareersPage />} />
                <Route path="/lessons" element={<LessonsPage />} />
                <Route path="/roadmap" element={<RoadmapPage />} />
                <Route path="/tests" element={<TestsPage />} />
                <Route path="/mentor" element={<ChatAndMentorPage mode="mentor" />} />
                <Route path="/chat" element={<ChatAndMentorPage mode="chat" />} />
                <Route path="/voice-interview" element={<VoiceInterviewPage />} />
                <Route path="/challenges" element={<ChallengesPage />} />
                <Route path="/skill-battle" element={<SkillBattlePage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/skill-universe" element={<SkillUniversePage />} />
                <Route path="/progress" element={<MyProgressPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              {/* Super Admin Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="ADMIN">
                    <DashboardLayout isAdmin />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="content" element={<AdminContentPage />} />
                <Route path="logs" element={<AdminLogsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
