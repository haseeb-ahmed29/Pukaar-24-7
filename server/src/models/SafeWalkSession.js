import mongoose from 'mongoose';

const breadcrumbSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    accuracy: { type: Number, default: null },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const safeWalkSessionSchema = new mongoose.Schema(
  {
    userId: { type: String, default: 'demo-citizen', index: true },
    destinationLabel: { type: String, required: true, trim: true },
    destinationCoords: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    durationSeconds: { type: Number, required: true },
    isDemoMode: { type: Boolean, default: false },
    startedAt: { type: Date, default: Date.now },
    deadlineAt: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['active', 'safe', 'escalated', 'cancelled'],
      default: 'active',
      index: true,
    },
    lastLocation: {
      lat: { type: Number, default: 24.8607 },
      lng: { type: Number, default: 67.0011 },
      accuracy: { type: Number, default: null },
      updatedAt: { type: Date, default: Date.now },
    },
    breadcrumbs: { type: [breadcrumbSchema], default: [] },
    escalatedIncidentId: { type: String, default: null },
    checkedInAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('SafeWalkSession', safeWalkSessionSchema);
