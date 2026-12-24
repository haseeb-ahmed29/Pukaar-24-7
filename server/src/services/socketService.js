import { getRepo } from '../store/repository.js';
import { reverseGeocode } from './geoService.js';

let ioInstance = null;
const lastGeocodeTime = new Map();

export function attachSocketIO(io) {
  ioInstance = io;
  io.on('connection', (socket) => {
    socket.on('join:role', ({ role, userId } = {}) => {
      if (role === 'responder' || role === 'admin') {
        socket.join('responders');
      } else if (role === 'citizen') {
        socket.join('citizens');
        if (userId) socket.join(`citizen:${userId}`);
      }
    });

    // Real-time Citizen live GPS streaming while SOS is active
    socket.on('citizen:location_update', async ({ incidentId, lat, lng, accuracy } = {}) => {
      try {
        if (!incidentId || lat === undefined || lng === undefined) return;
        const numLat = Number(lat);
        const numLng = Number(lng);
        if (Number.isNaN(numLat) || Number.isNaN(numLng)) return;

        const repo = getRepo();
        const existing = await repo.getIncidentById(incidentId);
        if (!existing || existing.status === 'resolved' || existing.status === 'cancelled') return;

        let nextAddress = existing.address;
        const now = Date.now();
        const lastGeo = lastGeocodeTime.get(incidentId) || 0;
        if (now - lastGeo > 10000) {
          lastGeocodeTime.set(incidentId, now);
          const geo = await reverseGeocode(numLat, numLng);
          if (geo?.address) nextAddress = geo.address;
        }

        const updated = await repo.updateIncident(incidentId, {
          location: { type: 'Point', coordinates: [numLng, numLat] },
          accuracyMeters: accuracy != null ? Math.round(Number(accuracy)) : existing.accuracyMeters,
          lastLocationAt: new Date(),
          address: nextAddress,
        });

        if (updated) {
          emitToResponders('incident:location_updated', updated);
          if (updated.userId) {
            emitEvent('incident:location_updated', updated, `citizen:${updated.userId}`);
          }
        }
      } catch (err) {
        console.warn('[Socket] citizen:location_update error:', err.message);
      }
    });
  });
}

export function getSocketCount() {
  return ioInstance ? ioInstance.engine.clientsCount : 0;
}

export function emitEvent(event, payload, room = null) {
  if (!ioInstance) return;
  if (room) {
    ioInstance.to(room).emit(event, payload);
  } else {
    ioInstance.emit(event, payload);
  }
}

export function emitToResponders(event, payload) {
  emitEvent(event, payload, 'responders');
}

export function emitIncidentCreated(incident, metrics) {
  emitToResponders('incident:created', incident);
  if (incident?.userId) {
    emitEvent('incident:created', incident, `citizen:${incident.userId}`);
  }
  if (metrics) emitToResponders('metrics:updated', metrics);
}

export function emitIncidentUpdated(incident, metrics) {
  emitEvent('incident:updated', incident);
  if (metrics) emitToResponders('metrics:updated', metrics);
}
