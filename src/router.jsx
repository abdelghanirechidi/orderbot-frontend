import { createBrowserRouter, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminProtectedRoute from './components/AdminProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

// Lazy load pages
const HomePage = lazy(() => import('./pages/HomePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MenuPage = lazy(() => import('./pages/MenuPage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const DocumentationPage = lazy(() => import('./pages/DocumentationPage'));
const MessagingPage = lazy(() => import('./pages/MessagingPage'));
const MenuTVDisplay = lazy(() => import('./pages/MenuTVDisplay'));
const CookModePage = lazy(() => import('./pages/CookModePage'));
const MenuWebview = lazy(() => import('./pages/MenuWebview'));

// Admin pages
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminLogsPage = lazy(() => import('./pages/admin/AdminLogsPage'));
const AdminMessagingPage = lazy(() => import('./pages/admin/AdminMessagingPage'));
const AdminDocumentationPage = lazy(() => import('./pages/admin/AdminDocumentationPage'));

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <LoadingSpinner size="xl" />
  </div>
);

// Temporary debug component - shows URL before redirecting to home
const DebugCatchAll = () => {
  const url = window.location.href;
  const path = window.location.pathname;
  // Log for backend tracking and show visually for mobile debugging
  console.log('404 catch-all hit:', { url, path });
  // Auto-redirect after 5 seconds, but show URL for debugging
  setTimeout(() => { window.location.href = '/'; }, 5000);
  return (
    <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'sans-serif' }}>
      <h2 style={{ color: '#e74c3c' }}>Page non trouvée</h2>
      <p style={{ color: '#666', marginTop: '10px' }}>Redirection dans 5 secondes...</p>
      <div style={{ background: '#f5f5f5', padding: '15px', borderRadius: '8px', marginTop: '20px', wordBreak: 'break-all', fontSize: '12px', textAlign: 'left' }}>
        <strong>URL:</strong> {url}<br />
        <strong>Path:</strong> {path}
      </div>
    </div>
  );
};

const router = createBrowserRouter([
  // Home page (public landing page)
  {
    path: '/',
    element: (
      <Suspense fallback={<PageLoader />}>
        <HomePage />
      </Suspense>
    ),
  },

  // Restaurant login
  {
    path: '/login',
    element: (
      <Suspense fallback={<PageLoader />}>
        <LoginPage />
      </Suspense>
    ),
  },

  // Public Menu WebView (for WhatsApp orders)
  {
    path: '/menu/:restaurantId/webview',
    element: (
      <Suspense fallback={<PageLoader />}>
        <MenuWebview />
      </Suspense>
    ),
  },
  // Fallback: WhatsApp template URL buttons may strip /webview suffix
  {
    path: '/menu/:restaurantId',
    element: (
      <Suspense fallback={<PageLoader />}>
        <MenuWebview />
      </Suspense>
    ),
  },

  // Admin routes
  {
    path: '/admin/login',
    element: (
      <Suspense fallback={<PageLoader />}>
        <AdminLoginPage />
      </Suspense>
    ),
  },
  {
    path: '/admin',
    element: (
      <AdminProtectedRoute>
        <Suspense fallback={<PageLoader />}>
          <AdminDashboard />
        </Suspense>
      </AdminProtectedRoute>
    ),
  },
  {
    path: '/admin/documentation',
    element: (
      <AdminProtectedRoute>
        <Suspense fallback={<PageLoader />}>
          <AdminDocumentationPage />
        </Suspense>
      </AdminProtectedRoute>
    ),
  },
  {
    path: '/admin/dashboard',
    element: (
      <AdminProtectedRoute>
        <Suspense fallback={<PageLoader />}>
          <AdminDashboard />
        </Suspense>
      </AdminProtectedRoute>
    ),
  },
  {
    path: '/admin/logs',
    element: (
      <AdminProtectedRoute>
        <Suspense fallback={<PageLoader />}>
          <AdminLogsPage />
        </Suspense>
      </AdminProtectedRoute>
    ),
  },
  {
    path: '/admin/messaging',
    element: (
      <AdminProtectedRoute>
        <Suspense fallback={<PageLoader />}>
          <AdminMessagingPage />
        </Suspense>
      </AdminProtectedRoute>
    ),
  },

  // Menu TV Display (fullscreen, no layout)
  {
    path: '/menu-tv',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<PageLoader />}>
          <MenuTVDisplay />
        </Suspense>
      </ProtectedRoute>
    ),
  },

  // Cook Mode (fullscreen, no layout)
  {
    path: '/cook-mode',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<PageLoader />}>
          <CookModePage />
        </Suspense>
      </ProtectedRoute>
    ),
  },

  // Restaurant dashboard routes (protected)
  {
    path: '/app',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/app/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: (
          <Suspense fallback={<PageLoader />}>
            <DashboardPage />
          </Suspense>
        ),
      },
      {
        path: 'menu',
        element: (
          <Suspense fallback={<PageLoader />}>
            <MenuPage />
          </Suspense>
        ),
      },
      {
        path: 'stats',
        element: (
          <Suspense fallback={<PageLoader />}>
            <StatsPage />
          </Suspense>
        ),
      },
      {
        path: 'settings',
        element: (
          <Suspense fallback={<PageLoader />}>
            <SettingsPage />
          </Suspense>
        ),
      },
      {
        path: 'profile',
        element: (
          <Suspense fallback={<PageLoader />}>
            <ProfilePage />
          </Suspense>
        ),
      },
      {
        path: 'messaging',
        element: (
          <Suspense fallback={<PageLoader />}>
            <MessagingPage />
          </Suspense>
        ),
      },
    ],
  },

  // Legacy routes - redirect to new paths
  {
    path: '/dashboard',
    element: <Navigate to="/app/dashboard" replace />,
  },
  {
    path: '/menu',
    element: <Navigate to="/app/menu" replace />,
  },
  {
    path: '/stats',
    element: <Navigate to="/app/stats" replace />,
  },
  {
    path: '/settings',
    element: <Navigate to="/app/settings" replace />,
  },
  {
    path: '/profile',
    element: <Navigate to="/app/profile" replace />,
  },

  // Catch all - temporary debug then redirect
  {
    path: '*',
    element: <DebugCatchAll />,
  },
]);

export default router;
