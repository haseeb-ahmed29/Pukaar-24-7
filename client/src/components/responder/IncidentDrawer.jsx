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

  useEffect(() => {
    if (!incident) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [incident, onClose]);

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

  const isClosed = incident.status === 'resolved' || incident.status === 'cancelled';

  return (
    <>
      <div className="pkr-drawer-backdrop" onClick={onClose} />
      <aside
        className="pkr-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Incident ${incident.shortCode} Details`}
      >
        {/* Clean Offcanvas Header */}
        <div className="p-3 border-bottom d-flex justify-content-between align-items-center flex-shrink-0">
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-danger fs-6">{incident.shortCode}</span>
            <StatusBadge status={incident.status} />
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Close incident drawer"
            onClick={onClose}
          />
        </div>

        {/* Scrollable Body */}
        <div className="p-3 p-md-4 overflow-auto flex-grow-1">
          {incident.stealthMode && (
            <div className="alert alert-warning border-warning py-2 px-3 small mb-3">
              <i className="bi bi-eye-slash-fill me-1" />
              <strong>Silent Stealth Alert:</strong> Citizen may be under coercion. Use SMS or silent approach before calling aloud.
            </div>
          )}

          {/* Citizen Summary */}
          <div className="d-flex align-items-center gap-3 mb-3">
            {incident.reporterAvatarUrl ? (
              <img
                src={incident.reporterAvatarUrl}
                alt={incident.reporterName}
                className="rounded-circle border"
                style={{ width: 52, height: 52, objectFit: 'cover' }}
              />
            ) : (
              <div
                className="rounded-circle pkr-surface-alt border d-flex align-items-center justify-content-center text-body-secondary fw-bold flex-shrink-0"
                style={{ width: 52, height: 52 }}
              >
                {(incident.reporterName || 'C').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h5 className="mb-0 fw-bold text-truncate">{incident.reporterName}</h5>
              <div className="small text-body-secondary">
                <i className={`bi ${cat.icon} text-danger me-1`} />
                {incident.emergencyTitle || cat.label}
              </div>
              {incident.reporterPhone && (
                <a
                  href={`tel:${incident.reporterPhone}`}
                  className="small text-primary text-decoration-none fw-medium"
                >
                  <i className="bi bi-telephone-fill me-1" />
                  {incident.reporterPhone}
                </a>
              )}
            </div>
          </div>

          {/* ICE Medical Snapshot */}
          <div className="pkr-surface-alt border rounded-3 p-3 mb-3 small">
            <div className="fw-bold mb-2">Medical / ICE Snapshot</div>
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
              <div className="mt-2">
                ICE Contact:{' '}
                <a href={`tel:${incident.emergencyContactPhone}`} className="fw-semibold">
                  {incident.emergencyContactPhone}
                </a>
              </div>
            )}
          </div>

          {/* Live Location & Notes */}
          <div className="mb-3 small">
            <div className="fw-bold d-flex justify-content-between mb-1">
              <span>Live Location</span>
              {incident.accuracyMeters && (
                <span className="text-success fw-semibold">±{incident.accuracyMeters}m</span>
              )}
            </div>
            <div className="text-body-secondary">{incident.address}</div>
            <div className="mt-1">
              <a href={mapsUrl} target="_blank" rel="noreferrer" className="text-primary fw-medium">
                <i className="bi bi-geo-alt-fill me-1" />
                Open in Google Maps ({lat.toFixed(5)}, {lng.toFixed(5)})
              </a>
            </div>
            {incident.notes && (
              <div className="mt-2 p-2 bg-warning-subtle border border-warning rounded text-dark">
                <strong>Citizen Note:</strong> {incident.notes}
              </div>
            )}
          </div>

          {/* Scene Photo Attachment */}
          {incident.imageUrl && (
            <div className="mb-3">
              <div className="small fw-bold mb-1">Scene Photo Attachment</div>
              <img
                src={incident.imageUrl}
                alt="Incident scene"
                className="img-fluid rounded-3 border"
                style={{ maxHeight: 200, width: '100%', objectFit: 'cover' }}
              />
            </div>
          )}

          {/* Unit Dispatch Selector */}
          {!isClosed && (
            <div className="pkr-surface-alt border rounded-3 p-3 mb-3">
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
                Dispatch Unit (ETA {etaMinutes}m)
              </button>
            </div>
          )}

          {/* Status Timeline */}
          <div>
            <div className="small fw-bold mb-2">Status Timeline</div>
            <ul className="list-unstyled small mb-0">
              {(incident.statusHistory || []).map((h, idx) => (
                <li key={idx} className="border-start border-2 border-primary ps-3 pb-2">
                  <div className="fw-semibold text-uppercase">{h.status.replace('_', ' ')}</div>
                  <div className="text-body-secondary">{h.note}</div>
                  <div className="text-body-secondary opacity-75" style={{ fontSize: '0.72rem' }}>
                    {new Date(h.timestamp).toLocaleTimeString()} · {h.actor}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        {!isClosed && (
          <div className="p-3 border-top pkr-surface flex-shrink-0 d-flex flex-wrap gap-2">
            {incident.status === 'active' && (
              <button
                type="button"
                className="btn btn-primary btn-sm btn-3d flex-grow-1"
                disabled={busy}
                onClick={() => handleStatus('dispatched', 'Marked dispatched by command')}
              >
                Dispatched
              </button>
            )}
            {(incident.status === 'active' || incident.status === 'dispatched') && (
              <button
                type="button"
                className="btn btn-outline-primary btn-sm btn-3d flex-grow-1"
                disabled={busy}
                onClick={() => handleStatus('en_route', 'Unit en route to scene')}
              >
                En Route
              </button>
            )}
            {incident.status === 'en_route' && (
              <button
                type="button"
                className="btn btn-info btn-sm btn-3d fw-semibold flex-grow-1"
                disabled={busy}
                onClick={() => handleStatus('arrived', 'Unit arrived at citizen GPS location')}
              >
                Arrived
              </button>
            )}
            <button
              type="button"
              className="btn btn-success btn-sm btn-3d flex-grow-1"
              disabled={busy}
              onClick={() => handleStatus('resolved', 'Verified safe & resolved by dispatch')}
            >
              <i className="bi bi-check-circle-fill me-1" />
              Mark Resolved
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
