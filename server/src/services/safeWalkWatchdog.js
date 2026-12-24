import { getRepo } from '../store/repository.js';
import { computePriorityScore } from './triageEngine.js';
import { reverseGeocode } from './geoService.js';
import { emitEvent, emitIncidentCreated, emitToResponders } from './socketService.js';

let watchdogInterval = null;
const escalatingIds = new Set();

function makeShortCode() {
  return `PKR-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function escalateSafeWalkSession(sessionId, triggerNote = 'Safe Walk timer expired') {
  if (escalatingIds.has(sessionId)) return null;
  escalatingIds.add(sessionId);

  try {
    const repo = getRepo();
    const session = await repo.getSafeWalkById(sessionId);
    if (!session || session.status !== 'active') return null;

    const lat = session.lastLocation?.lat ?? 24.8607;
    const lng = session.lastLocation?.lng ?? 67.0011;
    const profile = await repo.getProfile(session.userId || 'demo-citizen');
    const geo = await reverseGeocode(lat, lng);

    const incidentPayload = {
      shortCode: makeShortCode(),
      clientRequestId: `safewalk-${session._id}`,
      userId: session.userId || 'demo-citizen',
      reporterName: profile?.fullName || 'Citizen',
      reporterPhone: profile?.phone || '',
      bloodGroup: profile?.bloodGroup || 'Unknown',
      reporterAvatarUrl: profile?.imageUrl || '',
      allergies: profile?.allergies || [],
      medicalConditions: profile?.medicalConditions || [],
      emergencyContactPhone:
        profile?.emergencyContacts?.find((c) => c.isPrimary)?.phone ||
        profile?.emergencyContacts?.[0]?.phone ||
        '',
      category: 'safewalk_timeout',
      emergencyTitle: 'Safe Walk Auto-SOS',
      severity: 'critical',
      status: 'active',
      source: 'safewalk_auto',
      stealthMode: false,
      location: { type: 'Point', coordinates: [lng, lat] },
      address: geo.address,
      notes: `Auto-SOS: ${triggerNote}. Destination was "${session.destinationLabel}".`,
      safeWalkSessionId: String(session._id),
      statusHistory: [
        {
          status: 'active',
          timestamp: new Date(),
          note: `${triggerNote} — Automated Dead-Man's Switch SOS`,
          actor: 'watchdog',
        },
      ],
    };
    incidentPayload.priorityScore = computePriorityScore(incidentPayload);

    // Deduplicate if already created
    let incident = await repo.findIncidentByClientRequestId(incidentPayload.clientRequestId);
    if (!incident) {
      incident = await repo.createIncident(incidentPayload);
    }

    const updatedSession = await repo.updateSafeWalk(session._id, {
      status: 'escalated',
      escalatedIncidentId: String(incident._id),
    });

    const metrics = await repo.getMetrics();
    emitIncidentCreated(incident, metrics);
    emitEvent('safewalk:escalated', { session: updatedSession, incident });
    emitToResponders('metrics:updated', metrics);

    return { session: updatedSession, incident };
  } finally {
    escalatingIds.delete(sessionId);
  }
}

export async function checkExpiredSafeWalks() {
  try {
    const repo = getRepo();
    const expired = await repo.listExpiredActiveSafeWalks(new Date());
    for (const session of expired) {
      await escalateSafeWalkSession(
        String(session._id),
        session.isDemoMode ? '15s Demo Safe Walk expired' : 'Safe Walk countdown expired'
      );
    }
  } catch (err) {
    console.error('[Watchdog] Tick error:', err.message);
  }
}

export function startSafeWalkWatchdog() {
  if (watchdogInterval) return;
  watchdogInterval = setInterval(checkExpiredSafeWalks, 1000);
  console.log('[Watchdog] Safe Walk dead-man switch monitor started (1s tick).');
}

export function stopSafeWalkWatchdog() {
  if (watchdogInterval) {
    clearInterval(watchdogInterval);
    watchdogInterval = null;
  }
}
