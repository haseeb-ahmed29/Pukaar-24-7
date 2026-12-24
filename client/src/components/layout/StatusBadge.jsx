const STATUS_MAP = {
  active: { label: 'Active SOS', cls: 'bg-danger text-white', icon: 'bi-exclamation-triangle-fill' },
  dispatched: { label: 'Dispatched', cls: 'bg-primary text-white', icon: 'bi-send-fill' },
  en_route: { label: 'En Route', cls: 'bg-primary text-white', icon: 'bi-truck' },
  arrived: { label: 'Arrived', cls: 'bg-info text-dark', icon: 'bi-geo-alt-fill' },
  resolved: { label: 'Resolved', cls: 'bg-success text-white', icon: 'bi-check-circle-fill' },
  cancelled: { label: 'Cancelled', cls: 'bg-secondary text-white', icon: 'bi-x-circle' },
  pending: { label: 'Pending', cls: 'bg-warning text-dark', icon: 'bi-hourglass-split' },
  verified: { label: 'Verified', cls: 'bg-primary text-white', icon: 'bi-patch-check-fill' },
  cleared: { label: 'Cleared', cls: 'bg-success text-white', icon: 'bi-check2' },
  safe: { label: 'Safe', cls: 'bg-success text-white', icon: 'bi-shield-check' },
  escalated: { label: 'Escalated', cls: 'bg-danger text-white', icon: 'bi-bell-fill' },
};

export default function StatusBadge({ status, labelOverride }) {
  const meta = STATUS_MAP[status] || {
    label: status || 'Unknown',
    cls: 'bg-secondary text-white',
    icon: 'bi-info-circle',
  };
  return (
    <span className={`badge ${meta.cls} d-inline-flex align-items-center gap-1 px-2 py-1`}>
      <i className={`bi ${meta.icon}`} style={{ fontSize: '0.75rem' }} />
      {labelOverride || meta.label}
    </span>
  );
}
