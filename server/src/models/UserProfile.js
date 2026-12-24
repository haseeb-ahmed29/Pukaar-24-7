import mongoose from 'mongoose';

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    relation: { type: String, default: 'Family', trim: true },
    phone: { type: String, required: true, trim: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

const userProfileSchema = new mongoose.Schema(
  {
    demoKey: { type: String, unique: true, sparse: true, index: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: '' },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    role: { type: String, enum: ['citizen', 'responder', 'admin'], default: 'citizen' },
    callSign: { type: String, default: '', trim: true },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'],
      default: 'Unknown',
    },
    allergies: { type: [String], default: [] },
    medicalConditions: { type: [String], default: [] },
    medications: { type: [String], default: [] },
    emergencyContacts: { type: [emergencyContactSchema], default: [] },
    organDonor: { type: Boolean, default: false },
    preferredDisguise: { type: String, enum: ['calculator', 'fake_call'], default: 'calculator' },
    homeAddress: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('UserProfile', userProfileSchema);
