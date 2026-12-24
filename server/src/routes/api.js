import { Router } from 'express';
import { imageUpload } from '../middleware/upload.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import * as authCtrl from '../controllers/authController.js';
import * as ctrl from '../controllers/apiController.js';

const router = Router();

// Authentication (Separate Citizen & Admin/Responder flows)
router.post('/auth/citizen/register', authCtrl.registerCitizen);
router.post('/auth/citizen/login', authCtrl.loginCitizen);
router.post('/auth/admin/register', authCtrl.registerAdmin);
router.post('/auth/admin/login', authCtrl.loginAdmin);
router.get('/auth/me', requireAuth, authCtrl.getMe);

// Profile & ICE Card
router.get('/profile/:id', optionalAuth, ctrl.getProfile);
router.put('/profile/:id', optionalAuth, ctrl.updateProfile);
router.post('/profile/:id/avatar', optionalAuth, imageUpload.single('image'), ctrl.uploadProfileAvatar);

// Incidents (SOS) & Offline Sync
router.get('/incidents', requireAuth, ctrl.listIncidents);
router.post('/incidents', optionalAuth, ctrl.createIncident);
router.post('/incidents/sync-batch', optionalAuth, ctrl.syncOfflineBatch);
router.get('/incidents/:id', optionalAuth, ctrl.getIncident);
router.patch('/incidents/:id/location', optionalAuth, ctrl.updateIncidentLocation);
router.patch('/incidents/:id/status', requireAuth, ctrl.updateIncidentStatus);
router.patch(
  '/incidents/:id/assign',
  requireAuth,
  requireRole('admin', 'responder'),
  ctrl.assignIncidentUnit
);
router.post('/incidents/:id/photo', optionalAuth, imageUpload.single('image'), ctrl.uploadIncidentPhoto);

// Safe Walk (Dead-Man's Switch)
router.post('/safewalk', optionalAuth, ctrl.startSafeWalk);
router.get('/safewalk/active', optionalAuth, ctrl.getActiveSafeWalks);
router.patch('/safewalk/:id/location', optionalAuth, ctrl.updateSafeWalkLocation);
router.post('/safewalk/:id/checkin', optionalAuth, ctrl.checkInSafeWalk);
router.post('/safewalk/:id/cancel', optionalAuth, ctrl.cancelSafeWalk);
router.post('/safewalk/:id/escalate-now', optionalAuth, ctrl.escalateSafeWalkNow);

// Hazards (Yellow Alerts)
router.get('/hazards', ctrl.listHazards);
router.post('/hazards', optionalAuth, imageUpload.single('image'), ctrl.createHazard);
router.patch('/hazards/:id/confirm', ctrl.confirmHazard);
router.patch(
  '/hazards/:id/status',
  requireAuth,
  requireRole('admin', 'responder'),
  ctrl.updateHazardStatus
);

// Safe Havens (Blue Verified)
router.get('/safehavens', ctrl.listSafeHavens);
router.post('/safehavens/discover', ctrl.discoverSafeHavens);

// Responders & Metrics (Protected for Admin/Responder)
router.get(
  '/responders/units',
  requireAuth,
  requireRole('admin', 'responder'),
  ctrl.listResponderUnits
);
router.get(
  '/responders/metrics',
  requireAuth,
  requireRole('admin', 'responder'),
  ctrl.getResponderMetrics
);

// Geo Proxy
router.get('/geo/reverse', ctrl.reverseGeocodeHandler);

export default router;
