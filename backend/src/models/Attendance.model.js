import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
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
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    dateString: {
      type: String, // Indian Standard Time YYYY-MM-DD (e.g. '2026-11-03')
      index: true,
    },
    checkInTime: { type: Date },
    checkOutTime: { type: Date },
    checkInFormatted: { type: String }, // e.g. '09:05 AM' (IST)
    checkOutFormatted: { type: String }, // e.g. '05:35 PM' (IST)
    totalWorkingMinutes: { type: Number, default: 0 },
    totalWorkingHours: { type: String, default: '' }, // e.g. '8h 30m'
    isLate: { type: Boolean, default: false },
    lateMinutes: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Half Day', 'On Leave', 'Holiday', 'Weekly Off'],
      default: 'Present',
    },
    punchSource: {
      type: String,
      enum: ['Biometric Gateway', 'Web Portal', 'Mobile App'],
      default: 'Biometric Gateway',
    },
    verificationMethod: {
      type: String,
      enum: ['Face Capture', 'Device Biometric', 'Biometric Gate', 'Manual / Web'],
      default: 'Face Capture',
    },
    faceVerified: { type: Boolean, default: false },
    faceMatchScore: { type: Number, default: null },
    faceDistance: { type: Number, default: null },
    biometricVerified: { type: Boolean, default: false },
    checkInSelfie: { type: String, default: null },
    checkOutSelfie: { type: String, default: null },
    checkInLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      address: { type: String, default: 'ChemSepT Plant Biometric Gate (MIDC Chakan)' },
    },
    checkOutLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      address: { type: String, default: 'ChemSepT Plant Biometric Gate (MIDC Chakan)' },
    },
    correctionRequest: {
      isRequested: { type: Boolean, default: false },
      requestedCheckIn: { type: Date },
      requestedCheckOut: { type: Date },
      reason: { type: String },
      status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
      adminComment: { type: String },
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ companyId: 1, employeeId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ companyId: 1, employeeId: 1, dateString: 1 });

export const Attendance = mongoose.model('Attendance', attendanceSchema);
