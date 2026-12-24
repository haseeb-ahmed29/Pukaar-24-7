import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import config from './config/env.js';
import { getDbMode } from './config/db.js';
import { isCloudinaryReady } from './services/cloudinaryService.js';
import { attachSocketIO } from './services/socketService.js';
import { startSafeWalkWatchdog } from './services/safeWalkWatchdog.js';
import app, { ensureServerInitialized } from './app.js';

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});
attachSocketIO(io);

async function bootstrap() {
  await ensureServerInitialized();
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
