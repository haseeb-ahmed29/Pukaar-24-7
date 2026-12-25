import { useEffect, useState } from 'react';
import StatusBadge from '../layout/StatusBadge.jsx';
import { CATEGORY_META } from '../../data/guidancePlaybooks.js';

export default function IncidentDrawer({ incident, units, onClose, onAssign, onTransition }) {
  const [selectedUnit, setSelectedUnit] = useState('');
  const [etaMinutes, setEtaMinutes] = useState(6);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSelectedUnit(incident?.assignedUnitId || units?.[0]?._id || '');
    setEtaMinutes(incident?.etaMinutes || 6);
  }, [incident, units]);

  if (!incident) return null;

  const cat = CATEGORY_META[incident.category] || CATEGORY_META.medical;
  const [lng, lat] = incident.location?.coordinates || [67.0011, 24.8607];
  const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  const handleAssign = async () => {
    if (!selectedUnit) return;
    setBusy(true);
    try {
      await onAssign(incident._id, selectedUnit, Number(etaMinutes) || 6);
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (status, note) => {
    setBusy(true);
    try {
      await onTransition(incident._id, status, note);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card border border-2 border-primary shadow-sm h-100">
      <div className="card-header border-bottom d-flex justify-content-between align-items-center py-3">
        <div>
          <span className="badge bg-danger me-2">{incident.shortCode}</span>
          <StatusBadge status={incident.status} />
        </div>
        <button type="button" className="btn-close" aria-label="Close detail" onClick={onClose} />
      </div>
      <div className="card-body overflow-auto" style={{ maxHeight: 640 }}>
        {incident.stealthMode && (
          <div className="alert alert-warning border-warning py-2 px-3 small mb-3">
            <i className="bi bi-eye-slash-fill me-1" />
            <strong>Silent Stealth Alert:</strong> Citizen may be under coercion. Use SMS or silent approach before calling aloud.
          </div>
        )}

        <div className="d-flex align-items-center gap-3 mb-3">
          {incident.reporterAvatarUrl ? (
            <img
              src={incident.reporterAvatarUrl}
              alt={incident.reporterName}
              className="rounded-circle border"
              style={{ width: 54, height: 54, objectFit: 'cover' }}
            />
          ) : (
            <div
              className="rounded-circle pkr-surface-alt border d-flex align-items-center justify-content-center text-body-secondary fw-bold"
              style={{ width: 54, height: 54 }}
            >
              {(incident.reporterName || 'C').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h5 className="mb-0 fw-bold">{incident.reporterName}</h5>
            <div className="small text-secondary">
              <i className={`bi ${cat.icon} text-danger me-1`} />
              {incident.emergencyTitle || cat.label}
            </div>
            {incident.reporterPhone && (
              <a href={`tel:${incident.reporterPhone}`} className="small text-primary text-decoration-none">
                <i className="bi bi-telephone-fill me-1" />
                {incident.reporterPhone}
              </a>
            )}
          </div>
        </div>

        <div className="pkr-surface-alt border rounded p-2 mb-3 small">
          <div className="fw-semibold mb-1">Medical / ICE Snapshot</div>
          <div className="d-flex flex-wrap gap-2">
            <span className="badge bg-danger">Blood: {incident.bloodGroup || 'Unknown'}</span>
            {incident.allergies?.length > 0 && (
              <span className="badge bg-warning text-dark">
                Allergies: {incident.allergies.join(', ')}
              </span>
            )}
            {incident.medicalConditions?.length > 0 && (
              <span className="badge bg-secondary">{incident.medicalConditions.join(', ')}</span>
            )}
          </div>
          {incident.emergencyContactPhone && (
            <div className="mt-1">
              ICE Contact:{' '}
              <a href={`tel:${incident.emergencyContactPhone}`} className="fw-semibold">
                {incident.emergencyContactPhone}
              </a>
            </div>
          )}
        </div>

        <div className="mb-3 small">
          <div className="fw-semibold d-flex justify-content-between">
            <span>Live Location</span>
            {incident.accuracyMeters && (
              <span className="text-success">±{incident.accuracyMeters}m accuracy</span>
            )}
          </div>
          <div className="text-secondary">{incident.address}</div>
          <div className="mt-1">
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="text-primary">
              <i className="bi bi-geo-alt-fill me-1" />
              Open in Maps ({lat.toFixed(5)}, {lng.toFixed(5)})
            </a>
          </div>
          {incident.notes && (
            <div className="mt-2 p-2 bg-warning-subtle border border-warning rounded text-dark">
              <strong>Citizen Note:</strong> {incident.notes}
            </div>
          )}
        </div>

        {incident.imageUrl && (
          <div className="mb-3">
            <div className="small fw-semibold mb-1">Scene Photo Attachment</div>
            <img
              src={incident.imageUrl}
              alt="Incident scene"
              className="img-fluid rounded border"
              style={{ maxHeight: 200, width: '100%', objectFit: 'cover' }}
            />
          </div>
        )}

        {incident.status !== 'resolved' && incident.status !== 'cancelled' && (
          <div className="border rounded p-2 mb-3 pkr-surface-alt">
            <div className="small fw-bold mb-2">Assign Responder Unit</div>
            <div className="row g-2">
              <div className="col-8">
                <select
                  className="form-select form-select-sm"
                  value={selectedUnit}
                  onChange={(e) => setSelectedUnit(e.target.value)}
                >
                  {units.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.callSign} ({u.unitType}) — {u.status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-4">
                <input
                  type="number"
                  min={1}
                  max={120}
                  className="form-control form-control-sm"
                  value={etaMinutes}
                  onChange={(e) => setEtaMinutes(e.target.value)}
                  title="ETA minutes"
                />
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm btn-3d w-100 mt-2"
              onClick={handleAssign}
              disabled={busy || !selectedUnit}
            >
              <i className="bi bi-send-fill me-1" />
              Dispatch Selected Unit (ETA {etaMinutes}m)
            </button>
          </div>
        )}

        {/* 5-Stage Lifecycle Transitions */}
        <div className="d-grid gap-2 mb-3">
          {incident.status === 'active' && (
            <button
              type="button"
              className="btn btn-primary btn-sm btn-3d"
              disabled={busy}
              onClick={() => handleStatus('dispatched', 'Marked dispatched by command')}
            >
              Mark Dispatched
            </button>
          )}
          {(incident.status === 'active' || incident.status === 'dispatched') && (
            <button
              type="button"
              className="btn btn-outline-primary btn-sm btn-3d"
              disabled={busy}
              onClick={() => handleStatus('en_route', 'Unit en route to scene')}
            >
              Mark En Route
            </button>
          )}
          {incident.status === 'en_route' && (
            <button
              type="button"
              className="btn btn-info btn-sm btn-3d fw-semibold"
              disabled={busy}
              onClick={() => handleStatus('arrived', 'Unit arrived at citizen GPS location')}
            >
              Mark Arrived at Scene
            </button>
          )}
          {incident.status !== 'resolved' && incident.status !== 'cancelled' && (
            <button
              type="button"
              className="btn btn-success btn-sm btn-3d"
              disabled={busy}
              onClick={() => handleStatus('resolved', 'Verified safe & resolved by dispatch')}
            >
              <i className="bi bi-check-circle-fill me-1" />
              Mark Resolved / Safe
            </button>
          )}
        </div>

        <div>
          <div className="small fw-bold mb-2">Timeline</div>
          <ul className="list-unstyled small mb-0">
            {(incident.statusHistory || []).map((h, idx) => (
              <li key={idx} className="border-start border-2 border-primary ps-2 pb-2">
                <div className="fw-semibold text-uppercase">{h.status.replace('_', ' ')}</div>
                <div className="text-secondary">{h.note}</div>
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {new Date(h.timestamp).toLocaleTimeString()} · {h.actor}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
