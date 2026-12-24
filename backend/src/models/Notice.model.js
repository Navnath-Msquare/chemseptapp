import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      default: 'General',
    },
    attachment: {
      type: String,
      default: null,
    },
    attachmentType: {
      type: String,
      default: null,
    },
    fileName: {
      type: String,
      default: null,
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      default: 'Management',
    },
    targetAudience: {
      type: String,
      enum: ['ALL_EMPLOYEES', 'SELECTED_DEPARTMENTS', 'SELECTED_EMPLOYEES'],
      default: 'ALL_EMPLOYEES',
    },
    targetDepartments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
      },
    ],
    targetEmployees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
      },
    ],
    publishDate: {
      type: Date,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['Draft', 'Published', 'Archived'],
      default: 'Published',
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

noticeSchema.pre('validate', function (next) {
  if (this.content && !this.description) {
    this.description = this.content;
  } else if (this.description && !this.content) {
    this.content = this.description;
  }
  next();
});

noticeSchema.index({ companyId: 1, isPublished: 1, publishDate: -1 });

export const Notice = mongoose.model('Notice', noticeSchema);

