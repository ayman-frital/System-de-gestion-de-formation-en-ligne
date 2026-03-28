import React from 'react';
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Home from './pages/Home.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetails from './pages/CourseDetails.jsx';
import CategoryPage from './pages/CategoryPage.jsx';
import SubcategoryPage from './pages/SubcategoryPage.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ContactUs from './pages/ContactUs.jsx';
import LearningCourse from './pages/LearningCourse.jsx';
import CourseDiscussion from './pages/CourseDiscussion.jsx';
import QuizPage from './pages/QuizPage.jsx';
import CertificatePage from './pages/CertificatePage.jsx';
import StudentDashboard from './dashboards/StudentDashboard.jsx';
import InstructorDashboard from './dashboards/InstructorDashboard.jsx';
import AdminDashboard from './dashboards/AdminDashboard.jsx';
import AdminCategories from './dashboards/AdminCategories.jsx';
import AdminUsers from './dashboards/AdminUsers.jsx';
import AdminRevenue from './dashboards/AdminRevenue.jsx';
import AdminMessages from './dashboards/AdminMessages.jsx';
import NotFound from './pages/NotFound.jsx';
import ProfileView from './pages/ProfileView.jsx';
import ProfileEdit from './pages/ProfileEdit.jsx';
import Messages from './pages/Messages.jsx';
import VerifyCertificatePage from './pages/VerifyCertificatePage.jsx';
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

function RedirectCategoryToCategories() {
  const { slug } = useParams();
  return <Navigate to={slug ? `/categories/${slug}` : '/courses'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/categories/:categorySlug" element={<CategoryPage />} />
        <Route path="/categories/:categorySlug/:subcategorySlug" element={<SubcategoryPage />} />
        {/* Redirect legacy /category/:slug to /categories/:slug */}
        <Route path="/category/:slug" element={<RedirectCategoryToCategories />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:id" element={<CourseDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/contact-us" element={<ContactUs />} />
        <Route path="/verify/certificate/:certificateId" element={<VerifyCertificatePage />} />
        <Route
          path="/profile"
          element={
            <RoleProtectedRoute>
              <ProfileView />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/profile/edit"
          element={
            <RoleProtectedRoute>
              <ProfileEdit />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <RoleProtectedRoute roles={['student']}>
              <Messages />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/messages/:peerId"
          element={
            <RoleProtectedRoute roles={['student']}>
              <Messages />
            </RoleProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path="/learning/:courseId/discussion/:threadId"
        element={
          <RoleProtectedRoute>
            <MainLayout>
              <CourseDiscussion />
            </MainLayout>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/learning/:courseId/discussion"
        element={
          <RoleProtectedRoute>
            <MainLayout>
              <CourseDiscussion />
            </MainLayout>
          </RoleProtectedRoute>
        }
      />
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
        path="/learning/:courseId/certificate"
        element={
          <RoleProtectedRoute>
            <MainLayout>
              <CertificatePage />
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
          path="instructor/*"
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
        <Route
          path="admin/categories"
          element={
            <RoleProtectedRoute roles={['admin']}>
              <AdminCategories />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="admin/users"
          element={
            <RoleProtectedRoute roles={['admin']}>
              <AdminUsers />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="admin/revenue"
          element={
            <RoleProtectedRoute roles={['admin']}>
              <AdminRevenue />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="admin/messages"
          element={
            <RoleProtectedRoute roles={['admin']}>
              <AdminMessages />
            </RoleProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

