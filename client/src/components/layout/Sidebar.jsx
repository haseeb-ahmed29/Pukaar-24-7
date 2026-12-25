import { useApp } from '../../context/AppContext.jsx';

const CITIZEN_LINKS = [
  { id: 'home', label: 'Emergency SOS', icon: 'bi-exclamation-octagon-fill' },
  { id: 'active-sos', label: 'Live Shield', icon: 'bi-shield-shaded' },
  { id: 'safewalk', label: 'Safe Walk Timer', icon: 'bi-clock-history' },
  { id: 'map', label: 'Hazards & Havens', icon: 'bi-geo-alt-fill' },
  { id: 'ice', label: 'ICE & Offline SMS', icon: 'bi-person-vcard-fill' },
];

const RESPONDER_LINKS = [
  { id: 'responder', label: 'Triage Queue', icon: 'bi-speedometer2' },
  { id: 'map', label: 'Karachi Live Map', icon: 'bi-map-fill' },
];

export default function Sidebar() {
  const {
    role,
    authUser,
    page,
    setPage,
    sidebarCollapsed,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    activeIncident,
    health,
  } = useApp();

  const links = role === 'responder' ? RESPONDER_LINKS : CITIZEN_LINKS;

  const handleSelect = (id) => {
    setPage(id);
    setMobileSidebarOpen(false);
  };

  return (
    <>
      {mobileSidebarOpen && (
        <div
          className="sidebar-backdrop d-lg-none"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}
      <aside
        className={`app-sidebar d-flex flex-column justify-content-between ${
          sidebarCollapsed ? 'collapsed' : ''
        } ${mobileSidebarOpen ? 'mobile-open' : ''}`}
      >
        <div>
          {authUser && (
            <div className="pkr-surface-alt px-2 py-2 mb-3 border rounded-3 small">
              <div className="fw-bold text-truncate">{authUser.fullName}</div>
              <div className="text-body-secondary text-truncate" style={{ fontSize: '0.75rem' }}>
                {authUser.callSign ? `Unit ${authUser.callSign} · ` : ''}
                {authUser.email}
              </div>
            </div>
          )}

          <div className="px-2 mb-1 text-uppercase text-body-secondary fw-bold" style={{ fontSize: '0.68rem', letterSpacing: '0.05em' }}>
            {role === 'responder' ? 'Dispatch Navigation' : 'Citizen Safety'}
          </div>

          <nav className="nav flex-column gap-1">
            {links.map((item) => {
              const isActive = page === item.id;
              const showDot =
                item.id === 'active-sos' &&
                activeIncident &&
                ['active', 'dispatched', 'en_route', 'arrived'].includes(activeIncident.status);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-link btn btn-link text-decoration-none text-start ${
                    isActive ? 'active' : ''
                  }`}
                  onClick={() => handleSelect(item.id)}
                  title={item.label}
                >
                  <i className={`bi ${item.icon} fs-6 flex-shrink-0`} />
                  <span className="flex-grow-1 text-truncate">{item.label}</span>
                  {showDot && <span className="badge bg-danger rounded-pill">LIVE</span>}
                </button>
              );
            })}
          </nav>

          {role === 'responder' && (
            <div className="mt-4 px-2">
              <div className="text-uppercase text-body-secondary fw-bold mb-2" style={{ fontSize: '0.68rem', letterSpacing: '0.05em' }}>
                Emergency Lines
              </div>
              <div className="pkr-surface-alt border rounded-3 p-2 small d-flex flex-column gap-1">
                <div className="d-flex justify-content-between">
                  <span className="text-body-secondary">Police</span>
                  <span className="fw-bold">15</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-body-secondary">Rescue</span>
                  <span className="fw-bold">1122</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-body-secondary">Edhi</span>
                  <span className="fw-bold">115</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-body-secondary">Fire</span>
                  <span className="fw-bold">16</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="border-top pt-2 px-2 pb-1 small text-body-secondary">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <span>Database</span>
            <span
              className={`badge ${
                health?.dbMode === 'mongo' ? 'bg-success' : 'bg-warning text-dark'
              }`}
            >
              {health?.dbMode === 'mongo' ? 'Atlas Live' : 'Memory Fallback'}
            </span>
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <span>City</span>
            <span className="fw-semibold">Karachi, PK</span>
          </div>
        </div>
      </aside>
    </>
  );
}
