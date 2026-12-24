import cors from 'cors';
import express from 'express';
import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import config from './config/env.js';
import { connectDatabase, getDbError, getDbMode, setDbMode } from './config/db.js';
import { initializeRepository } from './store/repository.js';
import { initCloudinary, isCloudinaryReady } from './services/cloudinaryService.js';
import { attachSocketIO, getSocketCount } from './services/socketService.js';
import { startSafeWalkWatchdog } from './services/safeWalkWatchdog.js';
import apiRoutes from './routes/api.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});
attachSocketIO(io);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// Health check (reports safe status flags only — never secrets)
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    service: 'Pukaar 24/7 · Mehfooz API',
    env: config.nodeEnv,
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

async function bootstrap() {
  initCloudinary();
  await connectDatabase();
  try {
    await initializeRepository();
  } catch (err) {
    console.warn(`[Seed] Mongo seed failed (${err.message}). Switching gracefully to In-Memory store.`);
    setDbMode('memory', err.message);
    await initializeRepository();
  }
  startSafeWalkWatchdog();

  server.listen(config.port, () => {
    console.log(`[Pukaar 24/7] Server listening on http://localhost:${config.port}`);
    console.log(
      `[Status] DB=${getDbMode().toUpperCase()} | CLOUDINARY=${
        isCloudinaryReady() ? 'READY' : 'OFF'
      } | GOOGLE_MAPS=${config.hasGoogleMapsKey ? 'SET' : 'OSM_FALLBACK'}`
    );
  });
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]', err);
  process.exit(1);
});
