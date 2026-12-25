import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../services/api.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useApp } from '../context/AppContext.jsx';
import {
  startRepeatingAlarm,
  stopRepeatingAlarm,
  unlockAudioContext,
} from '../services/soundAlert.js';
import MetricCards from '../components/responder/MetricCards.jsx';
import TriageTable from '../components/responder/TriageTable.jsx';
import IncidentDrawer from '../components/responder/IncidentDrawer.jsx';
import SafetyMap from '../components/map/SafetyMap.jsx';

export default function ResponderDashboardPage() {
  const { socket } = useSocket();
  const { showToast } = useApp();

  const [incidents, setIncidents] = useState([]);
  const [units, setUnits] = useState([]);
  const [hazards, setHazards] = useState([]);
  const [safeHavens, setSafeHavens] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showMap, setShowMap] = useState(true);
  const [muted, setMuted] = useState(false);
  const [alarmRinging, setAlarmRinging] = useState(false);
  const [liveAlert, setLiveAlert] = useState(null);
  const knownIncidentIdsRef = useRef(null);

  const loadDashboard = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());

      const [iRes, uRes, mRes, hzRes, shRes] = await Promise.all([
        apiFetch(`/incidents?${qs.toString()}`, { portal: 'admin' }),
        apiFetch('/responders/units', { portal: 'admin' }),
        apiFetch('/responders/metrics', { portal: 'admin' }),
        apiFetch('/hazards', { portal: 'admin' }),
        apiFetch('/safehavens', { portal: 'admin' }),
      ]);
      const nextIncidents = iRes.incidents || [];

      // Trigger siren on newly arrived active SOS even during REST polling (Vercel serverless)
      if (knownIncidentIdsRef.current !== null && statusFilter === 'all' && !search.trim()) {
        const fresh = nextIncidents.find(
          (inc) => inc.status === 'active' && !knownIncidentIdsRef.current.has(inc._id)
        );
        if (fresh) {
          setLiveAlert(fresh);
          if (!muted) {
            startRepeatingAlarm();
            setAlarmRinging(true);
          }
          showToast(
            `NEW SOS: ${fresh.shortCode} (${fresh.emergencyTitle || fresh.category})`,
            'danger'
          );
        }
      }
      if (statusFilter === 'all' && !search.trim()) {
        knownIncidentIdsRef.current = new Set(nextIncidents.map((x) => x._id));
      }

      setIncidents(nextIncidents);
      setUnits(uRes.units || []);
      setMetrics(mRes.metrics || null);
      setHazards(hzRes.hazards || []);
      setSafeHavens(shRes.safeHavens || []);
    } catch {
      // keep polling resilient
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadDashboard();
    return () => stopRepeatingAlarm();
  }, [loadDashboard]);

  const silenceAlarm = useCallback(() => {
    stopRepeatingAlarm();
    setAlarmRinging(false);
  }, []);

  useEffect(() => {
    const interval = setInterval(loadDashboard, 5000);
    if (!socket) return () => clearInterval(interval);

    const onCreated = (inc) => {
      setLiveAlert(inc);
      if (!muted) {
        startRepeatingAlarm();
        setAlarmRinging(true);
      }
      showToast(
        `NEW SOS: ${inc.shortCode} (${inc.emergencyTitle || inc.category})`,
        'danger'
      );
      loadDashboard();
    };
    const onUpdated = (inc) => {
      setSelected((cur) => (cur?._id === inc._id ? inc : cur));
      setIncidents((prev) => prev.map((x) => (x._id === inc._id ? inc : x)));
      loadDashboard();
    };
    const onLocationUpdated = (inc) => {
      setSelected((cur) => (cur?._id === inc._id ? inc : cur));
      setIncidents((prev) => prev.map((x) => (x._id === inc._id ? inc : x)));
    };
    const onMetrics = (m) => setMetrics(m);
    const onHazard = () => loadDashboard();

    socket.on('incident:created', onCreated);
    socket.on('incident:updated', onUpdated);
    socket.on('incident:location_updated', onLocationUpdated);
    socket.on('metrics:updated', onMetrics);
    socket.on('hazard:created', onHazard);
    socket.on('safewalk:started', onHazard);
    socket.on('safewalk:resolved', onHazard);

    return () => {
      clearInterval(interval);
      socket.off('incident:created', onCreated);
      socket.off('incident:updated', onUpdated);
      socket.off('incident:location_updated', onLocationUpdated);
      socket.off('metrics:updated', onMetrics);
      socket.off('hazard:created', onHazard);
      socket.off('safewalk:started', onHazard);
      socket.off('safewalk:resolved', onHazard);
    };
  }, [socket, muted, loadDashboard, showToast]);

  const handleToggleSound = () => {
    unlockAudioContext();
    setMuted((m) => {
      const next = !m;
      if (next) silenceAlarm();
      return next;
    });
  };

  const handleAssign = async (incidentId, unitId, etaMinutes) => {
    silenceAlarm();
    const res = await apiFetch(`/incidents/${incidentId}/assign`, {
      method: 'PATCH',
      portal: 'admin',
      body: JSON.stringify({ unitId, etaMinutes }),
    });
    setSelected(res.incident);
    showToast(`Unit ${res.incident.assignedUnitName} dispatched (ETA ${etaMinutes}m).`, 'primary');
    loadDashboard();
  };

  const handleTransition = async (incidentId, status, note) => {
    silenceAlarm();
    const res = await apiFetch(`/incidents/${incidentId}/status`, {
      method: 'PATCH',
      portal: 'admin',
      body: JSON.stringify({ status, note, actor: 'responder' }),
    });
    setSelected(res.incident);
    showToast(
      `Incident updated to ${status.replace('_', ' ').toUpperCase()}.`,
      status === 'resolved' ? 'success' : 'primary'
    );
    loadDashboard();
  };

  return (
    <div className="container-fluid px-0 pkr-animate-in">
      {/* Pulsing Red Live SOS Banner + Acknowledge/Silence */}
      {liveAlert && (
        <div
          className="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2 shadow-sm mb-3 pkr-alert-pulse"
          role="alert"
        >
          <div>
            <i className="bi bi-bell-fill me-2" />
            <strong>INCOMING {liveAlert.stealthMode ? 'STEALTH ' : ''}SOS:</strong>{' '}
            {liveAlert.shortCode} · {liveAlert.emergencyTitle || liveAlert.category} —{' '}
            {liveAlert.reporterName} ({liveAlert.address})
          </div>
          <div className="d-flex gap-2">
            {alarmRinging && (
              <button type="button" className="btn btn-sm btn-warning fw-bold" onClick={silenceAlarm}>
                <i className="bi bi-volume-mute-fill me-1" />
                Acknowledge &amp; Silence Alarm
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                silenceAlarm();
                setSelected(liveAlert);
                setLiveAlert(null);
              }}
            >
              Inspect Now
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={() => {
                silenceAlarm();
                setLiveAlert(null);
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h4 fw-bold mb-0">Responder Command Center</h1>
          <small className="text-body-secondary">
            Real-time auto-prioritized dispatch triage · Live GPS beacon tracking
          </small>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          {alarmRinging && (
            <button type="button" className="btn btn-sm btn-warning btn-3d fw-bold" onClick={silenceAlarm}>
              <i className="bi bi-bell-slash-fill me-1" />
              Silence Alarm
            </button>
          )}
          <button
            type="button"
            className={`btn btn-sm btn-3d ${muted ? 'btn-outline-secondary' : 'btn-outline-danger'}`}
            onClick={handleToggleSound}
            title="Enable or mute Web Audio emergency siren"
          >
            <i className={`bi ${muted ? 'bi-volume-mute-fill' : 'bi-volume-up-fill'} me-1`} />
            {muted ? 'Sound Muted' : 'Siren Ready'}
          </button>
          <button
            type="button"
            className={`btn btn-sm btn-3d ${showMap ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setShowMap((v) => !v)}
          >
            <i className="bi bi-map-fill me-1" />
            {showMap ? 'Hide Map' : 'Show Map'}
          </button>
        </div>
      </div>

      <MetricCards metrics={metrics} />

      <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
        <div className="btn-group btn-group-sm flex-wrap" role="group">
          {['all', 'active', 'dispatched', 'en_route', 'arrived', 'resolved'].map((st) => (
            <button
              key={st}
              type="button"
              className={`btn ${statusFilter === st ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'all' ? 'All' : st.replace('_', ' ').toUpperCase()}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="form-control form-control-sm"
          style={{ maxWidth: 260 }}
          placeholder="Search code, citizen, or area..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="row g-3">
        <div className={selected ? 'col-12 col-xl-8' : 'col-12'}>
          <TriageTable
            incidents={incidents}
            selectedId={selected?._id}
            onSelect={(inc) => {
              silenceAlarm();
              setSelected(inc);
            }}
          />

          {showMap && (
            <div className="card border shadow-sm mt-3">
              <div className="card-header fw-semibold py-2 d-flex justify-content-between">
                <span>
                  <i className="bi bi-radar text-danger me-2" />
                  Live Dispatch Map (Pulsing Red SOS · Blue Safe Havens · Yellow Hazards)
                </span>
                <span className="badge pkr-surface-alt border">
                  {incidents.filter((i) => i.status === 'active').length} Open SOS
                </span>
              </div>
              <div className="card-body p-2">
                <SafetyMap
                  center={[24.8607, 67.035]}
                  zoom={12}
                  height={340}
                  safeHavens={safeHavens}
                  hazards={hazards}
                  incidents={incidents}
                  showSosMarkers
                  onSelectIncident={(inc) => {
                    silenceAlarm();
                    setSelected(inc);
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {selected && (
          <div className="col-12 col-xl-4 pkr-animate-in">
            <IncidentDrawer
              incident={selected}
              units={units}
              onClose={() => setSelected(null)}
              onAssign={handleAssign}
              onTransition={handleTransition}
            />
          </div>
        )}
      </div>
    </div>
  );
}
