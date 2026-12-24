import mongoose from 'mongoose';

const leaveSchema = new mongoose.Schema(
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
    leaveType: {
      type: String,
      enum: ['Casual Leave', 'Sick Leave', 'Paid Leave', 'Unpaid Leave', 'Half Day'],
      required: true,
    },
    isHalfDay: { type: Boolean, default: false },
    halfDaySession: {
      type: String,
      enum: ['First Half', 'Second Half', ''],
      default: '',
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalDays: { type: Number, required: true },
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

export const Leave = mongoose.model('Leave', leaveSchema);

