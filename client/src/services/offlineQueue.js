import { CATEGORY_META } from '../data/guidancePlaybooks.js';

const QUEUE_KEY = 'pukaar247_offline_queue_v1';

export function makeClientRequestId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadOfflineQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return { incidents: [], hazards: [] };
    const parsed = JSON.parse(raw);
    return {
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : [],
      hazards: Array.isArray(parsed.hazards) ? parsed.hazards : [],
    };
  } catch {
    return { incidents: [], hazards: [] };
  }
}

export function saveOfflineQueue(queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore storage quota errors
  }
}

export function enqueueIncident(payload) {
  const queue = loadOfflineQueue();
  const item = {
    ...payload,
    clientRequestId: payload.clientRequestId || makeClientRequestId(),
    queuedAt: new Date().toISOString(),
  };
  queue.incidents.push(item);
  saveOfflineQueue(queue);
  return { queue, item };
}

export function enqueueHazard(payload) {
  const queue = loadOfflineQueue();
  const item = {
    ...payload,
    clientRequestId: payload.clientRequestId || makeClientRequestId(),
    queuedAt: new Date().toISOString(),
  };
  queue.hazards.push(item);
  saveOfflineQueue(queue);
  return { queue, item };
}

export function clearOfflineQueue() {
  const empty = { incidents: [], hazards: [] };
  saveOfflineQueue(empty);
  return empty;
}

/**
 * Generates a compact SMS payload guaranteed <= 160 characters for single-segment SMS.
 */
export function buildCompactSmsPayload({ category = 'medical', lat = 24.8607, lng = 67.0011, bloodGroup = 'Unknown', stealth = false }) {
  const meta = CATEGORY_META[category] || CATEGORY_META.medical;
  const latStr = Number(lat).toFixed(4);
  const lngStr = Number(lng).toFixed(4);
  const bg = bloodGroup || 'UNK';
  const modeTag = stealth ? ' SILENT' : '';
  const mapsUrl = `https://maps.google.com/?q=${latStr},${lngStr}`;
  const full = `PUKAAR247 SOS${modeTag}|${meta.shortLabel}|${latStr},${lngStr}|BG:${bg}|${mapsUrl}|Help needed`;
  return full.length <= 160 ? full : full.slice(0, 160);
}
