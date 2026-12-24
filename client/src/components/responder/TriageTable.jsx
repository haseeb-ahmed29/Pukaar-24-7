import StatusBadge from '../layout/StatusBadge.jsx';
import { CATEGORY_META } from '../../data/guidancePlaybooks.js';

function formatWait(createdAt) {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function TriageTable({ incidents, selectedId, onSelect }) {
  if (!incidents.length) {
    return (
      <div className="text-center py-5 text-secondary bg-white border rounded-3">
        <i className="bi bi-check-circle fs-2 text-success d-block mb-2" />
        No incidents match your current filter.
      </div>
    );
  }

  return (
    <div className="table-responsive bg-white border rounded-3 shadow-sm">
      <table className="table table-hover align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>Code</th>
            <th>Category</th>
            <th>Citizen &amp; Blood</th>
            <th>Location</th>
            <th>Source</th>
            <th>Wait</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Unit</th>
            <th className="text-end">Action</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((inc) => {
            const cat = CATEGORY_META[inc.category] || CATEGORY_META.medical;
            const isSelected = selectedId === inc._id;
            return (
              <tr
                key={inc._id}
                className={isSelected ? 'table-primary' : inc.status === 'active' && inc.severity === 'critical' ? 'table-danger' : ''}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelect(inc)}
              >
                <td className="fw-bold text-nowrap">{inc.shortCode}</td>
                <td className="text-nowrap">
                  <i className={`bi ${cat.icon} text-danger me-1`} />
                  {inc.emergencyTitle || cat.label}
                  {inc.stealthMode && (
                    <span className="badge bg-dark text-white ms-1">STEALTH</span>
                  )}
                </td>
                <td>
                  <div className="fw-semibold">{inc.reporterName || 'Citizen'}</div>
                  <small className="text-secondary">BG: {inc.bloodGroup || 'UNK'}</small>
                </td>
                <td className="small text-truncate" style={{ maxWidth: 190 }}>
                  {inc.address || 'Karachi'}
                </td>
                <td>
                  <span className="badge bg-light text-dark border text-uppercase">
                    {(inc.source || 'one_tap').replace('_', ' ')}
                  </span>
                </td>
                <td className="small text-nowrap">{formatWait(inc.createdAt)}</td>
                <td>
                  <span className={`badge ${inc.priorityScore >= 95 ? 'bg-danger' : inc.priorityScore >= 60 ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                    {inc.priorityScore ?? 0}
                  </span>
                </td>
                <td>
                  <StatusBadge status={inc.status} />
                </td>
                <td className="small text-nowrap">
                  {inc.assignedUnitName ? (
                    <span className="fw-semibold text-primary">
                      {inc.assignedUnitName}
                      {inc.etaMinutes ? ` (${inc.etaMinutes}m)` : ''}
                    </span>
                  ) : (
                    <span className="text-secondary">Unassigned</span>
                  )}
                </td>
                <td className="text-end">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(inc);
                    }}
                  >
                    Manage
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
