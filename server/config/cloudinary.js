import { v2 as cloudinary } from 'cloudinary';

export const configureCloudinary = () => {
  if (!cloudinary.config().cloud_name) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }
  return cloudinary;
};

const AUDIO_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
  'audio/aac',
  'audio/x-m4a',
  'audio/mp4',
]);

const PDF_TYPES = new Set(['application/pdf']);

export const getResourceType = (mimetype = '') => {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (AUDIO_TYPES.has(mimetype)) return 'video';
  if (PDF_TYPES.has(mimetype)) return 'raw';
  return 'auto';
};

export const formatUploadResult = (result) => ({
  url: result.secure_url,
  public_id: result.public_id,
  format: result.format,
  resource_type: result.resource_type,
  bytes: result.bytes,
  original_filename: result.original_filename,
});
