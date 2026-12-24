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
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueName = `${cleanBase}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type: ${ext}. Only PDF, JPG, JPEG, and PNG formats are permitted.`));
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
