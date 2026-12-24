import { getDbMode } from '../config/db.js';
import { ensureMemorySeeded, memoryRepo } from './memoryRepo.js';
import { mongoRepo, seedMongoIfEmpty } from './mongoRepo.js';

export function getRepo() {
  return getDbMode() === 'mongo' ? mongoRepo : memoryRepo;
}

export async function initializeRepository() {
  if (getDbMode() === 'mongo') {
    await seedMongoIfEmpty();
  } else {
    ensureMemorySeeded();
    console.log('[Seed] Initialized in-memory store with Karachi demo dataset.');
  }
}
