import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useGeo } from '../context/GeoContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { apiFetch } from '../services/api.js';
import SafetyMap from '../components/map/SafetyMap.jsx';

const DURATION_OPTIONS = [
  { label: '15s Demo', seconds: 15, demo: true },
  { label: '5 min', seconds: 300, demo: false },
  { label: '10 min', seconds: 600, demo: false },
  { label: '15 min', seconds: 900, demo: false },
  { label: '30 min', seconds: 1800, demo: false },
];

const DEST_PRESETS = ['Home (Gulshan)', 'University Gate', 'Teen Talwar Clifton', 'Bus Stop'];

function formatTimer(secs) {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function SafeWalkPage() {
  const { authUser, setActiveIncident, setPage, showToast } = useApp();
  const { coords } = useGeo();
  const { socket } = useSocket();

  const [destination, setDestination] = useState('Hostel Gate B, Gulshan');
  const [selectedDuration, setSelectedDuration] = useState(DURATION_OPTIONS[0]);
  const [session, setSession] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);

  // Restore any active Safe Walk on mount
  useEffect(() => {
    const uid = authUser?._id || 'demo-citizen';
    apiFetch(`/safewalk/active?userId=${uid}`, { portal: 'citizen' })
      .then((res) => {
        const active = res.sessions?.[0];
        if (active) {
          setSession(active);
          const left = Math.max(
            0,
            Math.ceil((new Date(active.deadlineAt).getTime() - Date.now()) / 1000)
          );
          setRemaining(left);
        }
      })
      .catch(() => {});
  }, [authUser]);

  // Listen for server-side escalation event
  useEffect(() => {
    if (!socket) return;
    const onEscalated = ({ session: escSession, incident }) => {
      if (!session || escSession?._id === session._id) {
        setSession(null);
        setRemaining(0);
        if (incident) {
          setActiveIncident(incident);
          showToast('Safe Walk expired! Automated Red SOS triggered.', 'danger');
          setPage('active-sos');
        }
      }
    };
    socket.on('safewalk:escalated', onEscalated);
    return () => socket.off('safewalk:escalated', onEscalated);
  }, [socket, session, setActiveIncident, setPage, showToast]);

  // Client countdown synced to deadlineAt
  useEffect(() => {
    if (!session || session.status !== 'active') return;
    const tick = setInterval(async () => {
      const left = Math.max(
        0,
        Math.ceil((new Date(session.deadlineAt).getTime() - Date.now()) / 1000)
      );
      setRemaining(left);
      if (left <= 0) {
        clearInterval(tick);
        try {
          const res = await apiFetch(`/safewalk/${session._id}/escalate-now`, {
            method: 'POST',
          });
          if (res.incident) {
            setSession(null);
            setActiveIncident(res.incident);
            showToast('Safe Walk timer reached 00:00 — Auto-SOS triggered!', 'danger');
            setPage('active-sos');
          }
        } catch {
          // watchdog handles server-side escalation too
        }
      }
    }, 500);
    return () => clearInterval(tick);
  }, [session, setActiveIncident, setPage, showToast]);

  const handleStart = async () => {
    setBusy(true);
    try {
      const res = await apiFetch('/safewalk', {
        method: 'POST',
        portal: 'citizen',
        body: JSON.stringify({
          userId: authUser?._id || 'demo-citizen',
          destinationLabel: destination.trim() || 'Destination',
          durationSeconds: selectedDuration.seconds,
          isDemoMode: selectedDuration.demo,
          lat: coords.lat,
          lng: coords.lng,
        }),
      });
      setSession(res.session);
      setRemaining(selectedDuration.seconds);
      showToast(
        selectedDuration.demo
          ? '15s Judge Demo Safe Walk started!'
          : 'Safe Walk countdown active.',
        'primary'
      );
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckInSafe = async () => {
    if (!session) return;
    setBusy(true);
    try {
      await apiFetch(`/safewalk/${session._id}/checkin`, { method: 'POST' });
      setSession(null);
      setRemaining(0);
      showToast("Checked in safe! No emergency alert triggered.", 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!session) return;
    setBusy(true);
    try {
      await apiFetch(`/safewalk/${session._id}/cancel`, { method: 'POST' });
      setSession(null);
      setRemaining(0);
      showToast('Safe Walk cancelled.', 'secondary');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const handleEscalateNow = async () => {
    if (!session) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/safewalk/${session._id}/escalate-now`, { method: 'POST' });
      if (res.incident) {
        setSession(null);
        setActiveIncident(res.incident);
        setPage('active-sos');
      }
    } finally {
      setBusy(false);
    }
  };

  const pct = session ? Math.max(0, Math.min(100, (remaining / session.durationSeconds) * 100)) : 100;
  const barColor = remaining <= 10 ? 'bg-danger' : pct <= 30 ? 'bg-warning' : 'bg-success';

  return (
    <div className="container-fluid px-0" style={{ maxWidth: 960 }}>
      <div className="mb-3">
        <h1 className="h4 fw-bold mb-1">
          <i className="bi bi-clock-history text-primary me-2" />
          Smart "Safe Walk" Dead-Man&apos;s Switch
        </h1>
        <p className="text-secondary small mb-0">
          Set a countdown timer. If you don&apos;t tap the Green &ldquo;I&apos;m Safe&rdquo; button before it expires, the server automatically triggers a Red Critical SOS with your last GPS location.
        </p>
      </div>

      {!session ? (
        <div className="card border shadow-sm">
          <div className="card-body p-4">
            <div className="mb-3">
              <label className="form-label fw-semibold">Where are you heading?</label>
              <input
                type="text"
                className="form-control form-control-lg"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g., Hostel Gate B, Clifton Block 5..."
              />
              <div className="d-flex flex-wrap gap-2 mt-2">
                {DEST_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill"
                    onClick={() => setDestination(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="form-label fw-semibold">Select Countdown Duration</label>
              <div className="d-flex flex-wrap gap-2">
                {DURATION_OPTIONS.map((opt) => {
                  const active = selectedDuration.seconds === opt.seconds;
                  return (
                    <button
                      key={opt.seconds}
                      type="button"
                      className={`btn px-3 py-2 fw-semibold ${
                        opt.demo
                          ? active
                            ? 'btn-warning'
                            : 'btn-outline-warning text-dark'
                          : active
                          ? 'btn-primary'
                          : 'btn-outline-primary'
                      }`}
                      onClick={() => setSelectedDuration(opt)}
                    >
                      {opt.demo && <i className="bi bi-lightning-fill me-1" />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {selectedDuration.demo && (
                <div className="small text-secondary mt-2">
                  <i className="bi bi-info-circle me-1" />
                  <strong>15s Judge Demo Mode:</strong> Let the countdown reach <code>00:00</code> to watch the server automatically trigger a live Red SOS in the Responder Command Center.
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg btn-3d w-100 fw-bold py-3"
              onClick={handleStart}
              disabled={busy}
            >
              <i className="bi bi-play-circle-fill me-2" />
              {busy ? 'Starting…' : `Start Safe Walk (${selectedDuration.label})`}
            </button>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          <div className="col-12 col-lg-7">
            <div className="card border shadow-sm h-100">
              <div className="card-body p-4 text-center">
                <span className={`badge ${session.isDemoMode ? 'bg-warning text-dark' : 'bg-primary'} mb-2`}>
                  {session.isDemoMode ? '15s Judge Demo Active' : 'Safe Walk Monitoring Active'}
                </span>
                <div className="small text-secondary">Destination: <strong>{session.destinationLabel}</strong></div>

                <div
                  className={`display-1 fw-bold my-3 font-monospace ${
                    remaining <= 10 ? 'text-danger' : ''
                  }`}
                >
                  {formatTimer(remaining)}
                </div>

                <div className="progress mb-4" style={{ height: 18 }}>
                  <div
                    className={`progress-bar progress-bar-striped progress-bar-animated ${barColor}`}
                    role="progressbar"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-success btn-lg btn-3d w-100 fw-bold py-3 mb-3 shadow-sm"
                  onClick={handleCheckInSafe}
                  disabled={busy}
                >
                  <i className="bi bi-check-circle-fill me-2" />
                  I&apos;m Safe — Check In Now
                </button>

                <div className="d-flex gap-2 justify-content-center">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-3d"
                    onClick={handleCancel}
                    disabled={busy}
                  >
                    Cancel Walk
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-3d"
                    onClick={handleEscalateNow}
                    disabled={busy}
                  >
                    Trigger SOS Now
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="card border shadow-sm h-100">
              <div className="card-header bg-white fw-semibold py-2">
                <i className="bi bi-geo-alt-fill text-success me-2" />
                Live GPS Trail
              </div>
              <div className="card-body p-2">
                <SafetyMap
                  center={[coords.lat, coords.lng]}
                  zoom={14}
                  height={320}
                  userLocation={coords}
                  breadcrumbs={session.breadcrumbs || []}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
