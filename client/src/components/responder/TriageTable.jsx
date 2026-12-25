import StatusBadge from '../layout/StatusBadge.jsx';
import { CATEGORY_META } from '../../data/guidancePlaybooks.js';

const SOURCE_LABELS = {
  one_tap: '1-Tap',
  dropdown_custom: 'Form',
  safewalk_auto: 'SafeWalk',
  stealth: 'Stealth',
  offline_sync: 'Offline',
};

function formatWait(createdAt) {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function TriageTable({ incidents, selectedId, onSelect }) {
  if (!incidents.length) {
    return (
      <div className="text-center py-5 text-body-secondary pkr-surface border rounded-3">
        <i className="bi bi-check-circle fs-2 text-success d-block mb-2" />
        No incidents match your current filter.
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0 pkr-table">
          <thead>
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
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((inc) => {
              const cat = CATEGORY_META[inc.category] || CATEGORY_META.medical;
              const isSelected = selectedId === inc._id;
              const isCriticalOpen = inc.status === 'active' && inc.severity === 'critical';
              const rowClass = isSelected
                ? 'pkr-row-selected'
                : isCriticalOpen
                ? 'pkr-row-critical'
                : '';

              return (
                <tr
                  key={inc._id}
                  className={rowClass}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelect(inc)}
                >
                  <td className="fw-bold text-nowrap">{inc.shortCode}</td>
                  <td>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <i className={`bi ${cat.icon} text-danger flex-shrink-0`} />
                      <span className="fw-medium">{inc.emergencyTitle || cat.label}</span>
                      {inc.stealthMode && (
                        <span className="badge bg-dark text-white text-nowrap">STEALTH</span>
                      )}
                    </div>
                  </td>
                  <td className="text-nowrap">
                    <div className="fw-semibold">{inc.reporterName || 'Citizen'}</div>
                    <small className="text-body-secondary">BG: {inc.bloodGroup || 'UNK'}</small>
                  </td>
                  <td style={{ maxWidth: 230 }}>
                    <div className="text-truncate" title={inc.address || 'Karachi'}>
                      {inc.address || 'Karachi'}
                    </div>
                  </td>
                  <td className="text-nowrap">
                    <span className="badge pkr-surface-alt border fw-semibold">
                      {SOURCE_LABELS[inc.source] || '1-Tap'}
                    </span>
                  </td>
                  <td className="text-body-secondary text-nowrap">{formatWait(inc.createdAt)}</td>
                  <td className="text-nowrap">
                    <span
                      className={`badge ${
                        inc.priorityScore >= 95
                          ? 'bg-danger'
                          : inc.priorityScore >= 60
                          ? 'bg-warning text-dark'
                          : 'bg-secondary'
                      }`}
                    >
                      {inc.priorityScore ?? 0}
                    </span>
                  </td>
                  <td className="text-nowrap">
                    <StatusBadge status={inc.status} />
                  </td>
                  <td className="text-nowrap">
                    {inc.assignedUnitName ? (
                      <span className="fw-semibold text-primary">
                        {inc.assignedUnitName}
                        {inc.etaMinutes ? ` (${inc.etaMinutes}m)` : ''}
                      </span>
                    ) : (
                      <span className="text-body-secondary">Unassigned</span>
                    )}
                  </td>
                  <td className="text-end text-nowrap">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary btn-3d px-3"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(inc);
                      }}
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
