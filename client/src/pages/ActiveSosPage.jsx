import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useGeo } from '../context/GeoContext.jsx';
import { apiFetch } from '../services/api.js';
import { buildCompactSmsPayload } from '../services/offlineQueue.js';
import GuidancePanel from '../components/citizen/GuidancePanel.jsx';
import SafetyMap from '../components/map/SafetyMap.jsx';
import StatusBadge from '../components/layout/StatusBadge.jsx';
import OfflineBanner from '../components/citizen/OfflineBanner.jsx';

const SHIELD_STEPS = [
  { key: 'active', label: 'Alert Received' },
  { key: 'dispatched', label: 'Unit Dispatched' },
  { key: 'en_route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'resolved', label: 'Safe' },
];

export default function ActiveSosPage() {
  const {
    activeIncident,
    setActiveIncident,
    authUser,
    setStealthActive,
    setFakeCallActive,
    setPage,
    showToast,
  } = useApp();
  const { socket } = useSocket();
  const { coords, accuracy } = useGeo();

  const [uploading, setUploading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [etaRemainingSec, setEtaRemainingSec] = useState(null);

  // Real-time socket + REST polling fallback (for Vercel serverless)
  useEffect(() => {
    if (!activeIncident?._id || String(activeIncident._id).startsWith('offline-')) return undefined;
    const poll = setInterval(() => {
      apiFetch(`/incidents/${activeIncident._id}`, { portal: 'citizen' })
        .then((d) => {
          if (d.incident && d.incident.status !== activeIncident.status) {
            setActiveIncident(d.incident);
            showToast(`Live Shield: ${d.incident.status.replace('_', ' ').toUpperCase()}`, 'primary');
          } else if (d.incident && d.incident.etaTargetAt !== activeIncident.etaTargetAt) {
            setActiveIncident(d.incident);
          }
        })
        .catch(() => {});
    }, 4000);

    if (!socket) return () => clearInterval(poll);
    const onUpdated = (inc) => {
      if (inc._id === activeIncident._id || inc.shortCode === activeIncident.shortCode) {
        setActiveIncident(inc);
        showToast(`Live Shield: ${inc.status.replace('_', ' ').toUpperCase()}`, 'primary');
      }
    };
    socket.on('incident:updated', onUpdated);
    socket.on('incident:location_updated', onUpdated);
    return () => {
      clearInterval(poll);
      socket.off('incident:updated', onUpdated);
      socket.off('incident:location_updated', onUpdated);
    };
  }, [socket, activeIncident?._id, activeIncident?.status, activeIncident?.etaTargetAt, setActiveIncident, showToast]);

  // Live Auto-ETA Countdown for Pukaar Live Shield
  useEffect(() => {
    if (!activeIncident?.etaTargetAt || activeIncident.status === 'resolved' || activeIncident.status === 'arrived') {
      setEtaRemainingSec(null);
      return;
    }
    const updateEta = () => {
      const left = Math.max(
        0,
        Math.ceil((new Date(activeIncident.etaTargetAt).getTime() - Date.now()) / 1000)
      );
      setEtaRemainingSec(left);
    };
    updateEta();
    const t = setInterval(updateEta, 1000);
    return () => clearInterval(t);
  }, [activeIncident?.etaTargetAt, activeIncident?.status]);

  if (!activeIncident) {
    return (
      <div className="container-fluid px-0 pkr-animate-in" style={{ maxWidth: 820 }}>
        <div className="card border shadow-sm text-center p-5">
          <i className="bi bi-shield-check display-4 text-success mb-2" />
          <h2 className="h4 fw-bold">Pukaar Live Shield Idle</h2>
          <p className="text-secondary mb-3">
            When you trigger an SOS or a Safe Walk expires, your live moving beacon, Auto-ETA countdown, Fake Call escape, and calm guidance appear here.
          </p>
          <div className="d-flex gap-2 justify-content-center">
            <button type="button" className="btn btn-primary" onClick={() => setPage('home')}>
              Back to Citizen Home
            </button>
            <button type="button" className="btn btn-outline-primary" onClick={() => setPage('safewalk')}>
              Start Safe Walk
            </button>
          </div>
        </div>
      </div>
    );
  }

  const [lng, lat] = activeIncident.location?.coordinates || [coords.lng, coords.lat];
  const smsText = buildCompactSmsPayload({
    category: activeIncident.category,
    lat,
    lng,
    bloodGroup: authUser?.bloodGroup || activeIncident.bloodGroup,
    stealth: activeIncident.stealthMode,
  });

  const bannerCls =
    activeIncident.status === 'resolved'
      ? 'bg-success text-white'
      : ['dispatched', 'en_route', 'arrived'].includes(activeIncident.status)
      ? 'bg-primary text-white'
      : 'bg-danger text-white';

  const currentStepIdx = SHIELD_STEPS.findIndex((s) => s.key === activeIncident.status);

  const fmtEta = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCopySms = async () => {
    try {
      await navigator.clipboard.writeText(smsText);
      showToast('Compact SMS payload copied.', 'success');
    } catch {
      showToast('Select and copy text manually.', 'warning');
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || String(activeIncident._id).startsWith('offline-')) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await apiFetch(`/incidents/${activeIncident._id}/photo`, {
        method: 'POST',
        portal: 'citizen',
        body: form,
      });
      setActiveIncident(res.incident);
      showToast('Scene photo attached securely via Cloudinary.', 'success');
    } catch (err) {
      showToast(err.message || 'Photo upload failed.', 'warning');
    } finally {
      setUploading(false);
    }
  };

  const handleResolveSafe = async () => {
    if (String(activeIncident._id).startsWith('offline-')) {
      setActiveIncident(null);
      showToast('Cleared local alert preview.', 'success');
      return;
    }
    setResolving(true);
    try {
      const res = await apiFetch(`/incidents/${activeIncident._id}/status`, {
        method: 'PATCH',
        portal: 'citizen',
        body: JSON.stringify({
          status: 'resolved',
          note: "Citizen tapped Green I'm Safe check-in",
          actor: 'citizen',
        }),
      });
      setActiveIncident(res.incident);
      showToast("Marked Safe — glad you're safe!", 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="container-fluid px-0 pkr-animate-in" style={{ maxWidth: 1120 }}>
      <OfflineBanner />

      {/* Pukaar Live Shield Banner */}
      <div className={`rounded-3 p-3 p-md-4 mb-3 shadow-sm ${bannerCls}`}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <div className="small text-uppercase opacity-75 fw-semibold">
              Pukaar Live Shield · {activeIncident.shortCode} ·{' '}
              {activeIncident.emergencyTitle || activeIncident.category?.replace('_', ' ')}
            </div>
            <h1 className="h4 fw-bold mb-1">
              {activeIncident.status === 'resolved'
                ? 'Incident Resolved — Marked Safe'
                : activeIncident.status === 'arrived'
                ? `Unit ${activeIncident.assignedUnitName || ''} Has Arrived at Your Location`
                : activeIncident.assignedUnitName
                ? `Unit ${activeIncident.assignedUnitName} Responding${
                    etaRemainingSec !== null
                      ? ` · Live ETA ${fmtEta(etaRemainingSec)}`
                      : activeIncident.etaMinutes
                      ? ` (ETA ${activeIncident.etaMinutes}m)`
                      : ''
                  }`
                : 'Emergency Beacon Active — Streaming Live GPS to Dispatch'}
            </h1>
            <div className="small opacity-90">{activeIncident.address}</div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <StatusBadge status={activeIncident.status} />
            <button
              type="button"
              className="btn btn-light btn-sm fw-semibold"
              onClick={() => setFakeCallActive(true)}
            >
              <i className="bi bi-telephone-inbound-fill text-success me-1" />
              Escape Fake Call
            </button>
            <button
              type="button"
              className="btn btn-light btn-sm fw-semibold"
              onClick={() => setStealthActive(true)}
            >
              <i className="bi bi-calculator me-1" />
              Stealth Calc
            </button>
          </div>
        </div>

        {/* 5-Step Pukaar Live Shield Stepper */}
        <div className="row g-2 mt-3">
          {SHIELD_STEPS.map((st, idx) => {
            const done = idx <= currentStepIdx;
            const isCurrent = idx === currentStepIdx;
            return (
              <div key={st.key} className="col">
                <div
                  className={`rounded px-2 py-1 text-center small fw-semibold ${
                    done
                      ? isCurrent
                        ? 'bg-white text-dark shadow-sm'
                        : 'bg-white bg-opacity-75 text-dark'
                      : 'bg-white bg-opacity-25 text-white'
                  }`}
                >
                  {st.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <GuidancePanel category={activeIncident.category} />
        </div>

        <div className="col-12 col-lg-5 d-flex flex-column gap-3">
          <div className="card border shadow-sm">
            <div className="card-header bg-white fw-semibold py-2 d-flex justify-content-between align-items-center">
              <span>
                <i className="bi bi-broadcast text-danger me-2" />
                Live Moving Beacon
              </span>
              <span className="badge bg-success-subtle text-success border border-success-subtle">
                Streaming GPS
              </span>
            </div>
            <div className="card-body p-2">
              <SafetyMap
                center={[coords.lat, coords.lng]}
                zoom={14}
                height={210}
                userLocation={coords}
                userAccuracy={accuracy}
              />
            </div>
          </div>

          <div className="card border shadow-sm">
            <div className="card-body">
              <h3 className="h6 fw-bold mb-2">
                <i className="bi bi-camera-fill text-primary me-2" />
                Optional Scene Photo (Only If Safe)
              </h3>
              {activeIncident.imageUrl ? (
                <img
                  src={activeIncident.imageUrl}
                  alt="Attached scene"
                  className="img-fluid rounded border mb-2"
                  style={{ maxHeight: 160, width: '100%', objectFit: 'cover' }}
                />
              ) : (
                <p className="small text-secondary mb-2">
                  Helps responders assess damage or injury before arrival.
                </p>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="form-control form-control-sm"
                onChange={handlePhotoUpload}
                disabled={uploading || String(activeIncident._id).startsWith('offline-')}
              />
              {uploading && <small className="text-primary d-block mt-1">Uploading to Cloudinary…</small>}
            </div>
          </div>

          <div className="card border shadow-sm">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <h3 className="h6 fw-bold mb-0">Offline SMS Payload</h3>
                <span className="badge bg-light text-dark border">{smsText.length}/160 chars</span>
              </div>
              <textarea
                readOnly
                rows={2}
                className="form-control form-control-sm bg-light font-monospace mb-2"
                value={smsText}
              />
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary flex-grow-1"
                  onClick={handleCopySms}
                >
                  <i className="bi bi-clipboard me-1" />
                  Copy SMS
                </button>
                <a
                  href={`sms:?body=${encodeURIComponent(smsText)}`}
                  className="btn btn-sm btn-primary flex-grow-1"
                >
                  <i className="bi bi-chat-dots-fill me-1" />
                  Open SMS App
                </a>
              </div>
            </div>
          </div>

          {activeIncident.status !== 'resolved' && (
            <button
              type="button"
              className="btn btn-success btn-lg btn-3d w-100 fw-bold py-3 shadow-sm"
              onClick={handleResolveSafe}
              disabled={resolving}
            >
              <i className="bi bi-check-circle-fill me-2" />
              {resolving ? 'Updating…' : "I'm Safe — Resolve Alert"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
