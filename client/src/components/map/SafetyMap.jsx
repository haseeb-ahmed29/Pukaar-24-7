import { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function SafetyMap({
  center = [24.8607, 67.0011],
  zoom = 12,
  height = 420,
  userLocation = null,
  userAccuracy = null,
  safeHavens = [],
  hazards = [],
  incidents = [],
  breadcrumbs = [],
  showSosMarkers = false,
  onConfirmHazard = null,
  onSelectIncident = null,
  onMapClick = null,
}) {
  const mapRef = useRef(null);
  const containerRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    if (onMapClick) {
      map.on('click', (e) => onMapClick(e.latlng.lat, e.latlng.lng));
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && center) {
      mapRef.current.setView(center, mapRef.current.getZoom(), { animate: true });
    }
  }, [center[0], center[1]]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // User location pin (Green) + Accuracy radius
    if (userLocation?.lat && userLocation?.lng) {
      if (userAccuracy && userAccuracy > 0) {
        L.circle([userLocation.lat, userLocation.lng], {
          radius: Math.min(userAccuracy, 450),
          color: '#198754',
          fillColor: '#198754',
          fillOpacity: 0.12,
          weight: 1,
        }).addTo(group);
      }
      const icon = L.divIcon({
        className: '',
        html: '<div class="pkr-user-marker"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([userLocation.lat, userLocation.lng], { icon })
        .bindPopup(
          `<strong>Your Live Location</strong><br/>${
            userAccuracy ? `Accuracy: ±${userAccuracy}m` : 'GPS Reference Pin'
          }`
        )
        .addTo(group);
    }

    // Safe Walk Breadcrumb trail
    if (breadcrumbs.length > 1) {
      const pts = breadcrumbs.map((b) => [b.lat, b.lng]);
      L.polyline(pts, { color: '#0d6efd', weight: 4, opacity: 0.85, dashArray: '6 6' }).addTo(group);
    }

    // Verified Blue Safe Havens
    safeHavens.forEach((h) => {
      const coords = h.location?.coordinates;
      if (!coords) return;
      const [lng, lat] = coords;
      const icon = L.divIcon({
        className: '',
        html: '<div class="pkr-haven-marker"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
      const callHtml = h.phone
        ? `<a href="tel:${h.phone}" class="btn btn-sm btn-outline-primary me-1 mt-2">Call ${h.phone}</a>`
        : '';
      const popupHtml = `
        <div style="min-width:200px">
          <div class="badge bg-primary mb-1">${(h.category || 'safe haven').replace('_', ' ').toUpperCase()}</div>
          <div class="fw-bold">${h.name}</div>
          <div class="small text-muted">${h.address || 'Karachi'}</div>
          ${h.is24x7 ? '<span class="badge bg-success mt-1">24/7 Verified</span>' : ''}
          <div>${callHtml}<a href="${dirUrl}" target="_blank" rel="noreferrer" class="btn btn-sm btn-primary text-white mt-2">Directions</a></div>
        </div>
      `;
      L.marker([lat, lng], { icon }).bindPopup(popupHtml).addTo(group);
    });

    // Yellow Hazard circles + markers
    hazards.forEach((hz) => {
      const coords = hz.location?.coordinates;
      if (!coords) return;
      const [lng, lat] = coords;
      L.circle([lat, lng], {
        radius: hz.radiusMeters || 200,
        color: '#d39e00',
        fillColor: '#ffc107',
        fillOpacity: 0.22,
        weight: 2,
      }).addTo(group);

      const icon = L.divIcon({
        className: '',
        html: '<div class="pkr-hazard-marker"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const wrapper = document.createElement('div');
      wrapper.style.minWidth = '210px';
      wrapper.innerHTML = `
        <div class="badge bg-warning text-dark mb-1">${(hz.type || 'hazard').replace('_', ' ').toUpperCase()}</div>
        <div class="fw-bold">${hz.title}</div>
        <div class="small text-muted mb-1">${hz.description || ''}</div>
        ${hz.imageUrl ? `<img src="${hz.imageUrl}" alt="Hazard" style="width:100%;max-height:110px;object-fit:cover;border-radius:6px;margin:6px 0;" />` : ''}
        <div class="small text-secondary mb-2">${hz.address || ''}</div>
        <div class="d-flex justify-content-between align-items-center">
          <span class="small fw-semibold">Confirmations: ${hz.confirmations || 1}</span>
        </div>
      `;

      if (onConfirmHazard) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-sm btn-warning text-dark mt-2 w-100 fw-semibold';
        btn.textContent = 'Confirm Hazard (+1)';
        btn.onclick = () => onConfirmHazard(hz._id);
        wrapper.appendChild(btn);
      }

      L.marker([lat, lng], { icon }).bindPopup(wrapper).addTo(group);
    });

    // Red SOS markers + accuracy circle (Responder live view)
    if (showSosMarkers) {
      incidents
        .filter((inc) => ['active', 'dispatched', 'en_route', 'arrived'].includes(inc.status))
        .forEach((inc) => {
          const coords = inc.location?.coordinates;
          if (!coords) return;
          const [lng, lat] = coords;
          if (inc.accuracyMeters) {
            L.circle([lat, lng], {
              radius: Math.min(inc.accuracyMeters, 400),
              color: '#dc3545',
              fillColor: '#dc3545',
              fillOpacity: 0.1,
              weight: 1,
            }).addTo(group);
          }
          const icon = L.divIcon({
            className: '',
            html: '<div class="pkr-sos-marker"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });
          const wrapper = document.createElement('div');
          wrapper.style.minWidth = '210px';
          wrapper.innerHTML = `
            <div class="badge bg-danger mb-1">${inc.shortCode} · ${(inc.emergencyTitle || inc.category).toUpperCase()}</div>
            ${inc.stealthMode ? '<div class="badge bg-dark mb-1 ms-1">STEALTH</div>' : ''}
            <div class="fw-bold">${inc.reporterName || 'Citizen'} (${inc.bloodGroup || 'UNK'})</div>
            <div class="small text-muted">${inc.address || ''}</div>
            ${inc.accuracyMeters ? `<div class="small text-secondary">Live GPS ±${inc.accuracyMeters}m</div>` : ''}
          `;
          if (onSelectIncident) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-sm btn-danger mt-2 w-100';
            btn.textContent = 'Inspect & Dispatch';
            btn.onclick = () => onSelectIncident(inc);
            wrapper.appendChild(btn);
          }
          L.marker([lat, lng], { icon }).bindPopup(wrapper).addTo(group);
        });
    }
  }, [
    safeHavens,
    hazards,
    incidents,
    userLocation,
    userAccuracy,
    breadcrumbs,
    showSosMarkers,
    onConfirmHazard,
    onSelectIncident,
  ]);

  return (
    <div
      ref={containerRef}
      className="pkr-map-container"
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    />
  );
}
