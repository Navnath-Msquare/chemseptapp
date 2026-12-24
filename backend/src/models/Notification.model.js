import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null for company-wide notifications
      index: true,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
      index: true,
    },
    targetAudience: {
      type: String,
      enum: ['ALL_EMPLOYEES', 'ROLE_BASED', 'INDIVIDUAL', 'DEPARTMENT'],
      default: 'ALL_EMPLOYEES',
    },
    targetRole: {
      type: String,
      default: null,
    },
    title: { 
      type: String, 
      required: true 
    },
    message: { 
      type: String, 
      required: true 
    },
    type: {
      type: String,
      enum: ['info', 'warning', 'success', 'danger'],
      default: 'info',
    },
    module: {
      type: String,
      default: 'general',
    },
    recordId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    isRead: { 
      type: Boolean, 
      default: false,
      index: true,
    },
    readAt: { 
      type: Date, 
      default: null 
    },
  },
  { timestamps: true }
);

notificationSchema.index({ companyId: 1, userId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
