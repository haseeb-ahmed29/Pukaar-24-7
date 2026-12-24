import cors from 'cors';
import express from 'express';
import config from './config/env.js';
import { connectDatabase, getDbError, getDbMode, setDbMode } from './config/db.js';
import { initializeRepository } from './store/repository.js';
import { initCloudinary, isCloudinaryReady } from './services/cloudinaryService.js';
import { getSocketCount } from './services/socketService.js';
import apiRoutes from './routes/api.js';
import { errorHandler } from './middleware/errorHandler.js';

let initPromise = null;

export async function ensureServerInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      initCloudinary();
      await connectDatabase();
      try {
        await initializeRepository();
      } catch (err) {
        console.warn(
          `[Seed] Mongo seed failed (${err.message}). Switching gracefully to In-Memory store.`
        );
        setDbMode('memory', err.message);
        await initializeRepository();
      }
    })();
  }
  return initPromise;
}

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// Ensure DB & seed data are initialized on serverless cold-start
app.use(async (_req, _res, next) => {
  try {
    await ensureServerInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

// Health check (reports safe status flags only — never secrets)
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    service: 'Pukaar 24/7 · Mehfooz API',
    env: config.nodeEnv,
    runtime: process.env.VERCEL ? 'vercel-serverless' : 'node-server',
    dbMode: getDbMode(),
    dbFallbackReason: getDbError(),
    activeSockets: getSocketCount(),
    integrations: {
      mongoConfigured: config.hasMongoUri,
      cloudinaryConfigured: config.hasCloudinary,
      cloudinaryReady: isCloudinaryReady(),
      googleMapsConfigured: config.hasGoogleMapsKey,
    },
    serverTime: new Date().toISOString(),
  });
});

app.use('/api', apiRoutes);
app.use(errorHandler);

export default app;
