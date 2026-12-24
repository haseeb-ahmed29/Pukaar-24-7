import { v2 as cloudinary } from 'cloudinary';
import config from '../config/env.js';

let configured = false;

export function initCloudinary() {
  if (!config.hasCloudinary) {
    console.warn('[Cloudinary] Credentials missing — photo uploads disabled.');
    return false;
  }
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
  configured = true;
  console.log('[Cloudinary] Configured successfully.');
  return true;
}

export function isCloudinaryReady() {
  return configured && config.hasCloudinary;
}

export async function uploadImageBuffer(buffer, folder = 'pukaar247/general') {
  if (!isCloudinaryReady()) {
    throw new Error('Cloudinary is not configured on the server.');
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1280, height: 1280, crop: 'limit', quality: 'auto:good' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteImage(publicId) {
  if (!publicId || !isCloudinaryReady()) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn('[Cloudinary] Delete skipped:', err.message);
  }
}
