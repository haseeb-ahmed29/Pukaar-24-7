import { useState } from 'react';
import { apiFetch } from '../../services/api.js';
import { useOffline } from '../../context/OfflineContext.jsx';
import { useApp } from '../../context/AppContext.jsx';

export default function HazardModal({ show, onClose, coords, address, onCreated }) {
  const { isOnline, queueHazardLocally } = useOffline();
  const { showToast, profile } = useApp();

  const [type, setType] = useState('unsafe_zone');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('medium');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!show) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);

    try {
      if (!isOnline) {
        queueHazardLocally({
          type,
          title: title.trim(),
          description: description.trim(),
          severity,
          lat: coords.lat,
          lng: coords.lng,
          address,
          reportedBy: profile?.fullName || 'Anonymous Citizen',
        });
        showToast('Offline: Hazard report queued locally for auto-sync.', 'warning');
        onClose();
        setTitle('');
        setDescription('');
        setFile(null);
        return;
      }

      const form = new FormData();
      form.append('type', type);
      form.append('title', title.trim());
      form.append('description', description.trim());
      form.append('severity', severity);
      form.append('lat', String(coords.lat));
      form.append('lng', String(coords.lng));
      form.append('address', address || '');
      form.append('reportedBy', profile?.fullName || 'Anonymous Citizen');
      if (file) form.append('image', file);

      const res = await apiFetch('/hazards', {
        method: 'POST',
        body: form,
      });
      showToast('Yellow hazard alert published to Karachi map.', 'warning');
      if (onCreated) onCreated(res.hazard);
      setTitle('');
      setDescription('');
      setFile(null);
      onClose();
    } catch (err) {
      showToast(err.message || 'Could not submit hazard report.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)', zIndex: 1060 }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border">
          <div className="modal-header bg-warning text-dark">
            <h5 className="modal-title fw-bold">
              <i className="bi bi-exclamation-triangle-fill me-2" />
              Report Community Hazard
            </h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="mb-3">
                <label className="form-label fw-semibold">Hazard Type</label>
                <select
                  className="form-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="unsafe_zone">Unsafe Zone / Harassment Risk</option>
                  <option value="roadblock">Roadblock / Heavy Obstruction</option>
                  <option value="power_outage">Streetlight / Power Outage</option>
                  <option value="flooding">Water Logging / Flooding</option>
                  <option value="suspicious_activity">Suspicious Activity</option>
                  <option value="other">Other Caution</option>
                </select>
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">Headline *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g., Broken streetlights near bus stop"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">Details (optional)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Short note for commuters & responders..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="row g-2 mb-3">
                <div className="col-6">
                  <label className="form-label fw-semibold">Severity</label>
                  <select
                    className="form-select"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                  >
                    <option value="high">High Caution</option>
                    <option value="medium">Medium Caution</option>
                    <option value="low">Low Advisory</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label fw-semibold">Photo (optional, JPG/PNG)</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="form-control"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>
              <div className="small text-body-secondary pkr-surface-alt border rounded p-2">
                <i className="bi bi-geo-alt me-1" />
                Pin: <strong>{address || 'Karachi'}</strong> ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-warning fw-semibold" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Publish Hazard Alert'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
