import crypto from 'node:crypto';
import {
  buildSeedIncidents,
  buildSeedUsers,
  seedHazards,
  seedResponderUnits,
  seedSafeHavens,
} from './seedData.js';
import { sortIncidentsByPriority } from '../services/triageEngine.js';

const genId = () => crypto.randomBytes(12).toString('hex');

const state = {
  seeded: false,
  profiles: [],
  incidents: [],
  hazards: [],
  safeHavens: [],
  safeWalks: [],
  responderUnits: [],
};

function clone(obj) {
  return obj ? JSON.parse(JSON.stringify(obj)) : obj;
}

export function ensureMemorySeeded() {
  if (state.seeded) return;
  const now = new Date().toISOString();
  state.profiles = buildSeedUsers().map((u, idx) => ({
    _id: idx === 0 ? 'demo-citizen' : 'demo-admin',
    ...clone(u),
    createdAt: now,
    updatedAt: now,
  }));
  state.responderUnits = seedResponderUnits.map((u) => ({
    _id: genId(),
    ...clone(u),
    createdAt: now,
    updatedAt: now,
  }));
  state.safeHavens = seedSafeHavens.map((h) => ({
    _id: genId(),
    ...clone(h),
    createdAt: now,
    updatedAt: now,
  }));
  state.hazards = seedHazards.map((hz) => ({
    _id: genId(),
    ...clone(hz),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    createdAt: now,
    updatedAt: now,
  }));
  state.incidents = buildSeedIncidents().map((inc) => ({
    _id: genId(),
    ...clone(inc),
    updatedAt: now,
  }));
  state.safeWalks = [];
  state.seeded = true;
}

export const memoryRepo = {
  // Auth & Profile
  async findUserByEmail(email) {
    ensureMemorySeeded();
    if (!email) return null;
    const norm = email.toLowerCase().trim();
    return clone(state.profiles.find((p) => (p.email || '').toLowerCase() === norm) || null);
  },
  async createUser(data) {
    ensureMemorySeeded();
    const now = new Date().toISOString();
    const doc = {
      _id: genId(),
      ...clone(data),
      createdAt: now,
      updatedAt: now,
    };
    state.profiles.push(doc);
    return clone(doc);
  },
  async getProfile(id) {
    ensureMemorySeeded();
    const found =
      state.profiles.find((p) => p._id === id || p.demoKey === id) ||
      state.profiles.find((p) => p.role === 'citizen') ||
      state.profiles[0] ||
      null;
    return clone(found);
  },
  async updateProfile(id, updates) {
    ensureMemorySeeded();
    let idx = state.profiles.findIndex((p) => p._id === id || p.demoKey === id);
    if (idx === -1) idx = 0;
    state.profiles[idx] = {
      ...state.profiles[idx],
      ...clone(updates),
      updatedAt: new Date().toISOString(),
    };
    return clone(state.profiles[idx]);
  },

  // Incidents
  async findIncidentByClientRequestId(clientRequestId) {
    ensureMemorySeeded();
    if (!clientRequestId) return null;
    return clone(state.incidents.find((i) => i.clientRequestId === clientRequestId) || null);
  },
  async createIncident(data) {
    ensureMemorySeeded();
    const now = new Date().toISOString();
    const doc = {
      _id: genId(),
      ...clone(data),
      createdAt: data.createdAt || now,
      updatedAt: now,
    };
    state.incidents.unshift(doc);
    return clone(doc);
  },
  async listIncidents({ status, category, search, userId } = {}) {
    ensureMemorySeeded();
    let list = state.incidents;
    if (userId) list = list.filter((i) => i.userId === userId);
    if (status && status !== 'all') list = list.filter((i) => i.status === status);
    if (category && category !== 'all') list = list.filter((i) => i.category === category);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) =>
          (i.shortCode || '').toLowerCase().includes(q) ||
          (i.reporterName || '').toLowerCase().includes(q) ||
          (i.address || '').toLowerCase().includes(q) ||
          (i.emergencyTitle || '').toLowerCase().includes(q) ||
          (i.notes || '').toLowerCase().includes(q)
      );
    }
    return sortIncidentsByPriority(clone(list));
  },
  async getIncidentById(id) {
    ensureMemorySeeded();
    return clone(state.incidents.find((i) => i._id === id || i.shortCode === id) || null);
  },
  async updateIncident(id, updater) {
    ensureMemorySeeded();
    const idx = state.incidents.findIndex((i) => i._id === id || i.shortCode === id);
    if (idx === -1) return null;
    const current = state.incidents[idx];
    const next = typeof updater === 'function' ? updater(clone(current)) : { ...current, ...updater };
    next.updatedAt = new Date().toISOString();
    state.incidents[idx] = next;
    return clone(next);
  },

  // Hazards
  async findHazardByClientRequestId(clientRequestId) {
    ensureMemorySeeded();
    if (!clientRequestId) return null;
    return clone(state.hazards.find((h) => h.clientRequestId === clientRequestId) || null);
  },
  async listHazards({ type, status } = {}) {
    ensureMemorySeeded();
    let list = state.hazards.filter((h) => h.status !== 'cleared' || status === 'cleared');
    if (type && type !== 'all') list = list.filter((h) => h.type === type);
    if (status && status !== 'all') list = list.filter((h) => h.status === status);
    return clone(list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  },
  async createHazard(data) {
    ensureMemorySeeded();
    const now = new Date().toISOString();
    const doc = {
      _id: genId(),
      confirmations: 1,
      status: 'pending',
      ...clone(data),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      createdAt: now,
      updatedAt: now,
    };
    state.hazards.unshift(doc);
    return clone(doc);
  },
  async confirmHazard(id) {
    ensureMemorySeeded();
    const idx = state.hazards.findIndex((h) => h._id === id);
    if (idx === -1) return null;
    state.hazards[idx].confirmations = (state.hazards[idx].confirmations || 0) + 1;
    state.hazards[idx].updatedAt = new Date().toISOString();
    return clone(state.hazards[idx]);
  },
  async updateHazardStatus(id, status) {
    ensureMemorySeeded();
    const idx = state.hazards.findIndex((h) => h._id === id);
    if (idx === -1) return null;
    state.hazards[idx].status = status;
    state.hazards[idx].updatedAt = new Date().toISOString();
    return clone(state.hazards[idx]);
  },

  // Safe Havens
  async listSafeHavens({ category } = {}) {
    ensureMemorySeeded();
    let list = state.safeHavens;
    if (category && category !== 'all') list = list.filter((h) => h.category === category);
    return clone(list);
  },
  async upsertSafeHavens(items) {
    ensureMemorySeeded();
    const created = [];
    for (const item of items) {
      const exists = state.safeHavens.find(
        (h) =>
          (item.externalPlaceId && h.externalPlaceId === item.externalPlaceId) ||
          h.name.toLowerCase() === item.name.toLowerCase()
      );
      if (!exists) {
        const doc = {
          _id: genId(),
          ...clone(item),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        state.safeHavens.push(doc);
        created.push(clone(doc));
      }
    }
    return created;
  },

  // Safe Walk
  async createSafeWalk(data) {
    ensureMemorySeeded();
    const now = new Date().toISOString();
    const doc = {
      _id: genId(),
      ...clone(data),
      createdAt: now,
      updatedAt: now,
    };
    state.safeWalks.unshift(doc);
    return clone(doc);
  },
  async getSafeWalkById(id) {
    ensureMemorySeeded();
    return clone(state.safeWalks.find((s) => s._id === id) || null);
  },
  async listActiveSafeWalks(userId) {
    ensureMemorySeeded();
    let list = state.safeWalks.filter((s) => s.status === 'active');
    if (userId) list = list.filter((s) => s.userId === userId);
    return clone(list);
  },
  async listExpiredActiveSafeWalks(nowDate) {
    ensureMemorySeeded();
    const nowMs = nowDate.getTime();
    return clone(
      state.safeWalks.filter(
        (s) => s.status === 'active' && new Date(s.deadlineAt).getTime() <= nowMs
      )
    );
  },
  async updateSafeWalk(id, updater) {
    ensureMemorySeeded();
    const idx = state.safeWalks.findIndex((s) => s._id === id);
    if (idx === -1) return null;
    const current = state.safeWalks[idx];
    const next = typeof updater === 'function' ? updater(clone(current)) : { ...current, ...updater };
    next.updatedAt = new Date().toISOString();
    state.safeWalks[idx] = next;
    return clone(next);
  },

  // Responder Units & Metrics
  async listResponderUnits() {
    ensureMemorySeeded();
    return clone(state.responderUnits);
  },
  async getResponderUnitById(id) {
    ensureMemorySeeded();
    return clone(state.responderUnits.find((u) => u._id === id || u.callSign === id) || null);
  },
  async updateResponderUnit(id, updates) {
    ensureMemorySeeded();
    const idx = state.responderUnits.findIndex((u) => u._id === id || u.callSign === id);
    if (idx === -1) return null;
    state.responderUnits[idx] = {
      ...state.responderUnits[idx],
      ...clone(updates),
      updatedAt: new Date().toISOString(),
    };
    return clone(state.responderUnits[idx]);
  },
  async getMetrics() {
    ensureMemorySeeded();
    const activeSos = state.incidents.filter((i) => i.status === 'active').length;
    const criticalActive = state.incidents.filter(
      (i) => i.status === 'active' && i.severity === 'critical'
    ).length;
    const dispatched = state.incidents.filter(
      (i) => i.status === 'dispatched' || i.status === 'en_route' || i.status === 'arrived'
    ).length;
    const resolved = state.incidents.filter((i) => i.status === 'resolved').length;
    const activeSafeWalks = state.safeWalks.filter((s) => s.status === 'active').length;
    const activeHazards = state.hazards.filter((h) => h.status !== 'cleared').length;
    return {
      activeSos,
      criticalActive,
      dispatched,
      resolved,
      activeSafeWalks,
      activeHazards,
      totalIncidents: state.incidents.length,
    };
  },
};
