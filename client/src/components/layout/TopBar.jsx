import { useApp } from '../../context/AppContext.jsx';
import { useOffline } from '../../context/OfflineContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import BrandLogo from './BrandLogo.jsx';

export default function TopBar() {
  const {
    portal,
    role,
    navigatePortal,
    authUser,
    logout,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    setStealthActive,
    setFakeCallActive,
    theme,
    toggleTheme,
  } = useApp();
  const { isOnline, simulatedOffline, setSimulatedOffline, pendingCount } = useOffline();
  const { connected } = useSocket();

  return (
    <header
      className="pkr-surface border-bottom sticky-top d-flex align-items-center justify-content-between px-3 gap-2"
      style={{ height: 60, zIndex: 1050 }}
    >
      <div className="d-flex align-items-center gap-2 min-w-0">
        <button
          type="button"
          className="btn btn-outline-secondary topbar-control px-2 d-lg-none"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        >
          <i className="bi bi-list fs-5" />
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary topbar-control px-2 d-none d-lg-inline-flex"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        >
          <i className={`bi ${sidebarCollapsed ? 'bi-layout-sidebar-inset' : 'bi-layout-sidebar'}`} />
        </button>
        <div className="d-flex align-items-center gap-2 min-w-0">
          <BrandLogo size={34} />
          <div className="lh-1 text-truncate">
            <div className="fw-bold" style={{ fontSize: '1rem' }}>
              Pukaar 24/7
            </div>
            <small className="text-body-secondary" style={{ fontSize: '0.72rem' }}>
              by Mehfooz · {portal === 'admin' ? 'Command Center' : 'Citizen'}
            </small>
          </div>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 flex-nowrap">
        <span
          className={`badge topbar-control px-2 d-none d-md-inline-flex gap-1 ${
            connected && isOnline
              ? 'bg-success-subtle text-success border border-success-subtle'
              : isOnline
              ? 'bg-primary-subtle text-primary border border-primary-subtle'
              : 'bg-warning-subtle text-dark border border-warning'
          }`}
        >
          <i className={`bi ${connected && isOnline ? 'bi-broadcast' : 'bi-arrow-repeat'}`} />
          {isOnline ? (connected ? 'Live' : 'Sync') : 'Offline'}
        </span>

        {/* Light / Dark Mode Toggle */}
        <button
          type="button"
          className="btn btn-outline-secondary topbar-control px-2"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          aria-label="Toggle Light or Dark mode"
        >
          <i className={`bi ${theme === 'light' ? 'bi-moon-stars-fill' : 'bi-sun-fill text-warning'}`} />
          <span className="d-none d-xl-inline ms-1">
            {theme === 'light' ? 'Dark' : 'Light'}
          </span>
        </button>

        {role === 'citizen' && (
          <>
            <button
              type="button"
              className={`btn topbar-control px-2 ${simulatedOffline ? 'btn-warning' : 'btn-outline-secondary'}`}
              onClick={() => setSimulatedOffline((v) => !v)}
              title="Toggle simulated offline mode"
            >
              <i className={`bi ${simulatedOffline ? 'bi-wifi-off' : 'bi-wifi'}`} />
              <span className="d-none d-md-inline ms-1">
                {simulatedOffline ? 'Offline Sim' : 'Online'}
              </span>
              {pendingCount > 0 && (
                <span className="badge bg-dark text-white ms-1">{pendingCount}</span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-outline-primary topbar-control px-2"
              onClick={() => setFakeCallActive(true)}
              title="Open discreet Escape Fake Call screen"
            >
              <i className="bi bi-telephone-inbound-fill" />
              <span className="d-none d-lg-inline ms-1">Fake Call</span>
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary topbar-control px-2"
              onClick={() => setStealthActive(true)}
              title="Switch to discreet Calculator disguise"
            >
              <i className="bi bi-calculator" />
              <span className="d-none d-lg-inline ms-1">Stealth</span>
            </button>
          </>
        )}

        {/* Flush Uniform Portal Switcher (/citizen <-> /admin) */}
        <div className="btn-group topbar-switcher" role="group" aria-label="Portal switcher">
          <button
            type="button"
            className={`btn px-3 ${portal === 'citizen' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => navigatePortal('citizen')}
          >
            Citizen
          </button>
          <button
            type="button"
            className={`btn px-3 ${portal === 'admin' ? 'btn-danger' : 'btn-outline-danger'}`}
            onClick={() => navigatePortal('admin')}
          >
            Admin
          </button>
        </div>

        {authUser && (
          <button
            type="button"
            className="btn btn-outline-secondary topbar-control px-2"
            onClick={logout}
            title={`Signed in as ${authUser.fullName} — Sign Out`}
          >
            <i className="bi bi-box-arrow-right" />
            <span className="d-none d-xl-inline ms-1">Sign Out</span>
          </button>
        )}
      </div>
    </header>
  );
}
