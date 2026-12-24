import { getRepo } from '../store/repository.js';
import { computePriorityScore, defaultSeverityForCategory } from '../services/triageEngine.js';
import { reverseGeocode, discoverNearbyPlaces } from '../services/geoService.js';
import { deleteImage, isCloudinaryReady, uploadImageBuffer } from '../services/cloudinaryService.js';
import {
  emitEvent,
  emitIncidentCreated,
  emitIncidentUpdated,
  emitToResponders,
} from '../services/socketService.js';
import { checkExpiredSafeWalks, escalateSafeWalkSession } from '../services/safeWalkWatchdog.js';
import { sanitizeUser } from '../middleware/auth.js';

function makeShortCode() {
  return `PKR-${Math.floor(1000 + Math.random() * 9000)}`;
}

const CATEGORY_TITLES = {
  medical: 'Medical Emergency / Severe Injury',
  street_crime: 'Street Crime / Snatching / Robbery',
  harassment: 'Harassment / Unsafe Following',
  security: 'Security / Immediate Threat',
  fire: 'Fire / Gas Leak',
  road_accident: 'Road Traffic Accident',
  domestic: 'Domestic / Family Emergency',
  vehicle_breakdown: 'Vehicle Breakdown in Unsafe Area',
  stranded_night: 'Lost / Stranded at Night',
  flood_hazard: 'Flood / Natural Hazard',
  safewalk_timeout: 'Safe Walk Auto-SOS',
  custom: 'Custom Emergency',
};

// ─── Profile / ICE Card ───────────────────────────────────────────────────────
export async function getProfile(req, res, next) {
  try {
    const targetId = req.params.id === 'me' && req.auth ? req.auth.sub : req.params.id || 'demo-citizen';
    const profile = await getRepo().getProfile(targetId);
    if (!profile) return res.status(404).json({ ok: false, error: 'Profile not found' });
    res.json({ ok: true, profile: sanitizeUser(profile) });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const allowed = [
      'fullName',
      'phone',
      'bloodGroup',
      'allergies',
      'medicalConditions',
      'medications',
      'emergencyContacts',
      'organDonor',
      'preferredDisguise',
      'homeAddress',
    ];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    const targetId = req.params.id === 'me' && req.auth ? req.auth.sub : req.params.id || 'demo-citizen';
    const profile = await getRepo().updateProfile(targetId, updates);
    res.json({ ok: true, profile: sanitizeUser(profile) });
  } catch (err) {
    next(err);
  }
}

export async function uploadProfileAvatar(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ ok: false, error: 'No image file provided.' });
    if (!isCloudinaryReady()) {
      return res.status(503).json({ ok: false, error: 'Cloudinary image storage is not configured.' });
    }
    const repo = getRepo();
    const id = req.params.id === 'me' && req.auth ? req.auth.sub : req.params.id || 'demo-citizen';
    const current = await repo.getProfile(id);
    const uploaded = await uploadImageBuffer(req.file.buffer, 'pukaar247/avatars');
    if (current?.imagePublicId) await deleteImage(current.imagePublicId);
    const profile = await repo.updateProfile(id, uploaded);
    res.json({ ok: true, profile: sanitizeUser(profile), ...uploaded });
  } catch (err) {
    next(err);
  }
}

// ─── Incidents (SOS) ──────────────────────────────────────────────────────────
async function buildAndCreateIncident(payload, sourceOverride = null, authUser = null) {
  const repo = getRepo();
  if (payload.clientRequestId) {
    const existing = await repo.findIncidentByClientRequestId(payload.clientRequestId);
    if (existing) return { incident: existing, deduplicated: true };
  }

  const lat = Number(payload.lat ?? payload.location?.coordinates?.[1] ?? 24.8607);
  const lng = Number(payload.lng ?? payload.location?.coordinates?.[0] ?? 67.0011);
  const category = payload.category || 'medical';
  const severity = payload.severity || defaultSeverityForCategory(category);
  const stealthMode = Boolean(payload.stealthMode);
  const userId = authUser?.sub || payload.userId || 'demo-citizen';

  const profile = await repo.getProfile(userId);
  let address = payload.address || '';
  if (!address) {
    const geo = await reverseGeocode(lat, lng);
    address = geo.address;
  }

  const source = sourceOverride || (stealthMode ? 'stealth' : payload.source || 'one_tap');
  const emergencyTitle =
    payload.emergencyTitle || CATEGORY_TITLES[category] || 'Emergency SOS';

  const incidentData = {
    shortCode: makeShortCode(),
    clientRequestId: payload.clientRequestId || undefined,
    userId: String(profile?._id || userId),
    reporterName: payload.reporterName || profile?.fullName || 'Citizen',
    reporterPhone: payload.reporterPhone || profile?.phone || '',
    bloodGroup: payload.bloodGroup || profile?.bloodGroup || 'Unknown',
    reporterAvatarUrl: profile?.imageUrl || '',
    allergies: profile?.allergies || [],
    medicalConditions: profile?.medicalConditions || [],
    emergencyContactPhone:
      profile?.emergencyContacts?.find((c) => c.isPrimary)?.phone ||
      profile?.emergencyContacts?.[0]?.phone ||
      '',
    category,
    emergencyTitle,
    severity,
    status: 'active',
    source,
    stealthMode,
    location: { type: 'Point', coordinates: [lng, lat] },
    accuracyMeters: payload.accuracyMeters != null ? Math.round(Number(payload.accuracyMeters)) : null,
    lastLocationAt: new Date(),
    address,
    notes: payload.notes || '',
    imageUrl: '',
    imagePublicId: '',
    statusHistory: [
      {
        status: 'active',
        timestamp: new Date(),
        note: stealthMode
          ? `Silent Stealth SOS (${emergencyTitle})`
          : source === 'offline_sync'
          ? `Offline-queued SOS synced (${emergencyTitle})`
          : `${emergencyTitle} SOS triggered`,
        actor: 'citizen',
      },
    ],
  };
  incidentData.priorityScore = computePriorityScore(incidentData);

  const incident = await repo.createIncident(incidentData);
  const metrics = await repo.getMetrics();
  emitIncidentCreated(incident, metrics);
  return { incident, deduplicated: false };
}

export async function createIncident(req, res, next) {
  try {
    const { incident, deduplicated } = await buildAndCreateIncident(req.body, null, req.auth);
    res.status(deduplicated ? 200 : 201).json({ ok: true, incident, deduplicated });
  } catch (err) {
    next(err);
  }
}

export async function syncOfflineBatch(req, res, next) {
  try {
    const repo = getRepo();
    const { incidents = [], hazards = [] } = req.body || {};
    const syncedIncidents = [];
    const syncedHazards = [];

    for (const item of incidents) {
      const result = await buildAndCreateIncident(item, 'offline_sync', req.auth);
      syncedIncidents.push(result.incident);
    }

    for (const hz of hazards) {
      if (hz.clientRequestId) {
        const existing = await repo.findHazardByClientRequestId(hz.clientRequestId);
        if (existing) {
          syncedHazards.push(existing);
          continue;
        }
      }
      const lat = Number(hz.lat ?? 24.8607);
      const lng = Number(hz.lng ?? 67.0011);
      const geo = hz.address ? { address: hz.address } : await reverseGeocode(lat, lng);
      const created = await repo.createHazard({
        type: hz.type || 'unsafe_zone',
        title: hz.title || 'Offline Hazard Report',
        description: hz.description || '',
        severity: hz.severity || 'medium',
        location: { type: 'Point', coordinates: [lng, lat] },
        address: geo.address,
        radiusMeters: Number(hz.radiusMeters) || 200,
        reportedBy: hz.reportedBy || 'Offline Citizen',
        clientRequestId: hz.clientRequestId || undefined,
      });
      syncedHazards.push(created);
      emitEvent('hazard:created', created);
    }

    const metrics = await repo.getMetrics();
    emitToResponders('metrics:updated', metrics);

    res.json({
      ok: true,
      syncedIncidents,
      syncedHazards,
      counts: { incidents: syncedIncidents.length, hazards: syncedHazards.length },
    });
  } catch (err) {
    next(err);
  }
}

export async function listIncidents(req, res, next) {
  try {
    await checkExpiredSafeWalks();
    const { status, category, search, mine } = req.query;
    const userId = mine === 'true' && req.auth ? req.auth.sub : undefined;
    const incidents = await getRepo().listIncidents({ status, category, search, userId });
    res.json({ ok: true, incidents });
  } catch (err) {
    next(err);
  }
}

export async function updateIncidentLocation(req, res, next) {
  try {
    const { lat, lng, accuracy } = req.body || {};
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (Number.isNaN(numLat) || Number.isNaN(numLng)) {
      return res.status(400).json({ ok: false, error: 'Valid lat and lng are required.' });
    }
    const repo = getRepo();
    const existing = await repo.getIncidentById(req.params.id);
    if (!existing) return res.status(404).json({ ok: false, error: 'Incident not found' });
    if (existing.status === 'resolved' || existing.status === 'cancelled') {
      return res.json({ ok: true, incident: existing });
    }
    const updated = await repo.updateIncident(req.params.id, {
      location: { type: 'Point', coordinates: [numLng, numLat] },
      accuracyMeters: accuracy != null ? Math.round(Number(accuracy)) : existing.accuracyMeters,
      lastLocationAt: new Date(),
    });
    if (updated) {
      emitToResponders('incident:location_updated', updated);
    }
    res.json({ ok: true, incident: updated });
  } catch (err) {
    next(err);
  }
}

export async function getIncident(req, res, next) {
  try {
    const incident = await getRepo().getIncidentById(req.params.id);
    if (!incident) return res.status(404).json({ ok: false, error: 'Incident not found' });
    res.json({ ok: true, incident });
  } catch (err) {
    next(err);
  }
}

export async function updateIncidentStatus(req, res, next) {
  try {
    const { status, note, actor } = req.body;
    const allowed = ['active', 'dispatched', 'en_route', 'arrived', 'resolved', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ ok: false, error: 'Invalid status value.' });
    }

    const isResponder = req.auth && (req.auth.role === 'admin' || req.auth.role === 'responder');
    if (!isResponder && status !== 'resolved' && status !== 'cancelled') {
      return res.status(403).json({
        ok: false,
        error: 'Only authorized Responders/Admins can dispatch or advance response stages.',
      });
    }

    const resolvedActor = actor || (isResponder ? 'responder' : 'citizen');
    const repo = getRepo();
    const updated = await repo.updateIncident(req.params.id, (cur) => {
      const history = Array.isArray(cur.statusHistory) ? [...cur.statusHistory] : [];
      history.push({
        status,
        timestamp: new Date(),
        note: note || `Status updated to ${status.replace('_', ' ')}`,
        actor: resolvedActor,
      });
      const nextDoc = {
        ...cur,
        status,
        statusHistory: history,
        resolvedAt: status === 'resolved' ? new Date() : cur.resolvedAt,
      };
      nextDoc.priorityScore = computePriorityScore(nextDoc);
      return nextDoc;
    });
    if (!updated) return res.status(404).json({ ok: false, error: 'Incident not found' });

    if ((status === 'resolved' || status === 'cancelled') && updated.assignedUnitId) {
      await repo.updateResponderUnit(updated.assignedUnitId, { status: 'available' });
    }

    const metrics = await repo.getMetrics();
    emitIncidentUpdated(updated, metrics);
    res.json({ ok: true, incident: updated });
  } catch (err) {
    next(err);
  }
}

export async function assignIncidentUnit(req, res, next) {
  try {
    const { unitId, etaMinutes = 6 } = req.body;
    const repo = getRepo();
    const unit = await repo.getResponderUnitById(unitId);
    if (!unit) return res.status(404).json({ ok: false, error: 'Responder unit not found' });

    const mins = Math.max(1, Number(etaMinutes) || 6);
    const etaTargetAt = new Date(Date.now() + mins * 60 * 1000);

    const updated = await repo.updateIncident(req.params.id, (cur) => {
      const history = Array.isArray(cur.statusHistory) ? [...cur.statusHistory] : [];
      history.push({
        status: 'dispatched',
        timestamp: new Date(),
        note: `Assigned ${unit.callSign} (${unit.unitType}) — ETA ${mins} min`,
        actor: 'responder',
      });
      const nextDoc = {
        ...cur,
        assignedUnitId: String(unit._id),
        assignedUnitName: unit.callSign,
        etaMinutes: mins,
        etaTargetAt,
        status: cur.status === 'active' ? 'dispatched' : cur.status,
        statusHistory: history,
      };
      nextDoc.priorityScore = computePriorityScore(nextDoc);
      return nextDoc;
    });
    if (!updated) return res.status(404).json({ ok: false, error: 'Incident not found' });

    await repo.updateResponderUnit(unit._id, { status: 'dispatched' });
    const metrics = await repo.getMetrics();
    emitIncidentUpdated(updated, metrics);
    res.json({ ok: true, incident: updated, unit });
  } catch (err) {
    next(err);
  }
}

export async function uploadIncidentPhoto(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ ok: false, error: 'No image file provided.' });
    if (!isCloudinaryReady()) {
      return res.status(503).json({ ok: false, error: 'Cloudinary image storage is not configured.' });
    }
    const repo = getRepo();
    const current = await repo.getIncidentById(req.params.id);
    if (!current) return res.status(404).json({ ok: false, error: 'Incident not found' });

    const uploaded = await uploadImageBuffer(req.file.buffer, 'pukaar247/incidents');
    if (current.imagePublicId) await deleteImage(current.imagePublicId);

    const updated = await repo.updateIncident(req.params.id, (cur) => ({
      ...cur,
      imageUrl: uploaded.imageUrl,
      imagePublicId: uploaded.imagePublicId,
      statusHistory: [
        ...(cur.statusHistory || []),
        {
          status: cur.status,
          timestamp: new Date(),
          note: 'Scene photo attached by citizen',
          actor: 'citizen',
        },
      ],
    }));

    const metrics = await repo.getMetrics();
    emitIncidentUpdated(updated, metrics);
    res.json({ ok: true, incident: updated, ...uploaded });
  } catch (err) {
    next(err);
  }
}

// ─── Safe Walk (Dead-Man's Switch) ────────────────────────────────────────────
export async function startSafeWalk(req, res, next) {
  try {
    const repo = getRepo();
    const {
      userId,
      destinationLabel = 'Destination',
      durationSeconds = 300,
      isDemoMode = false,
      lat = 24.8607,
      lng = 67.0011,
      accuracy = null,
    } = req.body;

    const uid = req.auth?.sub || userId || 'demo-citizen';
    const secs = Math.max(5, Math.min(7200, Number(durationSeconds) || 300));
    const startedAt = new Date();
    const deadlineAt = new Date(startedAt.getTime() + secs * 1000);

    const session = await repo.createSafeWalk({
      userId: uid,
      destinationLabel,
      durationSeconds: secs,
      isDemoMode: Boolean(isDemoMode) || secs <= 20,
      startedAt,
      deadlineAt,
      status: 'active',
      lastLocation: { lat: Number(lat), lng: Number(lng), accuracy, updatedAt: startedAt },
      breadcrumbs: [{ lat: Number(lat), lng: Number(lng), accuracy, timestamp: startedAt }],
    });

    const metrics = await repo.getMetrics();
    emitToResponders('safewalk:started', session);
    emitToResponders('metrics:updated', metrics);
    res.status(201).json({ ok: true, session, serverTime: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
}

export async function getActiveSafeWalks(req, res, next) {
  try {
    await checkExpiredSafeWalks();
    const uid = req.auth?.sub || req.query.userId || undefined;
    const sessions = await getRepo().listActiveSafeWalks(uid);
    res.json({ ok: true, sessions, serverTime: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
}

export async function updateSafeWalkLocation(req, res, next) {
  try {
    const { lat, lng, accuracy = null } = req.body;
    const now = new Date();
    const updated = await getRepo().updateSafeWalk(req.params.id, (cur) => ({
      ...cur,
      lastLocation: { lat: Number(lat), lng: Number(lng), accuracy, updatedAt: now },
      breadcrumbs: [
        ...(cur.breadcrumbs || []).slice(-49),
        { lat: Number(lat), lng: Number(lng), accuracy, timestamp: now },
      ],
    }));
    if (!updated) return res.status(404).json({ ok: false, error: 'Safe Walk session not found' });
    res.json({ ok: true, session: updated });
  } catch (err) {
    next(err);
  }
}

export async function checkInSafeWalk(req, res, next) {
  try {
    const repo = getRepo();
    const updated = await repo.updateSafeWalk(req.params.id, (cur) => ({
      ...cur,
      status: 'safe',
      checkedInAt: new Date(),
    }));
    if (!updated) return res.status(404).json({ ok: false, error: 'Safe Walk session not found' });
    const metrics = await repo.getMetrics();
    emitToResponders('safewalk:resolved', updated);
    emitToResponders('metrics:updated', metrics);
    res.json({ ok: true, session: updated });
  } catch (err) {
    next(err);
  }
}

export async function cancelSafeWalk(req, res, next) {
  try {
    const repo = getRepo();
    const updated = await repo.updateSafeWalk(req.params.id, (cur) => ({
      ...cur,
      status: 'cancelled',
    }));
    if (!updated) return res.status(404).json({ ok: false, error: 'Safe Walk session not found' });
    const metrics = await repo.getMetrics();
    emitToResponders('metrics:updated', metrics);
    res.json({ ok: true, session: updated });
  } catch (err) {
    next(err);
  }
}

export async function escalateSafeWalkNow(req, res, next) {
  try {
    const result = await escalateSafeWalkSession(req.params.id, 'Safe Walk timer reached 00:00');
    if (!result) {
      return res.status(200).json({ ok: true, alreadyEscalated: true });
    }
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
}

// ─── Hazards ──────────────────────────────────────────────────────────────────
export async function listHazards(req, res, next) {
  try {
    const hazards = await getRepo().listHazards(req.query);
    res.json({ ok: true, hazards });
  } catch (err) {
    next(err);
  }
}

export async function createHazard(req, res, next) {
  try {
    const repo = getRepo();
    const {
      type = 'unsafe_zone',
      title,
      description = '',
      severity = 'medium',
      lat = 24.8607,
      lng = 67.0011,
      radiusMeters = 200,
      reportedBy = 'Anonymous Citizen',
      clientRequestId,
    } = req.body;

    if (!title) return res.status(400).json({ ok: false, error: 'Hazard title is required.' });

    if (clientRequestId) {
      const existing = await repo.findHazardByClientRequestId(clientRequestId);
      if (existing) return res.json({ ok: true, hazard: existing, deduplicated: true });
    }

    let uploaded = { imageUrl: '', imagePublicId: '' };
    if (req.file && isCloudinaryReady()) {
      try {
        uploaded = await uploadImageBuffer(req.file.buffer, 'pukaar247/hazards');
      } catch (err) {
        console.warn('[Hazard] Photo upload failed, saving report without image:', err.message);
      }
    }

    const geo = req.body.address ? { address: req.body.address } : await reverseGeocode(lat, lng);
    const hazard = await repo.createHazard({
      type,
      title,
      description,
      severity,
      location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
      address: geo.address,
      radiusMeters: Number(radiusMeters) || 200,
      reportedBy,
      clientRequestId: clientRequestId || undefined,
      ...uploaded,
    });

    const metrics = await repo.getMetrics();
    emitEvent('hazard:created', hazard);
    emitToResponders('metrics:updated', metrics);
    res.status(201).json({ ok: true, hazard });
  } catch (err) {
    next(err);
  }
}

export async function confirmHazard(req, res, next) {
  try {
    const hazard = await getRepo().confirmHazard(req.params.id);
    if (!hazard) return res.status(404).json({ ok: false, error: 'Hazard not found' });
    emitEvent('hazard:updated', hazard);
    res.json({ ok: true, hazard });
  } catch (err) {
    next(err);
  }
}

export async function updateHazardStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['pending', 'verified', 'cleared'].includes(status)) {
      return res.status(400).json({ ok: false, error: 'Invalid hazard status.' });
    }
    const repo = getRepo();
    const hazard = await repo.updateHazardStatus(req.params.id, status);
    if (!hazard) return res.status(404).json({ ok: false, error: 'Hazard not found' });
    const metrics = await repo.getMetrics();
    emitEvent('hazard:updated', hazard);
    emitToResponders('metrics:updated', metrics);
    res.json({ ok: true, hazard });
  } catch (err) {
    next(err);
  }
}

// ─── Safe Havens & Geo Proxy ──────────────────────────────────────────────────
export async function listSafeHavens(req, res, next) {
  try {
    const safeHavens = await getRepo().listSafeHavens(req.query);
    res.json({ ok: true, safeHavens });
  } catch (err) {
    next(err);
  }
}

export async function discoverSafeHavens(req, res, next) {
  try {
    const { lat = 24.8607, lng = 67.0011, radius = 4000 } = req.body || {};
    const result = await discoverNearbyPlaces(Number(lat), Number(lng), Number(radius));
    let added = [];
    if (result.places.length > 0) {
      added = await getRepo().upsertSafeHavens(result.places);
    }
    const safeHavens = await getRepo().listSafeHavens();
    res.json({
      ok: true,
      provider: result.provider,
      addedCount: added.length,
      message: result.message,
      safeHavens,
    });
  } catch (err) {
    next(err);
  }
}

export async function reverseGeocodeHandler(req, res, next) {
  try {
    const { lat, lng } = req.query;
    const result = await reverseGeocode(lat, lng);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
}

// ─── Responders & Metrics ─────────────────────────────────────────────────────
export async function listResponderUnits(_req, res, next) {
  try {
    const units = await getRepo().listResponderUnits();
    res.json({ ok: true, units });
  } catch (err) {
    next(err);
  }
}

export async function getResponderMetrics(_req, res, next) {
  try {
    await checkExpiredSafeWalks();
    const metrics = await getRepo().getMetrics();
    res.json({ ok: true, metrics });
  } catch (err) {
    next(err);
  }
}
