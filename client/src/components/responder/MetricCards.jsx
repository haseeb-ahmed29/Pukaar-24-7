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
      text: 'text-warning',
      icon: 'bi-shield-shaded',
    },
  ];

  return (
    <div className="row g-3 mb-4">
      {cards.map((c) => (
        <div key={c.label} className="col-6 col-xl-3">
          <div className={`card h-100 border-top border-3 ${c.border}`}>
            <div className="card-body p-3 p-md-4">
              <div className="d-flex justify-content-between align-items-start">
                <div className="small fw-semibold text-body-secondary">{c.label}</div>
                <i className={`bi ${c.icon} fs-5 ${c.text}`} />
              </div>
              <div className={`fs-2 fw-bold mt-2 mb-1 ${c.text}`}>{c.value}</div>
              <div className="small text-body-secondary">{c.sub}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
