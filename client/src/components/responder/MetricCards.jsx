export default function MetricCards({ metrics }) {
  const m = metrics || {};
  const cards = [
    {
      label: 'Active / Critical SOS',
      value: m.activeSos ?? 0,
      sub: `${m.criticalActive ?? 0} critical priority`,
      border: 'border-danger',
      text: 'text-danger',
      icon: 'bi-exclamation-octagon-fill',
    },
    {
      label: 'Dispatched / En Route',
      value: m.dispatched ?? 0,
      sub: 'Units actively responding',
      border: 'border-primary',
      text: 'text-primary',
      icon: 'bi-truck',
    },
    {
      label: 'Resolved Incidents',
      value: m.resolved ?? 0,
      sub: 'Verified safe closures',
      border: 'border-success',
      text: 'text-success',
      icon: 'bi-check-circle-fill',
    },
    {
      label: 'Safe Walks / Hazards',
      value: `${m.activeSafeWalks ?? 0} / ${m.activeHazards ?? 0}`,
      sub: 'Live timers · active yellows',
      border: 'border-warning',
      text: 'text-dark',
      icon: 'bi-shield-shaded',
    },
  ];

  return (
    <div className="row g-3 mb-3">
      {cards.map((c) => (
        <div key={c.label} className="col-6 col-xl-3">
          <div className={`card h-100 bg-white border-0 border-top border-4 ${c.border} shadow-sm`}>
            <div className="card-body py-3">
              <div className="d-flex justify-content-between align-items-start">
                <div className="small fw-semibold text-secondary">{c.label}</div>
                <i className={`bi ${c.icon} fs-5 ${c.text}`} />
              </div>
              <div className={`display-6 fw-bold mt-1 mb-0 ${c.text}`}>{c.value}</div>
              <div className="small text-secondary">{c.sub}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
