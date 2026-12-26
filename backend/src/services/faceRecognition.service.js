import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const tf = require('@tensorflow/tfjs');
require('@tensorflow/tfjs-backend-wasm');
const faceapi = require('@vladmandic/face-api/dist/face-api.node-wasm.js');
const jpeg = require('jpeg-js');
const { PNG } = require('pngjs');

const MODEL_PATH = path.resolve(process.cwd(), 'node_modules/@vladmandic/face-api/model');

// Standard Euclidean distance threshold for 128-D face embeddings:
// <= 0.58 reliably matches the same employee across front/back cameras & lighting while rejecting others.
export const FACE_MATCH_THRESHOLD = 0.58;

let modelLoadPromise = null;

export const ensureFaceModelsLoaded = async () => {
  if (!modelLoadPromise) {
    modelLoadPromise = (async () => {
      await tf.setBackend('wasm');
      await tf.ready();
      await faceapi.nets.ssdMobilenetv1.loadFromDisk(MODEL_PATH);
      await faceapi.nets.faceLandmark68Net.loadFromDisk(MODEL_PATH);
      await faceapi.nets.faceRecognitionNet.loadFromDisk(MODEL_PATH);
    })().catch((err) => {
      modelLoadPromise = null;
      throw err;
    });
  }
  return modelLoadPromise;
};

const isPngBuffer = (buf) =>
  buf.length >= 8 &&
  buf[0] === 0x89 &&
  buf[1] === 0x50 &&
  buf[2] === 0x4e &&
  buf[3] === 0x47;

const decodeImageBufferToTensor = async (buffer) => {
  try {
    // sharp auto-rotates EXIF phone orientation and supports JPEG (incl. CMYK), PNG, WebP, AVIF, GIF, TIFF
    const { data, info } = await sharp(buffer)
      .rotate()
      .resize(640, 640, { fit: 'inside', withoutEnlargement: true })
      .toColorspace('srgb')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const rgb = new Int32Array(data.length);
    for (let i = 0; i < data.length; i += 1) {
      rgb[i] = data[i];
    }
    return tf.tensor3d(rgb, [info.height, info.width, 3], 'int32');
  } catch (sharpErr) {
    // Fallback to pure JS decoders for standard PNG / RGB JPEG buffers
    let width;
    let height;
    let rgbaData;

    try {
      if (isPngBuffer(buffer)) {
        const parsed = PNG.sync.read(buffer);
        width = parsed.width;
        height = parsed.height;
        rgbaData = parsed.data;
      } else {
        const decoded = jpeg.decode(buffer, { useTArray: true, formatAsRGBA: true });
        width = decoded.width;
        height = decoded.height;
        rgbaData = decoded.data;
      }
    } catch (decodeErr) {
      const err = new Error(
        'Unsupported or corrupted image format. Please capture or upload a clear JPG, PNG, or WEBP photo.'
      );
      err.statusCode = 400;
      throw err;
    }

    const pixelCount = width * height;
    const rgb = new Int32Array(pixelCount * 3);
    for (let i = 0, j = 0; i < pixelCount; i += 1, j += 4) {
      rgb[i * 3] = rgbaData[j];
      rgb[i * 3 + 1] = rgbaData[j + 1];
      rgb[i * 3 + 2] = rgbaData[j + 2];
    }

    let tensor = tf.tensor3d(rgb, [height, width, 3], 'int32');

    const maxDim = 640;
    if (width > maxDim || height > maxDim) {
      const scale = maxDim / Math.max(width, height);
      const newH = Math.max(1, Math.round(height * scale));
      const newW = Math.max(1, Math.round(width * scale));
      const resized = tf.tidy(() =>
        tf.image.resizeBilinear(tensor.toFloat(), [newH, newW]).toInt()
      );
      tensor.dispose();
      tensor = resized;
    }

    return tensor;
  }
};

export const normalizeFaceImageToJpegBuffer = async (imageInput) => {
  const buffer = bufferFromImageInput(imageInput);
  if (!buffer) return null;
  try {
    return await sharp(buffer)
      .rotate()
      .resize(720, 720, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();
  } catch {
    return buffer;
  }
};

export const toCompactFaceDataUri = async (imageInput, maxDim = 360, quality = 78) => {
  const buffer = bufferFromImageInput(imageInput);
  if (!buffer) return null;
  try {
    const jpg = await sharp(buffer)
      .rotate()
      .resize(maxDim, maxDim, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality })
      .toBuffer();
    return `data:image/jpeg;base64,${jpg.toString('base64')}`;
  } catch {
    return typeof imageInput === 'string' && imageInput.startsWith('data:image/')
      ? imageInput
      : null;
  }
};

export const bufferFromImageInput = (input) => {
  if (Buffer.isBuffer(input)) return input;
  if (typeof input !== 'string') return null;

  if (input.startsWith('data:image/')) {
    const commaIdx = input.indexOf(',');
    if (commaIdx === -1) return null;
    const base64 = input.slice(commaIdx + 1);
    return Buffer.from(base64, 'base64');
  }

  const normalizedPath = input.startsWith('/') ? input.slice(1) : input;
  const resolved = path.isAbsolute(input) && fs.existsSync(input)
    ? input
    : path.resolve(process.cwd(), normalizedPath);

  if (fs.existsSync(resolved)) {
    return fs.readFileSync(resolved);
  }
  return null;
};

export const extractFaceDescriptor = async (imageInput) => {
  await ensureFaceModelsLoaded();

  const buffer = bufferFromImageInput(imageInput);
  if (!buffer) {
    const err = new Error('Invalid or unreadable face image file.');
    err.statusCode = 400;
    throw err;
  }

  let tensor;
  try {
    tensor = await decodeImageBufferToTensor(buffer);
    const detections = await faceapi
      .detectAllFaces(tensor, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.40 }))
      .withFaceLandmarks()
      .withFaceDescriptors();

    if (!detections || detections.length === 0) {
      const err = new Error(
        'No clear face detected in the photo. Please look directly at the camera in good lighting.'
      );
      err.statusCode = 400;
      throw err;
    }

    if (detections.length > 1) {
      const err = new Error(
        'Multiple faces detected in the photo. Only one person should be visible in front of the camera.'
      );
      err.statusCode = 400;
      throw err;
    }

    return Array.from(detections[0].descriptor);
  } finally {
    if (tensor) tensor.dispose();
  }
};

export const compareFaceDescriptors = (liveDescriptor, registeredDescriptor) => {
  if (
    !Array.isArray(liveDescriptor) ||
    !Array.isArray(registeredDescriptor) ||
    liveDescriptor.length !== 128 ||
    registeredDescriptor.length !== 128
  ) {
    return { matched: false, distance: 1, similarity: 0 };
  }

  const distance = faceapi.euclideanDistance(liveDescriptor, registeredDescriptor);
  // Map distance [0.0..1.0] to intuitive similarity percentage
  const similarity = Math.max(0, Math.min(100, Math.round((1 - distance) * 100)));
  return {
    matched: distance <= FACE_MATCH_THRESHOLD,
    distance: Number(distance.toFixed(4)),
    similarity,
  };
};
