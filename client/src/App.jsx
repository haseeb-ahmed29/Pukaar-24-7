import { AppProvider, useApp } from './context/AppContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { OfflineProvider } from './context/OfflineContext.jsx';
import { GeoProvider } from './context/GeoContext.jsx';
import TopBar from './components/layout/TopBar.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import StealthOverlay from './components/citizen/StealthOverlay.jsx';
import FakeCallOverlay from './components/citizen/FakeCallOverlay.jsx';
import AuthPortalPage from './pages/AuthPortalPage.jsx';
import CitizenHomePage from './pages/CitizenHomePage.jsx';
import ActiveSosPage from './pages/ActiveSosPage.jsx';
import SafeWalkPage from './pages/SafeWalkPage.jsx';
import SafetyMapPage from './pages/SafetyMapPage.jsx';
import IceCardPage from './pages/IceCardPage.jsx';
import ResponderDashboardPage from './pages/ResponderDashboardPage.jsx';

function ToastStack() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;
  return (
    <div
      className="position-fixed start-50 translate-middle-x d-flex flex-column gap-2 px-3 w-100"
      style={{ top: 72, zIndex: 1090, maxWidth: 480, pointerEvents: 'none' }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`alert alert-${t.variant} alert-dismissible shadow-sm border py-2 px-3 mb-0 small fw-semibold pkr-animate-in d-flex align-items-center justify-content-between gap-2`}
          role="status"
          style={{ pointerEvents: 'auto' }}
        >
          <span>{t.message}</span>
          <button
            type="button"
            className="btn-close position-static p-1"
            aria-label="Close notification"
            onClick={() => dismissToast(t.id)}
          />
        </div>
      ))}
    </div>
  );
}

function AppShell() {
  const { portal, token, authUser, page, stealthActive, fakeCallActive } = useApp();

  const isAuthorizedForPortal =
    Boolean(token && authUser) &&
    (portal === 'admin'
      ? authUser.role === 'admin' || authUser.role === 'responder'
      : authUser.role === 'citizen');

  if (!isAuthorizedForPortal) {
    return (
      <>
        <AuthPortalPage />
        <ToastStack />
      </>
    );
  }

  const renderPage = () => {
    if (portal === 'admin') {
      return page === 'map' ? <SafetyMapPage /> : <ResponderDashboardPage />;
    }
    switch (page) {
      case 'home':
        return <CitizenHomePage />;
      case 'active-sos':
        return <ActiveSosPage />;
      case 'safewalk':
        return <SafeWalkPage />;
      case 'map':
        return <SafetyMapPage />;
      case 'ice':
        return <IceCardPage />;
      default:
        return <CitizenHomePage />;
    }
  };

  return (
    <div className="app-shell">
      <TopBar />
      <div className="app-body">
        <Sidebar />
        <main className="app-main">{renderPage()}</main>
      </div>
      {stealthActive && <StealthOverlay />}
      {fakeCallActive && <FakeCallOverlay />}
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <GeoProvider>
        <OfflineProvider>
          <SocketProvider>
            <AppShell />
          </SocketProvider>
        </OfflineProvider>
      </GeoProvider>
    </AppProvider>
  );
}
