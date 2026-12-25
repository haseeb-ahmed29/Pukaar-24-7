import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useGeo, KARACHI_PRESETS } from '../context/GeoContext.jsx';
import { useOffline } from '../context/OfflineContext.jsx';
import { apiFetch } from '../services/api.js';
import { makeClientRequestId } from '../services/offlineQueue.js';
import { EMERGENCY_DROPDOWN_OPTIONS, PAKISTAN_HELPLINES } from '../data/guidancePlaybooks.js';
import SosCardGrid from '../components/citizen/SosCardGrid.jsx';
import OfflineBanner from '../components/citizen/OfflineBanner.jsx';

export default function CitizenHomePage() {
  const { authUser, setActiveIncident, setPage, setStealthActive, showToast } = useApp();
  const { coords, accuracy, address, gpsStatus, refreshGps, setManualLocation } = useGeo();
  const { isOnline, queueIncidentLocally } = useOffline();

  const [selectedCategory, setSelectedCategory] = useState('street_crime');
  const [customDetails, setCustomDetails] = useState('');
  const [stealthNext, setStealthNext] = useState(false);
  const [triggeringCategory, setTriggeringCategory] = useState(null);

  const sendSos = async (category, notesText = '', sourceType = 'one_tap') => {
    setTriggeringCategory(category);
    const clientRequestId = makeClientRequestId();
    const matchedOpt = EMERGENCY_DROPDOWN_OPTIONS.find((o) => o.value === category);
    const emergencyTitle = matchedOpt?.label || 'Emergency SOS';

    const payload = {
      clientRequestId,
      userId: authUser?._id || 'demo-citizen',
      reporterName: authUser?.fullName || 'Ayesha Siddiqui',
      reporterPhone: authUser?.phone || '',
      bloodGroup: authUser?.bloodGroup || 'O+',
      category,
      emergencyTitle,
      stealthMode: stealthNext,
      lat: coords.lat,
      lng: coords.lng,
      accuracyMeters: accuracy,
      address,
      notes: notesText.trim(),
      source: stealthNext ? 'stealth' : sourceType,
    };

    try {
      if (!isOnline) {
        const queued = queueIncidentLocally(payload);
        setActiveIncident({
          ...queued,
          _id: `offline-${clientRequestId}`,
          shortCode: 'OFFLINE',
          status: 'active',
          location: { type: 'Point', coordinates: [coords.lng, coords.lat] },
          createdAt: new Date().toISOString(),
        });
        showToast('Offline: SOS saved locally & compact SMS ready.', 'warning');
        if (stealthNext) setStealthActive(true);
        setPage('active-sos');
        return;
      }

      const res = await apiFetch('/incidents', {
        method: 'POST',
        portal: 'citizen',
        body: JSON.stringify(payload),
      });
      setActiveIncident(res.incident);
      setCustomDetails('');
      showToast(
        stealthNext
          ? 'Silent Stealth SOS sent. Calculator disguise activated.'
          : `SOS ${res.incident.shortCode} sent with live GPS!`,
        'danger'
      );
      if (stealthNext) setStealthActive(true);
      setPage('active-sos');
    } catch (err) {
      const queued = queueIncidentLocally(payload);
      setActiveIncident({
        ...queued,
        _id: `offline-${clientRequestId}`,
        shortCode: 'OFFLINE',
        status: 'active',
        location: { type: 'Point', coordinates: [coords.lng, coords.lat] },
        createdAt: new Date().toISOString(),
      });
      showToast(`Network issue (${err.message}). Saved to offline queue.`, 'warning');
      setPage('active-sos');
    } finally {
      setTriggeringCategory(null);
    }
  };

  const handleSmartSubmit = (e) => {
    e.preventDefault();
    sendSos(selectedCategory, customDetails, 'dropdown_custom');
  };

  return (
    <div className="container-fluid px-0 pkr-animate-in" style={{ maxWidth: 1040 }}>
      <OfflineBanner />

      {/* 1-Tap Pakistan Quick Helplines Bar */}
      <div className="card border shadow-sm mb-3">
        <div className="card-body py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="small fw-bold text-secondary">
            <i className="bi bi-telephone-forward-fill text-danger me-1" />
            Pakistan Quick Helplines:
          </div>
          <div className="d-flex flex-wrap gap-2">
            {PAKISTAN_HELPLINES.map((h) => (
              <a key={h.number} href={`tel:${h.number}`} className="helpline-pill">
                <i className={`bi ${h.icon} text-danger`} />
                {h.name} <span className="badge bg-danger text-white">{h.number}</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Automatic Live GPS & ICE Status Strip */}
      <div className="card border shadow-sm mb-3">
        <div className="card-body py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span
              className={`badge ${
                gpsStatus === 'locked' ? 'bg-success' : 'bg-warning text-dark'
              }`}
            >
              <i className="bi bi-geo-alt-fill me-1" />
              {gpsStatus === 'locked'
                ? `Live GPS Locked${accuracy ? ` (±${accuracy}m)` : ''}`
                : 'Karachi Fallback Pin'}
            </span>
            <span className="small fw-semibold">{address}</span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              aria-label="Choose demo Karachi area"
              value=""
              onChange={(e) => {
                const p = KARACHI_PRESETS.find((x) => x.label === e.target.value);
                if (p) setManualLocation(p.lat, p.lng, `${p.label}, Karachi`);
              }}
            >
              <option value="">Set Demo Area…</option>
              {KARACHI_PRESETS.map((p) => (
                <option key={p.label} value={p.label}>
                  {p.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={refreshGps}
              title="Refresh Live GPS"
            >
              <i className="bi bi-crosshair" />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={() => setPage('ice')}
            >
              BG: <strong>{authUser?.bloodGroup || 'O+'}</strong>
            </button>
          </div>
        </div>
      </div>

      {/* NEW: "Main Is Mushkil Mein Hoon" Smart Emergency Dropdown + Custom Input */}
      <div className="card border border-2 border-danger shadow-sm mb-4">
        <div className="card-header bg-danger text-white py-2 px-3 d-flex justify-content-between align-items-center">
          <div className="fw-bold">
            <i className="bi bi-exclamation-octagon-fill me-2" />
            Main Is Mushkil Mein Hoon — Select Your Emergency
          </div>
          <span className="badge bg-white text-danger">Auto-GPS Attached</span>
        </div>
        <form onSubmit={handleSmartSubmit} className="card-body p-3 p-md-4">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-5">
              <label htmlFor="mushkilSelect" className="form-label fw-semibold small">
                Emergency Category
              </label>
              <select
                id="mushkilSelect"
                className="form-select form-select-lg"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {EMERGENCY_DROPDOWN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-4">
              <label htmlFor="customEmergencyInput" className="form-label fw-semibold small">
                Describe Situation (English or Roman Urdu)
              </label>
              <input
                id="customEmergencyInput"
                type="text"
                className="form-control form-control-lg"
                placeholder="e.g., Bike snatch hui hai near Johar Chowrangi..."
                value={customDetails}
                onChange={(e) => setCustomDetails(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-3">
              <button
                type="submit"
                className="btn btn-danger btn-lg w-100 fw-bold btn-3d pkr-radar-btn"
                disabled={Boolean(triggeringCategory)}
              >
                {triggeringCategory === selectedCategory ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Sending…
                  </>
                ) : (
                  <>
                    <i className="bi bi-broadcast me-2" />
                    1-Tap Send SOS
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="form-check form-switch mt-3 mb-0">
            <input
              id="stealthToggle"
              className="form-check-input"
              type="checkbox"
              checked={stealthNext}
              onChange={(e) => setStealthNext(e.target.checked)}
            />
            <label className="form-check-label small fw-semibold" htmlFor="stealthToggle">
              <i className="bi bi-calculator me-1" />
              Activate silently in Stealth Mode (disguises screen as Calculator immediately)
            </label>
          </div>
        </form>
      </div>

      {/* Instant 4 Panic Cards */}
      <div className="mb-2">
        <h2 className="h5 fw-bold mb-1">Or Tap a Direct 1-Tap SOS Card</h2>
        <p className="text-body-secondary small mb-0">
          Zero-typing instant dispatch for critical emergencies.
        </p>
      </div>

      <SosCardGrid
        onTrigger={(cat) => sendSos(cat, customDetails, 'one_tap')}
        triggeringCategory={triggeringCategory}
      />

      {/* Secondary Quick Actions */}
      <div className="row g-2 mt-3">
        <div className="col-6 col-md-3">
          <button
            type="button"
            className="btn btn-primary btn-3d w-100 py-2 fw-semibold"
            onClick={() => setPage('safewalk')}
          >
            <i className="bi bi-clock-history me-1" />
            Start Safe Walk
          </button>
        </div>
        <div className="col-6 col-md-3">
          <button
            type="button"
            className="btn btn-warning btn-3d w-100 py-2 fw-semibold"
            onClick={() => setPage('map')}
          >
            <i className="bi bi-exclamation-triangle-fill me-1" />
            Report Hazard
          </button>
        </div>
        <div className="col-6 col-md-3">
          <button
            type="button"
            className="btn btn-outline-primary btn-3d w-100 py-2 fw-semibold"
            onClick={() => setPage('map')}
          >
            <i className="bi bi-hospital-fill me-1" />
            Find Safe Haven
          </button>
        </div>
        <div className="col-6 col-md-3">
          <button
            type="button"
            className="btn btn-outline-success btn-3d w-100 py-2 fw-semibold"
            onClick={() => setPage('ice')}
          >
            <i className="bi bi-person-vcard-fill me-1" />
            ICE &amp; Offline SMS
          </button>
        </div>
      </div>
    </div>
  );
}
