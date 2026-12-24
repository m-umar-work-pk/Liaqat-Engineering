import { Router } from 'express';
import multer from 'multer';
import { auth } from '../middleware/auth.js';
import { configureCloudinary, formatUploadResult, getResourceType } from '../config/cloudinary.js';

const router = Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed =
      file.mimetype.startsWith('image/') ||
      file.mimetype.startsWith('video/') ||
      file.mimetype.startsWith('audio/') ||
      file.mimetype === 'application/pdf';

    if (allowed) {
      cb(null, true);
    } else {
      cb(new Error('Only images, videos, audio files, and PDFs are allowed'));
    }
  },
});

const uploadToCloudinary = async (file, folder) => {
  const cloudinary = configureCloudinary();
  const resourceType = getResourceType(file.mimetype);
  const b64 = file.buffer.toString('base64');
  const dataURI = `data:${file.mimetype};base64,${b64}`;

  const options = {
    folder: `liaqat_engineering/${folder}`,
    resource_type: resourceType,
  };

  if (resourceType === 'raw') {
    options.format = 'pdf';
  }

  const result = await cloudinary.uploader.upload(dataURI, options);
  return formatUploadResult(result);
};

router.post('/', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const folder = req.body.folder || 'uploads';
    const result = await uploadToCloudinary(req.file, folder);
    res.json(result);
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ message: 'Upload failed: ' + err.message });
  }
});

router.post('/multiple', auth, upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files provided' });
    }

    const folder = req.body.folder || 'uploads';
    const results = [];

    for (const file of req.files) {
      results.push(await uploadToCloudinary(file, folder));
    }

    res.json(results);
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ message: 'Upload failed: ' + err.message });
  }
});

router.delete('/:public_id', auth, async (req, res) => {
  try {
    const cloudinary = configureCloudinary();
    const { public_id } = req.params;
    await cloudinary.uploader.destroy(public_id, { resource_type: 'auto' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Delete failed' });
  }
});

export default router;
