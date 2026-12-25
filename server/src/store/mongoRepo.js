import mongoose from 'mongoose';
import UserProfile from '../models/UserProfile.js';
import Incident from '../models/Incident.js';
import HazardReport from '../models/HazardReport.js';
import SafeHaven from '../models/SafeHaven.js';
import SafeWalkSession from '../models/SafeWalkSession.js';
import ResponderUnit from '../models/ResponderUnit.js';
import {
  buildSeedIncidents,
  buildSeedUsers,
  seedHazards,
  seedResponderUnits,
  seedSafeHavens,
} from './seedData.js';
import { sortIncidentsByPriority } from '../services/triageEngine.js';

const toPlain = (doc) => (doc ? JSON.parse(JSON.stringify(doc)) : null);

export async function seedMongoIfEmpty() {
  // Always ensure seeded citizen & admin accounts exist with valid email + passwordHash
  const seedUsers = buildSeedUsers();
  for (const u of seedUsers) {
    const existing = await UserProfile.findOne({
      $or: [{ email: u.email }, { demoKey: u.demoKey }],
    }).lean();
    if (!existing) {
      await UserProfile.create(u);
      console.log(`[Seed] Created seeded ${u.role} account (${u.email}).`);
    } else if (!existing.passwordHash || !existing.email || existing.fullName === 'Command OfficerTariq') {
      await UserProfile.findByIdAndUpdate(existing._id, {
        $set: {
          email: u.email,
          fullName: u.fullName,
          passwordHash: u.passwordHash,
          role: u.role,
          callSign: u.callSign,
        },
      });
      console.log(`[Seed] Upgraded seeded ${u.role} account (${u.email}) with auth credentials.`);
    }
  }

  const [unitCount, havenCount, hazardCount, incidentCount] = await Promise.all([
    ResponderUnit.countDocuments(),
    SafeHaven.countDocuments(),
    HazardReport.countDocuments(),
    Incident.countDocuments(),
  ]);

  if (unitCount === 0) {
    await ResponderUnit.insertMany(seedResponderUnits);
    console.log('[Seed] Seeded Karachi responder units.');
  }
  if (havenCount === 0) {
    await SafeHaven.insertMany(seedSafeHavens);
    console.log('[Seed] Seeded Karachi Safe Havens.');
  }
  if (hazardCount === 0) {
    await HazardReport.insertMany(seedHazards);
    console.log('[Seed] Seeded Karachi hazard alerts.');
  }
  if (incidentCount === 0) {
    await Incident.insertMany(buildSeedIncidents());
    console.log('[Seed] Seeded sample Karachi incidents.');
  }
}

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const mongoRepo = {
  // Auth & Profile
  async findUserByEmail(email) {
    if (!email) return null;
    return toPlain(await UserProfile.findOne({ email: email.toLowerCase().trim() }).lean());
  },
  async createUser(data) {
    const doc = await UserProfile.create(data);
    return toPlain(doc.toObject());
  },
  async getProfile(id) {
    let doc = null;
    if (isValidObjectId(id)) {
      doc = await UserProfile.findById(id).lean();
    }
    if (!doc) doc = await UserProfile.findOne({ demoKey: id }).lean();
    if (!doc) doc = await UserProfile.findOne({ demoKey: 'demo-citizen' }).lean();
    if (!doc) doc = await UserProfile.findOne().lean();
    return toPlain(doc);
  },
  async updateProfile(id, updates) {
    const query = isValidObjectId(id) ? { _id: id } : { demoKey: id || 'demo-citizen' };
    let doc = await UserProfile.findOneAndUpdate(query, { $set: updates }, { new: true }).lean();
    if (!doc) {
      doc = await UserProfile.findOneAndUpdate(
        { demoKey: 'demo-citizen' },
        { $set: updates },
        { new: true }
      ).lean();
    }
    return toPlain(doc);
  },

  // Incidents
  async findIncidentByClientRequestId(clientRequestId) {
    if (!clientRequestId) return null;
    return toPlain(await Incident.findOne({ clientRequestId }).lean());
  },
  async createIncident(data) {
    const doc = await Incident.create(data);
    return toPlain(doc.toObject());
  },
  async listIncidents({ status, category, search, userId } = {}) {
    const filter = {};
    if (userId) filter.userId = userId;
    if (status && status !== 'all') filter.status = status;
    if (category && category !== 'all') filter.category = category;
    if (search) {
      const rx = new RegExp(search, 'i');
      filter.$or = [
        { shortCode: rx },
        { reporterName: rx },
        { address: rx },
        { emergencyTitle: rx },
        { notes: rx },
      ];
    }
    const docs = await Incident.find(filter).lean();
    return sortIncidentsByPriority(toPlain(docs));
  },
  async getIncidentById(id) {
    const query = isValidObjectId(id) ? { $or: [{ _id: id }, { shortCode: id }] } : { shortCode: id };
    return toPlain(await Incident.findOne(query).lean());
  },
  async updateIncident(id, updater) {
    const query = isValidObjectId(id) ? { $or: [{ _id: id }, { shortCode: id }] } : { shortCode: id };
    const current = await Incident.findOne(query).lean();
    if (!current) return null;
    const next = typeof updater === 'function' ? updater(toPlain(current)) : { ...current, ...updater };
    delete next._id;
    const updated = await Incident.findByIdAndUpdate(current._id, { $set: next }, { new: true }).lean();
    return toPlain(updated);
  },

  // Hazards
  async findHazardByClientRequestId(clientRequestId) {
    if (!clientRequestId) return null;
    return toPlain(await HazardReport.findOne({ clientRequestId }).lean());
  },
  async listHazards({ type, status } = {}) {
    const filter = {};
    if (type && type !== 'all') filter.type = type;
    if (status && status !== 'all') {
      filter.status = status;
    } else {
      filter.status = { $ne: 'cleared' };
    }
    return toPlain(await HazardReport.find(filter).sort({ createdAt: -1 }).lean());
  },
  async createHazard(data) {
    const doc = await HazardReport.create(data);
    return toPlain(doc.toObject());
  },
  async confirmHazard(id) {
    if (!isValidObjectId(id)) return null;
    return toPlain(
      await HazardReport.findByIdAndUpdate(id, { $inc: { confirmations: 1 } }, { new: true }).lean()
    );
  },
  async updateHazardStatus(id, status) {
    if (!isValidObjectId(id)) return null;
    return toPlain(
      await HazardReport.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean()
    );
  },

  // Safe Havens
  async listSafeHavens({ category } = {}) {
    const filter = {};
    if (category && category !== 'all') filter.category = category;
    return toPlain(await SafeHaven.find(filter).lean());
  },
  async upsertSafeHavens(items) {
    const created = [];
    for (const item of items) {
      const exists = item.externalPlaceId
        ? await SafeHaven.findOne({ externalPlaceId: item.externalPlaceId }).lean()
        : await SafeHaven.findOne({ name: item.name }).lean();
      if (!exists) {
        const doc = await SafeHaven.create(item);
        created.push(toPlain(doc.toObject()));
      }
    }
    return created;
  },

  // Safe Walk
  async createSafeWalk(data) {
    const doc = await SafeWalkSession.create(data);
    return toPlain(doc.toObject());
  },
  async getSafeWalkById(id) {
    if (!isValidObjectId(id)) return null;
    return toPlain(await SafeWalkSession.findById(id).lean());
  },
  async listActiveSafeWalks(userId) {
    const filter = { status: 'active' };
    if (userId) filter.userId = userId;
    return toPlain(await SafeWalkSession.find(filter).sort({ createdAt: -1 }).lean());
  },
  async listExpiredActiveSafeWalks(nowDate) {
    return toPlain(
      await SafeWalkSession.find({
        status: 'active',
        deadlineAt: { $lte: nowDate },
      }).lean()
    );
  },
  async updateSafeWalk(id, updater) {
    if (!isValidObjectId(id)) return null;
    const current = await SafeWalkSession.findById(id).lean();
    if (!current) return null;
    const next = typeof updater === 'function' ? updater(toPlain(current)) : { ...current, ...updater };
    delete next._id;
    return toPlain(
      await SafeWalkSession.findByIdAndUpdate(id, { $set: next }, { new: true }).lean()
    );
  },

  // Responder Units & Metrics
  async listResponderUnits() {
    return toPlain(await ResponderUnit.find().sort({ callSign: 1 }).lean());
  },
  async getResponderUnitById(id) {
    const query = isValidObjectId(id) ? { $or: [{ _id: id }, { callSign: id }] } : { callSign: id };
    return toPlain(await ResponderUnit.findOne(query).lean());
  },
  async updateResponderUnit(id, updates) {
    const query = isValidObjectId(id) ? { $or: [{ _id: id }, { callSign: id }] } : { callSign: id };
    return toPlain(
      await ResponderUnit.findOneAndUpdate(query, { $set: updates }, { new: true }).lean()
    );
  },
  async getMetrics() {
    const [activeSos, criticalActive, dispatched, resolved, activeSafeWalks, activeHazards, totalIncidents] =
      await Promise.all([
        Incident.countDocuments({ status: 'active' }),
        Incident.countDocuments({ status: 'active', severity: 'critical' }),
        Incident.countDocuments({ status: { $in: ['dispatched', 'en_route', 'arrived'] } }),
        Incident.countDocuments({ status: 'resolved' }),
        SafeWalkSession.countDocuments({ status: 'active' }),
        HazardReport.countDocuments({ status: { $ne: 'cleared' } }),
        Incident.countDocuments(),
      ]);
    return {
      activeSos,
      criticalActive,
      dispatched,
      resolved,
      activeSafeWalks,
      activeHazards,
      totalIncidents,
    };
  },
};
