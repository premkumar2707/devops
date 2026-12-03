import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import LandingPage from './pages/LandingPage';
import OverviewPage from './pages/OverviewPage';
import LoginPage from './pages/LoginPage';
import StudentPortal from './pages/StudentPortal';
import ExamArena from './pages/ExamArena';
import FacultyPortal from './pages/FacultyPortal';
import AdminPortal from './pages/AdminPortal';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/overview" element={<OverviewPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/portal/student" element={<StudentPortal />} />
              <Route path="/exam/:examId" element={<ExamArena />} />
              <Route path="/portal/faculty" element={<FacultyPortal />} />
              <Route path="/portal/admin" element={<AdminPortal />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
