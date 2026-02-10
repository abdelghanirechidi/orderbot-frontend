import { createBrowserRouter, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import MainLayout from './components/layout/MainLayout';
import AdminLayout from './components/layout/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminProtectedRoute from './components/AdminProtectedRoute';
import VoiceCallProvider from './components/providers/VoiceCallProvider';
import AdminVoiceCallProvider from './components/providers/AdminVoiceCallProvider';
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
const NearbyPage = lazy(() => import('./pages/NearbyPage'));

// Admin pages
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage'));
const AdminRestaurantsPage = lazy(() => import('./pages/admin/AdminRestaurantsPage'));
const AdminSubscriptionsPage = lazy(() => import('./pages/admin/AdminSubscriptionsPage'));
const AdminMessagingPage = lazy(() => import('./pages/admin/AdminMessagingPage'));
const AdminAdminsPage = lazy(() => import('./pages/admin/AdminAdminsPage'));
const AdminSystemPage = lazy(() => import('./pages/admin/AdminSystemPage'));
const AdminLogsPage = lazy(() => import('./pages/admin/AdminLogsPage'));
const AdminDocumentationPage = lazy(() => import('./pages/admin/AdminDocumentationPage'));

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <LoadingSpinner size="xl" />
  </div>
);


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
  // Format 1: CTA fallback URL with query params - /menu/{restaurantId}/webview?phone=xxx
  {
    path: '/menu/:restaurantId/webview',
    element: (
      <Suspense fallback={<PageLoader />}>
        <MenuWebview />
      </Suspense>
    ),
  },
  // Format 2: WhatsApp appends param to end - /menu/{literal {{1}}}/{suffix with param}
  // e.g. /menu/%7B%7B1%7D%7D/webview33749493584_restaurantId
  {
    path: '/menu/:_placeholder/:suffix',
    element: (
      <Suspense fallback={<PageLoader />}>
        <MenuWebview />
      </Suspense>
    ),
  },
  // Format 3: Future correct template - /menu/webview/{combinedParam}
  {
    path: '/menu/webview/:combinedParam',
    element: (
      <Suspense fallback={<PageLoader />}>
        <MenuWebview />
      </Suspense>
    ),
  },
  // Format 4: Simple fallback - /menu/{combinedParam}
  {
    path: '/menu/:restaurantId',
    element: (
      <Suspense fallback={<PageLoader />}>
        <MenuWebview />
      </Suspense>
    ),
  },

  // Public Nearby Restaurants Map
  {
    path: '/nearby',
    element: (
      <Suspense fallback={<PageLoader />}>
        <NearbyPage />
      </Suspense>
    ),
  },

  // Admin login (public, no protection)
  {
    path: '/admin/login',
    element: (
      <Suspense fallback={<PageLoader />}>
        <AdminLoginPage />
      </Suspense>
    ),
  },

  // Admin routes (protected, with global voice call support)
  {
    path: '/admin',
    element: (
      <AdminProtectedRoute>
        <AdminVoiceCallProvider />
      </AdminProtectedRoute>
    ),
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/admin/dashboard" replace />,
          },
          {
            path: 'dashboard',
            element: <Suspense fallback={<PageLoader />}><AdminOverviewPage /></Suspense>,
          },
          {
            path: 'restaurants',
            element: <Suspense fallback={<PageLoader />}><AdminRestaurantsPage /></Suspense>,
          },
          {
            path: 'subscriptions',
            element: <Suspense fallback={<PageLoader />}><AdminSubscriptionsPage /></Suspense>,
          },
          {
            path: 'messaging',
            element: <Suspense fallback={<PageLoader />}><AdminMessagingPage /></Suspense>,
          },
          {
            path: 'admins',
            element: <Suspense fallback={<PageLoader />}><AdminAdminsPage /></Suspense>,
          },
          {
            path: 'system',
            element: <Suspense fallback={<PageLoader />}><AdminSystemPage /></Suspense>,
          },
          {
            path: 'logs',
            element: <Suspense fallback={<PageLoader />}><AdminLogsPage /></Suspense>,
          },
          {
            path: 'docs',
            element: <Suspense fallback={<PageLoader />}><AdminDocumentationPage /></Suspense>,
          },
        ],
      },
    ],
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

  // Restaurant dashboard routes (protected, with global voice call support)
  {
    path: '/app',
    element: (
      <ProtectedRoute>
        <VoiceCallProvider>
          <MainLayout />
        </VoiceCallProvider>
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

  // Catch all - redirect to home
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

export default router;
