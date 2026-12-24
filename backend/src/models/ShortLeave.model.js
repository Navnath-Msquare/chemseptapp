import mongoose from 'mongoose';

const shortLeaveSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    date: { type: Date, required: true },
    fromTime: { type: String, required: true }, // e.g. "09:00" or "16:00"
    toTime: { type: String, required: true },   // e.g. "11:00" or "18:00"
    slotLabel: { type: String, default: '' },   // e.g. "09:00 AM - 11:00 AM"
    durationHours: { type: Number, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
      default: 'Pending',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    adminComment: { type: String, default: '' },
  },
  { timestamps: true }
);

export const ShortLeave = mongoose.model('ShortLeave', shortLeaveSchema);

