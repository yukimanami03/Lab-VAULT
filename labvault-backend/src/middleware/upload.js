const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'equipment');
const PUBLIC_PREFIX = '/uploads/equipment/';
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXTENSIONS[file.mimetype]}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!EXTENSIONS[file.mimetype]) return cb(AppError.badRequest('Only JPG, PNG or WEBP photos are allowed'));
    return cb(null, true);
  },
});

// Expects a form field named "photo". JSON requests without a file pass straight through.
const uploadEquipmentPhoto = upload.single('photo');

function publicPathFor(file) {
  return `${PUBLIC_PREFIX}${file.filename}`;
}

// Delete a locally stored photo (ignores external URLs and missing files).
async function removeStoredImage(imagePath) {
  if (typeof imagePath !== 'string' || !imagePath.startsWith(PUBLIC_PREFIX)) return;
  const filePath = path.join(UPLOAD_DIR, path.basename(imagePath));
  await fs.promises.unlink(filePath).catch(() => {});
}

async function removeUploadedFile(file) {
  if (file && file.path) await fs.promises.unlink(file.path).catch(() => {});
}

// The browser-supplied MIME type can be faked, so also check the real file signature.
async function assertImageFile(file) {
  if (!file) return;
  const handle = await fs.promises.open(file.path, 'r');
  const header = Buffer.alloc(12);
  try {
    await handle.read(header, 0, 12, 0);
  } finally {
    await handle.close();
  }
  const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const isPng = header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = header.subarray(0, 4).toString('ascii') === 'RIFF' && header.subarray(8, 12).toString('ascii') === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) {
    await removeUploadedFile(file);
    throw AppError.badRequest('The uploaded file is not a valid image');
  }
}

module.exports = { uploadEquipmentPhoto, publicPathFor, removeStoredImage, removeUploadedFile, assertImageFile };
