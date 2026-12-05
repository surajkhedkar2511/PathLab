import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { ToastProvider } from './components/Toast'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Seo from './components/Seo'

const HomePage = lazy(() => import('./pages/HomePage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const TestsPage = lazy(() => import('./pages/TestsPage'))
const BookingPage = lazy(() => import('./pages/BookingPage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const PatientDashboard = lazy(() => import('./pages/PatientDashboard'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminSettingsPage = lazy(() => import('./pages/AdminSettingsPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

export default function App() {
  return <ToastProvider><Seo /><Suspense fallback={<div className="page-loading"><span className="spinner" />Loading PathoCare…</div>}><Routes>
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="tests" element={<TestsPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="login" element={<AuthPage />} />
      <Route path="register" element={<AuthPage register />} />
      <Route element={<ProtectedRoute role="patient" />}>
        <Route path="book" element={<BookingPage />} />
        <Route path="dashboard" element={<PatientDashboard />} />
      </Route>
      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="admin" element={<AdminDashboard />} />
        <Route path="admin/settings" element={<AdminSettingsPage />} />
      </Route>
      <Route path="404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes></Suspense></ToastProvider>
}
