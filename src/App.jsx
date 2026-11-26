import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Layout from './pages/Layout';
import ErrorBoundary from './components/ErrorBoundary';

// Direct import for public Landing page for instantaneous first-paint
import Landing from './pages/Landing';

// Code-split route components for performance
const Login = lazy(() => import('./pages/Login'));
const RegisterClinic = lazy(() => import('./pages/RegisterClinic'));
const Forbidden = lazy(() => import('./pages/Forbidden'));

// Protected Clinic Dashboard pages (code-split)
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Calendar = lazy(() => import('./pages/Calendar'));
const CallLog = lazy(() => import('./pages/CallLog'));
const Patients = lazy(() => import('./pages/Patients'));
const DoctorManager = lazy(() => import('./pages/DoctorManager'));
const ClinicLeads = lazy(() => import('./pages/ClinicLeads'));
const Analytics = lazy(() => import('./pages/Analytics'));
const ClinicSettings = lazy(() => import('./pages/ClinicSettings'));
const AiReceptionist = lazy(() => import('./pages/AiReceptionist'));
const Billing = lazy(() => import('./pages/Billing'));

// Protected Platform Admin pages (code-split)
const PlatformLayout = lazy(() => import('./pages/platform/PlatformLayout'));
const PlatformClinics = lazy(() => import('./pages/platform/PlatformClinics'));
const PlatformLeads = lazy(() => import('./pages/platform/PlatformLeads'));

function RouteLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-8" role="status" aria-label="Loading page">
      <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold uppercase tracking-wider">Loading MediBot...</span>
      </div>
    </div>
  );
}

function RequireAuth({ children }) {
  const { isLoggedIn, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-400">
        Checking your session...
      </div>
    );
  }
  if (!isLoggedIn) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

/**
 * Ensures clinic dashboard routes are only accessible to authenticated clinic users
 * (clinic_owner, clinic_staff, receptionist).
 * If a platform_admin attempts to visit /app, redirect to /admin/clinics.
 */
function RequireClinicUser({ children }) {
  const { user } = useAuth();

  if (user?.role === 'platform_admin') {
    return <Navigate to="/admin/clinics" replace />;
  }

  return children;
}

/**
 * Protects platform admin routes.
 * Strictly verifies user.role === 'platform_admin'.
 * Blocks clinic users with a 403 Forbidden state.
 */
function RequirePlatformAdmin({ children }) {
  const { user } = useAuth();

  if (!user || user.role !== 'platform_admin') {
    return <Navigate to="/403" replace />;
  }

  return children;
}

function useTheme() {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('medibot-theme') === 'dark');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('medibot-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);
  return [darkMode, setDarkMode];
}

function AppRoutes() {
  const [darkMode, setDarkMode] = useTheme();

  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<RegisterClinic />} />
        <Route path="/onboard" element={<RegisterClinic />} />
        <Route path="/403" element={<Forbidden />} />

        {/* Platform Admin Interface */}
        <Route path="/admin" element={<Navigate to="/admin/clinics" replace />} />
        <Route
          path="/admin/clinics"
          element={
            <RequireAuth>
              <RequirePlatformAdmin>
                <PlatformLayout title="Registered Clinics" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <PlatformClinics />
                </PlatformLayout>
              </RequirePlatformAdmin>
            </RequireAuth>
          }
        />
        <Route
          path="/admin/leads"
          element={
            <RequireAuth>
              <RequirePlatformAdmin>
                <PlatformLayout title="Platform Marketing Leads" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <PlatformLeads />
                </PlatformLayout>
              </RequirePlatformAdmin>
            </RequireAuth>
          }
        />

        {/* Clinic Dashboard Interface */}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Appointments Dashboard" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <Dashboard />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/calendar"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Calendar Schedule" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <Calendar />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/calls"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Voice Call History" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <CallLog />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/patients"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Patients Directory" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <Patients />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/doctors"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Doctor Management" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <DoctorManager />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/leads"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Clinic Patient Leads" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <ClinicLeads />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/analytics"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Analytics & Reports" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <Analytics />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/ai-receptionist"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="AI Receptionist Simulator" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <AiReceptionist />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/billing"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Billing & Usage" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <Billing />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />
        <Route
          path="/app/settings"
          element={
            <RequireAuth>
              <RequireClinicUser>
                <Layout title="Clinic Settings" darkMode={darkMode} setDarkMode={setDarkMode}>
                  <ClinicSettings />
                </Layout>
              </RequireClinicUser>
            </RequireAuth>
          }
        />

        {/* Wildcard Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
