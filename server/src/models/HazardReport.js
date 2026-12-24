import mongoose from 'mongoose';

const hazardReportSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['unsafe_zone', 'roadblock', 'power_outage', 'flooding', 'suspicious_activity', 'other'],
      default: 'unsafe_zone',
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    severity: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    address: { type: String, default: 'Karachi, Pakistan' },
    radiusMeters: { type: Number, default: 200 },
    confirmations: { type: Number, default: 1 },
    status: { type: String, enum: ['pending', 'verified', 'cleared'], default: 'pending' },
    reportedBy: { type: String, default: 'Anonymous Citizen' },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    clientRequestId: { type: String, unique: true, sparse: true },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
      index: { expires: 0 },
    },
  },
  { timestamps: true }
);

hazardReportSchema.index({ location: '2dsphere' });

export default mongoose.model('HazardReport', hazardReportSchema);
