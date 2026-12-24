import mongoose from 'mongoose';

const responderUnitSchema = new mongoose.Schema(
  {
    callSign: { type: String, required: true, unique: true, trim: true },
    unitType: {
      type: String,
      enum: ['ambulance', 'police', 'fire', 'rapid_response'],
      required: true,
    },
    leaderName: { type: String, default: 'Dispatch Lead' },
    phone: { type: String, default: '1122' },
    status: {
      type: String,
      enum: ['available', 'dispatched', 'busy'],
      default: 'available',
    },
    currentLocation: {
      lat: { type: Number, default: 24.8607 },
      lng: { type: Number, default: 67.0011 },
    },
  },
  { timestamps: true }
);

export default mongoose.model('ResponderUnit', responderUnitSchema);
