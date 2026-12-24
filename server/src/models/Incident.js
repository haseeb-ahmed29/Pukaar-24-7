import mongoose from 'mongoose';

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    note: { type: String, default: '' },
    actor: { type: String, default: 'system' },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    shortCode: { type: String, required: true, unique: true, index: true },
    clientRequestId: { type: String, unique: true, sparse: true },
    userId: { type: String, default: 'demo-citizen', index: true },
    reporterName: { type: String, default: 'Citizen' },
    reporterPhone: { type: String, default: '' },
    bloodGroup: { type: String, default: 'Unknown' },
    reporterAvatarUrl: { type: String, default: '' },
    allergies: { type: [String], default: [] },
    medicalConditions: { type: [String], default: [] },
    emergencyContactPhone: { type: String, default: '' },
    category: {
      type: String,
      enum: [
        'medical',
        'security',
        'fire',
        'road_accident',
        'safewalk_timeout',
        'street_crime',
        'harassment',
        'domestic',
        'vehicle_breakdown',
        'stranded_night',
        'flood_hazard',
        'custom',
      ],
      required: true,
    },
    emergencyTitle: { type: String, default: '' },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium'],
      default: 'critical',
    },
    priorityScore: { type: Number, default: 80, index: true },
    status: {
      type: String,
      enum: ['active', 'dispatched', 'en_route', 'arrived', 'resolved', 'cancelled'],
      default: 'active',
      index: true,
    },
    source: {
      type: String,
      enum: ['one_tap', 'dropdown_custom', 'safewalk_auto', 'stealth', 'offline_sync'],
      default: 'one_tap',
    },
    stealthMode: { type: Boolean, default: false },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    accuracyMeters: { type: Number, default: null },
    lastLocationAt: { type: Date, default: Date.now },
    address: { type: String, default: 'Karachi, Pakistan' },
    notes: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    assignedUnitId: { type: String, default: null },
    assignedUnitName: { type: String, default: '' },
    etaMinutes: { type: Number, default: null },
    etaTargetAt: { type: Date, default: null },
    safeWalkSessionId: { type: String, default: null },
    statusHistory: { type: [statusHistorySchema], default: [] },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

incidentSchema.index({ location: '2dsphere' });

export default mongoose.model('Incident', incidentSchema);
