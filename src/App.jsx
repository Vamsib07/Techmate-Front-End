import './App.css'
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import VisualEditAgent from '@/lib/VisualEditAgent'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentCancel from './pages/PaymentCancel';
import PaymentCheckout from './pages/PaymentCheckout';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { SocketProvider } from '@/lib/SocketContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import { createPageUrl, getUserIdentifierFromStorage } from '@/utils';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;
const PUBLIC_PAGES = new Set([
  mainPageKey,
  'Home',
  'HelperLogin',
  'HelperSignup',
  'UserLogin',
  'UserSignup',
  'ForgotPassword',  // allow password reset without auth
  'VerifyAccount',   // allow account verification without auth
  'HelperDiscovery', // allow visitors to browse helpers
  'HelperProfile',   // allow visitors to view helper details
  'RequestHelp',     // allow visitors to start a help request flow
  'CustomHelp',      // allow AI chat entry without auth (renamed from AIChatbot)
  'VideoCall',       // allow video calls (auth handled internally)
]);
const CUSTOMER_ONLY_PAGES = new Set([
  'UserDashboard',
  'Session',
  'SessionDetail',
  'Inbox',
]);

const getPageRole = (path) => {
  if (!path) return 'any';
  if (path.startsWith('Helper')) return 'helper';
  if (path.startsWith('User') || CUSTOMER_ONLY_PAGES.has(path)) return 'customer';
  return 'any';
};

const LoadingScreen = () => (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
  </div>
);

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const ProtectedRoute = ({ children, requiredRole = 'any' }) => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated, role } = useAuth();
  const location = useLocation();
  const hasLocalToken = typeof window !== 'undefined' && !!localStorage.getItem('token');
  const localRole = typeof window !== 'undefined'
    ? (localStorage.getItem('role')
      || (localStorage.getItem('helper_email') ? 'helper' : null)
      || (getUserIdentifierFromStorage() ? 'customer' : null))
    : null;
  const userRole = role || localRole;
  const isLoggedIn = isAuthenticated || hasLocalToken;

  if (isLoadingPublicSettings || isLoadingAuth) {
    return <LoadingScreen />;
  }

  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  if (!isLoggedIn) {
    return <Navigate to={createPageUrl('UserLogin')} replace state={{ from: location.pathname }} />;
  }

  if (requiredRole !== 'any' && userRole && userRole !== requiredRole) {
    const fallback = requiredRole === 'helper'
      ? createPageUrl('HelperDashboard')
      : createPageUrl('UserDashboard');
    // Redirect logged-in users to their own home if they hit the other role's routes
    const destination = userRole === 'helper'
      ? createPageUrl('HelperDashboard')
      : createPageUrl('UserDashboard');
    return <Navigate to={destination || fallback} replace />;
  }

  return children;
};

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, isAuthenticated } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return <LoadingScreen />;
  }

  const renderPageWithLayout = (path, PageComponent) => {
    const pageRole = getPageRole(path);
    const pageElement = (
      <LayoutWrapper currentPageName={path}>
        <PageComponent />
      </LayoutWrapper>
    );

    if (PUBLIC_PAGES.has(path)) {
      return pageElement;
    }

    return (
      <ProtectedRoute requiredRole={pageRole}>
        {pageElement}
      </ProtectedRoute>
    );
  };

  // Determine where the root "/" should land:
  // - Visitors (no session) go to HelperDiscovery directly
  // - Authenticated users keep the configured main page (Home)
  const hasLocalToken = typeof window !== 'undefined' && !!localStorage.getItem('token');
  const hasLocalSession = typeof window !== 'undefined' && (
    hasLocalToken ||
    !!localStorage.getItem('helper_email') ||
    !!getUserIdentifierFromStorage()
  );
  const isVisitor = !isAuthenticated && !hasLocalSession;
  const rootElement = isVisitor
    ? <Navigate to={createPageUrl('HelperDiscovery')} replace />
    : renderPageWithLayout(mainPageKey, MainPage);

  // Render the main app
  return (
    <Routes>
      <Route
        path="/"
        element={rootElement}
      />
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={renderPageWithLayout(path, Page)}
        />
      ))}
      {/* Backwards compatibility: redirect old /AIChatbot URL to new /CustomHelp */}
      <Route
        path="/AIChatbot"
        element={<Navigate to={createPageUrl('CustomHelp')} replace />}
      />
      <Route path="/payment-success" element={<PaymentSuccess />} />
      <Route path="/payment-cancel" element={<PaymentCancel />} />
      <Route path="/PaymentCheckout" element={<PaymentCheckout />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <SocketProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <NavigationTracker />
          <AuthenticatedApp />
        </Router>
        {/* Shadcn UI toast system (if used via useToast) */}
        <Toaster />
        {/* Sonner toast system used via `toast` from "sonner" */}
        <SonnerToaster />
        <VisualEditAgent />
      </QueryClientProvider>
      </SocketProvider>
    </AuthProvider>
  )
}

export default App
