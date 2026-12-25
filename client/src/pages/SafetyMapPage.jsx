import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../services/api.js';
import { useGeo } from '../context/GeoContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useApp } from '../context/AppContext.jsx';
import SafetyMap from '../components/map/SafetyMap.jsx';
import HazardModal from '../components/map/HazardModal.jsx';
import SafeHavenCard from '../components/map/SafeHavenCard.jsx';

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function SafetyMapPage() {
  const { coords, accuracy, address } = useGeo();
  const { socket } = useSocket();
  const { role, portal, showToast } = useApp();

  const [safeHavens, setSafeHavens] = useState([]);
  const [hazards, setHazards] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [filter, setFilter] = useState('all');
  const [showHazardModal, setShowHazardModal] = useState(false);
  const [pinCoords, setPinCoords] = useState(coords);
  const [discovering, setDiscovering] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [hRes, hzRes] = await Promise.all([
        apiFetch('/safehavens'),
        apiFetch('/hazards'),
      ]);
      setSafeHavens(hRes.safeHavens || []);
      setHazards(hzRes.hazards || []);
      if (role === 'responder') {
        const iRes = await apiFetch('/incidents', { portal });
        setIncidents(iRes.incidents || []);
      }
    } catch {
      // ignore initial offline error
    }
  }, [role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!socket) return;
    const onHazard = () => loadAll();
    socket.on('hazard:created', onHazard);
    socket.on('hazard:updated', onHazard);
    socket.on('incident:created', onHazard);
    return () => {
      socket.off('hazard:created', onHazard);
      socket.off('hazard:updated', onHazard);
      socket.off('incident:created', onHazard);
    };
  }, [socket, loadAll]);

  const filteredHavens = useMemo(() => {
    if (filter === 'hazards') return [];
    const list = filter === 'all' ? safeHavens : safeHavens.filter((h) => h.category === filter);
    return list
      .map((h) => {
        const [lng, lat] = h.location?.coordinates || [67.0011, 24.8607];
        return { ...h, distanceKm: haversineKm(coords.lat, coords.lng, lat, lng) };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [safeHavens, filter, coords]);

  const visibleHazards = filter === 'all' || filter === 'hazards' ? hazards : [];

  const handleConfirmHazard = async (id) => {
    try {
      await apiFetch(`/hazards/${id}/confirm`, { method: 'PATCH' });
      showToast('Hazard confirmed (+1).', 'warning');
      loadAll();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleDiscoverNearby = async () => {
    setDiscovering(true);
    try {
      const res = await apiFetch('/safehavens/discover', {
        method: 'POST',
        body: JSON.stringify({ lat: coords.lat, lng: coords.lng }),
      });
      setSafeHavens(res.safeHavens || []);
      showToast(
        res.message || `Discovered ${res.addedCount || 0} new Safe Havens (${res.provider}).`,
        'primary'
      );
    } catch (err) {
      showToast(err.message, 'warning');
    } finally {
      setDiscovering(false);
    }
  };

  return (
    <div className="container-fluid px-0">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h4 fw-bold mb-0">Karachi Hazard &amp; Safe Haven Map</h1>
          <small className="text-secondary">
            <span className="text-primary fw-semibold">Blue</span> = Verified Safe Havens ·{' '}
            <span className="text-warning fw-semibold">Yellow</span> = Community Hazards
            {role === 'responder' && (
              <>
                {' '}
                · <span className="text-danger fw-semibold">Red</span> = Active SOS
              </>
            )}
          </small>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-primary btn-sm btn-3d fw-semibold"
            onClick={handleDiscoverNearby}
            disabled={discovering}
          >
            <i className="bi bi-compass me-1" />
            {discovering ? 'Searching…' : 'Refresh Nearby'}
          </button>
          <button
            type="button"
            className="btn btn-warning btn-sm btn-3d fw-bold"
            onClick={() => {
              setPinCoords(coords);
              setShowHazardModal(true);
            }}
          >
            <i className="bi bi-exclamation-triangle-fill me-1" />
            Report Hazard
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="d-flex flex-wrap gap-2 mb-3">
        {[
          { id: 'all', label: 'All Layers' },
          { id: 'hospital', label: 'Hospitals' },
          { id: 'police', label: 'Police Stations' },
          { id: 'shelter', label: '24/7 Shelters' },
          { id: 'fire_station', label: 'Fire Stations' },
          { id: 'hazards', label: `Active Hazards (${hazards.length})` },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            className={`btn btn-sm rounded-pill fw-semibold ${
              f.id === 'hazards'
                ? filter === f.id
                  ? 'btn-warning'
                  : 'btn-outline-warning text-dark'
                : filter === f.id
                ? 'btn-primary'
                : 'btn-outline-secondary'
            }`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-8">
          <SafetyMap
            center={[coords.lat, coords.lng]}
            zoom={12}
            height={500}
            userLocation={coords}
            userAccuracy={accuracy}
            safeHavens={filteredHavens}
            hazards={visibleHazards}
            incidents={incidents}
            showSosMarkers={role === 'responder'}
            onConfirmHazard={handleConfirmHazard}
            onMapClick={(lat, lng) => {
              setPinCoords({ lat, lng });
              showToast('Pin updated! Click Report Hazard to place an alert there.', 'primary');
            }}
          />
          <small className="text-muted d-block mt-1">
            Tip: Click anywhere on the map to move the hazard report pin before clicking &ldquo;Report Hazard&rdquo;.
          </small>
        </div>

        <div className="col-12 col-lg-4">
          <div className="card border shadow-sm">
            <div className="card-header bg-white fw-bold py-2">
              <i className="bi bi-hospital text-primary me-2" />
              Nearest Verified Safe Havens
            </div>
            <div className="card-body overflow-auto" style={{ maxHeight: 465 }}>
              {filteredHavens.length === 0 ? (
                <div className="small text-secondary text-center py-4">
                  Showing Hazards layer only. Switch to All Layers to view Safe Havens.
                </div>
              ) : (
                filteredHavens.slice(0, 6).map((h) => (
                  <SafeHavenCard key={h._id} haven={h} distanceKm={h.distanceKm} />
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <HazardModal
        show={showHazardModal}
        onClose={() => setShowHazardModal(false)}
        coords={pinCoords}
        address={address}
        onCreated={() => loadAll()}
      />
    </div>
  );
}
