import mongoose from 'mongoose';
import config from './env.js';

let dbMode = 'memory'; // 'mongo' | 'memory'
let lastDbError = null;

export async function connectDatabase() {
  if (!config.hasMongoUri) {
    console.warn('[DB] MONGO_URI not set — using auto-seeded In-Memory fallback.');
    dbMode = 'memory';
    return dbMode;
  }

  try {
    await mongoose.connect(config.mongoUri, {
      dbName: 'pukaar247',
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });
    dbMode = 'mongo';
    lastDbError = null;
    console.log('[DB] Connected to MongoDB Atlas successfully.');
    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] MongoDB disconnected.');
    });
    mongoose.connection.on('reconnected', () => {
      console.log('[DB] MongoDB reconnected.');
    });
    return dbMode;
  } catch (err) {
    lastDbError = err.message;
    dbMode = 'memory';
    console.warn(
      `[DB] MongoDB Atlas unreachable (${err.message}). Falling back gracefully to In-Memory store.`
    );
    return dbMode;
  }
}

export function getDbMode() {
  if (dbMode === 'mongo' && mongoose.connection.readyState === 1) {
    return 'mongo';
  }
  return dbMode === 'mongo' ? 'memory' : dbMode;
}

export function setDbMode(mode, errorMsg = null) {
  dbMode = mode;
  lastDbError = errorMsg;
}

export function getDbError() {
  return lastDbError;
}
