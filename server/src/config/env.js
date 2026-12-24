import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve root .env (Pukaar 247/.env) and optional server/.env fallback
const rootEnvPath = path.resolve(__dirname, '../../../.env');
const serverEnvPath = path.resolve(__dirname, '../../.env');

if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}
if (fs.existsSync(serverEnvPath)) {
  // Only fills vars not already set by root .env
  dotenv.config({ path: serverEnvPath, override: false });
}

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  // Primary DB: MongoDB Atlas (exact key from root .env is MONGO_URI)
  mongoUri: process.env.MONGO_URI || process.env.MONGODB_URI || '',

  // Auth
  jwtSecret: process.env.JWT_SECRET || 'pukaar247_mehfooz_jwt_secret_2026',
  jwtExpire: process.env.JWT_EXPIRE || '7d',

  // Cloudinary (exact keys from root .env)
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },

  // Google Maps / Geocoding / Places (server-side proxy only)
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',

  // SMTP (optional future notifications)
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    fromName: process.env.SMTP_FROM_NAME || 'Pukaar 24/7',
  },

  // Safe boolean status flags (never expose raw secret values)
  hasMongoUri: Boolean(process.env.MONGO_URI || process.env.MONGODB_URI),
  hasCloudinary: Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  ),
  hasGoogleMapsKey: Boolean(process.env.GOOGLE_MAPS_API_KEY),
};

export default config;
