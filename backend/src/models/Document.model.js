import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    docCode: { 
      type: String, 
      uppercase: true, 
      trim: true,
      default: () => 'DOC-' + Math.floor(1000 + Math.random() * 9000),
    },
    title: { 
      type: String, 
      required: true, 
      trim: true 
    },
    description: { 
      type: String, 
      default: '', 
      trim: true 
    },
    category: {
      type: String,
      enum: ['Safety & Regulatory', 'Certifications', 'R&D Engineering', 'Human Resources', 'Financial', 'Company Policy', 'Contracts', 'General'],
      default: 'General',
    },
    fileName: { 
      type: String, 
      required: true 
    },
    originalName: {
      type: String,
      default: '',
    },
    fileStoragePath: { 
      type: String, 
      required: true, 
      select: false 
    }, // Absolute/relative storage path - NEVER exposed to client directly
    filePath: { 
      type: String, 
      select: false 
    },
    fileType: { 
      type: String, 
      default: 'application/pdf' 
    },
    mimeType: { 
      type: String, 
      default: 'application/pdf' 
    },
    fileSize: { 
      type: Number, 
      default: 0 
    },
    fileSizeBytes: { 
      type: Number, 
      default: 0 
    },
    visibility: {
      type: String,
      enum: ['ALL_EMPLOYEES', 'MANAGEMENT_ONLY', 'HR_ONLY', 'CONFIDENTIAL'],
      default: 'ALL_EMPLOYEES',
    },
    accessLevel: {
      type: String,
      enum: ['All Employees', 'Management Only', 'R&D Confidential', 'Public / Client'],
      default: 'All Employees',
    },
    targetAudience: {
      type: String,
      default: 'ALL_EMPLOYEES',
    },
    publishStatus: {
      type: String,
      enum: ['Draft', 'Published', 'Archived'],
      default: 'Published',
    },
    downloadCount: { 
      type: Number, 
      default: 0 
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    uploaderName: {
      type: String,
      default: 'Authorized Admin',
    },
  },
  { timestamps: true }
);

documentSchema.index({ companyId: 1, publishStatus: 1, visibility: 1 });

export const Document = mongoose.model('Document', documentSchema);
