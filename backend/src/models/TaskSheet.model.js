import mongoose from 'mongoose';

const taskSheetSchema = new mongoose.Schema(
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
      default: null,
      index: true,
    },
    employeeName: { type: String },
    submitterEmail: { type: String },
    submitterRole: { type: String, default: 'EMPLOYEE' },
    taskDate: { type: Date, required: true },
    projectName: { type: String, default: 'General / Operations' },
    taskTitle: { type: String, required: true },
    description: { type: String, default: '' },
    startTime: { type: String },
    endTime: { type: String },
    totalHours: { type: Number, default: 8 },
    completedWork: { type: String },
    pendingWork: { type: String },
    blockers: { type: String, default: 'None' },
    attachmentUrl: { type: String, default: null },
    attachmentName: { type: String, default: null },
    attachmentType: { type: String, default: null }, // 'excel', 'pdf', 'csv', 'other'
    attachmentSize: { type: String, default: null },
    attachments: [{ type: String }],
    status: {
      type: String,
      enum: ['Draft', 'Submitted', 'Approved', 'Needs Revision'],
      default: 'Submitted',
    },
    adminFeedback: { type: String, default: '' },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const TaskSheet = mongoose.model('TaskSheet', taskSheetSchema);

