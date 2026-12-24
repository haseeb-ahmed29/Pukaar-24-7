import { useApp } from '../../context/AppContext.jsx';
import { useOffline } from '../../context/OfflineContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';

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
  } = useApp();
  const { isOnline, simulatedOffline, setSimulatedOffline, pendingCount } = useOffline();
  const { connected } = useSocket();

  return (
    <header
      className="bg-white border-bottom sticky-top d-flex align-items-center justify-content-between px-3 gap-2"
      style={{ height: 60, zIndex: 1050 }}
    >
      <div className="d-flex align-items-center gap-2">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm d-lg-none"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        >
          <i className="bi bi-list fs-5" />
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm d-none d-lg-inline-flex"
          aria-label="Collapse sidebar"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        >
          <i className="bi bi-layout-sidebar" />
        </button>
        <div className="d-flex align-items-center gap-2">
          <span
            className="rounded-2 d-inline-flex align-items-center justify-content-center bg-danger text-white"
            style={{ width: 34, height: 34 }}
          >
            <i className="bi bi-shield-fill-exclamation" />
          </span>
          <div className="lh-1">
            <div className="fw-bold text-dark" style={{ fontSize: '1.02rem' }}>
              Pukaar 24/7
            </div>
            <small className="text-secondary" style={{ fontSize: '0.7rem' }}>
              by Mehfooz · {portal === 'admin' ? 'Admin' : 'Citizen'}
            </small>
          </div>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
        <span
          className={`badge d-none d-md-inline-flex align-items-center gap-1 ${
            connected && isOnline
              ? 'bg-success-subtle text-success border border-success-subtle'
              : 'bg-warning-subtle text-dark border border-warning'
          }`}
        >
          <i className={`bi ${connected && isOnline ? 'bi-broadcast' : 'bi-arrow-repeat'}`} />
          {isOnline ? (connected ? 'Live' : 'Polling') : 'Offline'}
        </span>

        {role === 'citizen' && (
          <>
            <button
              type="button"
              className={`btn btn-sm ${simulatedOffline ? 'btn-warning' : 'btn-outline-secondary'}`}
              onClick={() => setSimulatedOffline((v) => !v)}
              title="Toggle simulated offline mode"
            >
              <i className={`bi ${simulatedOffline ? 'bi-wifi-off' : 'bi-wifi'} me-1`} />
              <span className="d-none d-md-inline">
                {simulatedOffline ? 'Offline Sim' : 'Online'}
              </span>
              {pendingCount > 0 && (
                <span className="badge bg-dark text-white ms-1">{pendingCount}</span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={() => setFakeCallActive(true)}
              title="Open discreet Escape Fake Call screen"
            >
              <i className="bi bi-telephone-inbound-fill me-1" />
              <span className="d-none d-lg-inline">Fake Call</span>
            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline-dark"
              onClick={() => setStealthActive(true)}
              title="Switch to discreet Calculator disguise"
            >
              <i className="bi bi-calculator me-1" />
              <span className="d-none d-lg-inline">Stealth</span>
            </button>
          </>
        )}

        {/* Quick Portal Switcher (/citizen <-> /admin) */}
        <div className="btn-group btn-group-sm d-none d-sm-inline-flex" role="group">
          <button
            type="button"
            className={`btn ${portal === 'citizen' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => navigatePortal('citizen')}
          >
            Citizen
          </button>
          <button
            type="button"
            className={`btn ${portal === 'admin' ? 'btn-danger' : 'btn-outline-danger'}`}
            onClick={() => navigatePortal('admin')}
          >
            Admin
          </button>
        </div>

        {authUser && (
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={logout}
            title={`Signed in as ${authUser.fullName} — Sign Out`}
          >
            <i className="bi bi-box-arrow-right me-1" />
            <span className="d-none d-xl-inline">Sign Out</span>
          </button>
        )}
      </div>
    </header>
  );
}
