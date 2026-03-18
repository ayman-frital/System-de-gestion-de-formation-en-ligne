import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Home from './pages/Home.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetails from './pages/CourseDetails.jsx';
import CategoryPage from './pages/CategoryPage.jsx';
import SubcategoryPage from './pages/SubcategoryPage.jsx';
import Category from './pages/Category.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import LearningCourse from './pages/LearningCourse.jsx';
import QuizPage from './pages/QuizPage.jsx';
import StudentDashboard from './dashboards/StudentDashboard.jsx';
import InstructorDashboard from './dashboards/InstructorDashboard.jsx';
import AdminDashboard from './dashboards/AdminDashboard.jsx';
import NotFound from './pages/NotFound.jsx';
import { useAuth } from './context/AuthContext.jsx';

function RoleProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  const location = useLocation();

  // Not authenticated -> go to login, preserve intended destination
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  // If roles are provided, ensure the current user has one of them
  if (Array.isArray(roles) && roles.length > 0) {
    const userRole = user.role;
    if (!userRole || !roles.includes(userRole)) {
      // Authenticated but not authorized -> safe redirect
      return <Navigate to="/" replace />;
    }
  }

  return children;
}

function DashboardIndexRedirect() {
  const { user } = useAuth();
  const role = user?.role || 'student';
  const to = role === 'admin' ? '/dashboard/admin' : role === 'instructor' ? '/dashboard/instructor' : '/dashboard/student';
  return <Navigate to={to} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/categories/:categorySlug" element={<CategoryPage />} />
        <Route path="/categories/:categorySlug/:subcategorySlug" element={<SubcategoryPage />} />
        {/* Back-compat (old param name + old UI) */}
        <Route path="/category/:slug" element={<Category />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:id" element={<CourseDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path="/learning/:courseId"
        element={
          <RoleProtectedRoute>
            <MainLayout>
              <LearningCourse />
            </MainLayout>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/learning/:courseId/quiz"
        element={
          <RoleProtectedRoute>
            <MainLayout>
              <QuizPage />
            </MainLayout>
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <RoleProtectedRoute>
            <DashboardLayout />
          </RoleProtectedRoute>
        }
      >
        <Route index element={<DashboardIndexRedirect />} />
        <Route
          path="student"
          element={
            <RoleProtectedRoute roles={['student']}>
              <StudentDashboard />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="instructor"
          element={
            <RoleProtectedRoute roles={['instructor']}>
              <InstructorDashboard />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <RoleProtectedRoute roles={['admin']}>
              <AdminDashboard />
            </RoleProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

