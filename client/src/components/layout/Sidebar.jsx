import { useApp } from '../../context/AppContext.jsx';

const CITIZEN_LINKS = [
  { id: 'home', label: 'Main Is Mushkil Mein Hoon', icon: 'bi-exclamation-octagon-fill' },
  { id: 'active-sos', label: 'Live Shield & Guidance', icon: 'bi-shield-shaded' },
  { id: 'safewalk', label: 'Safe Walk Timer', icon: 'bi-clock-history' },
  { id: 'map', label: 'Hazards & Safe Havens', icon: 'bi-geo-alt-fill' },
  { id: 'ice', label: 'ICE Card & Offline SMS', icon: 'bi-person-vcard-fill' },
];

const RESPONDER_LINKS = [
  { id: 'responder', label: 'Command Center', icon: 'bi-speedometer2' },
  { id: 'map', label: 'Live Karachi Map', icon: 'bi-map-fill' },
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
        className={`app-sidebar d-flex flex-column justify-content-between p-2 ${
          sidebarCollapsed ? 'collapsed' : ''
        } ${mobileSidebarOpen ? 'mobile-open' : ''}`}
      >
        <div>
          {(!sidebarCollapsed || mobileSidebarOpen) && authUser && (
            <div className="px-2 py-2 mb-2 bg-light border rounded-3 small">
              <div className="fw-bold text-dark text-truncate">{authUser.fullName}</div>
              <div className="text-secondary text-truncate" style={{ fontSize: '0.75rem' }}>
                {authUser.callSign ? `Unit ${authUser.callSign} · ` : ''}
                {authUser.email}
              </div>
            </div>
          )}

          <nav className="nav flex-column gap-1 mt-1">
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
                  <i className={`bi ${item.icon} fs-5 flex-shrink-0`} />
                  {(!sidebarCollapsed || mobileSidebarOpen) && (
                    <span className="flex-grow-1 text-truncate">{item.label}</span>
                  )}
                  {showDot && (!sidebarCollapsed || mobileSidebarOpen) && (
                    <span className="badge bg-danger rounded-pill">LIVE</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {(!sidebarCollapsed || mobileSidebarOpen) && (
          <div className="border-top pt-2 px-2 pb-1 small text-secondary">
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
              <span className="fw-semibold text-dark">Karachi, PK</span>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
