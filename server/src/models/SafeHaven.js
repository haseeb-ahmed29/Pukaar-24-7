import mongoose from 'mongoose';

const safeHavenSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['hospital', 'police', 'shelter', 'fire_station', 'pharmacy'],
      required: true,
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
    is24x7: { type: Boolean, default: true },
    verified: { type: Boolean, default: true },
    source: {
      type: String,
      enum: ['seeded', 'google_places', 'responder_verified'],
      default: 'seeded',
    },
    services: { type: [String], default: [] },
    externalPlaceId: { type: String, sparse: true, index: true },
  },
  { timestamps: true }
);

safeHavenSchema.index({ location: '2dsphere' });

export default mongoose.model('SafeHaven', safeHavenSchema);
