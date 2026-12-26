import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDir = 'uploads';
const docDir = path.join(uploadDir, 'documents');
const noticeDir = path.join(uploadDir, 'notices');
const attendanceDir = path.join(uploadDir, 'attendance');
const facesDir = path.join(uploadDir, 'faces');

[uploadDir, docDir, noticeDir, attendanceDir, facesDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const target = `${req.baseUrl || ''}${req.originalUrl || ''}`;
    if (target.includes('documents')) {
      cb(null, docDir);
    } else if (target.includes('notices')) {
      cb(null, noticeDir);
    } else if (target.includes('face-enroll') || target.includes('employees')) {
      cb(null, facesDir);
    } else if (target.includes('attendance')) {
      cb(null, attendanceDir);
    } else {
      cb(null, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || (file.mimetype?.startsWith('image/') ? '.jpg' : '');
    const cleanBase = path.basename(file.originalname || 'upload', ext).replace(/[^a-zA-Z0-9_-]/g, '_') || 'upload';
    const uniqueName = `${cleanBase}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.jfif', '.bmp', '.gif', '.heic', '.heif', '.avif'];
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isImageMime = Boolean(file.mimetype && file.mimetype.toLowerCase().startsWith('image/'));

  if (allowedExtensions.includes(ext) || isImageMime) {
    cb(null, true);
  } else {
    const err = new Error(`Unsupported file format (${ext || file.mimetype || 'unknown'}). Please upload JPG, PNG, WEBP, or PDF.`);
    err.statusCode = 400;
    cb(err);
  }
};

export const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB maximum
  fileFilter,
});

export const documentUpload = uploadMiddleware.single('file');
export const noticeUpload = uploadMiddleware.single('attachment');
export const attendancePhotoUpload = uploadMiddleware.single('selfie');
export const faceEnrollUpload = uploadMiddleware.single('facePhoto');
