import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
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
      default: null,
    },
    employeeCode: {
      type: String,
      required: true,
      trim: true,
    },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    displayName: { type: String, required: true, trim: true },
    profilePhoto: { type: String, default: null },
    profilePicture: { type: String, default: null },
    faceReferencePhoto: { type: String, default: null },
    faceDescriptor: { type: [Number], default: undefined, select: false },
    faceEnrolledAt: { type: Date, default: null },
    faceEnrolledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    biometricDeviceId: { type: String, default: null, select: false },
    biometricSetupAllowed: { type: Boolean, default: false },
    biometricEnrolledAt: { type: Date, default: null },
    biometricEnrolledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    officialEmail: { type: String, required: true, lowercase: true, trim: true },
    
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    designationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Designation',
      required: true,
    },
    reportingManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    joiningDate: { type: Date, required: true, default: Date.now },
    employmentType: {
      type: String,
      enum: ['Full-Time', 'Part-Time', 'Contract', 'Intern'],
      default: 'Full-Time',
    },
    workLocation: { type: String, default: 'Pune MIDC Plant' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    status: {
      type: String,
      enum: ['Active', 'On Leave', 'Suspended', 'Resigned', 'Terminated'],
      default: 'Active',
    },

    // Personal details (Restricted/Self/HR access only)
    personal: {
      dob: { type: Date },
      gender: { type: String, enum: ['Male', 'Female', 'Other'] },
      personalMobile: { type: String },
      emergencyContactName: { type: String },
      emergencyContactPhone: { type: String },
      bloodGroup: { type: String },
      address: { type: String },
      aadhaarNumber: { type: String, select: false },
      panNumber: { type: String, select: false },
    },

    // Financial details (Restricted access only)
    financial: {
      bankName: { type: String, select: false },
      accountNumber: { type: String, select: false },
      ifscCode: { type: String, select: false },
      salaryType: {
        type: String,
        enum: ['Monthly', 'Hourly', 'Daily'],
        default: 'Monthly',
      },
      baseSalary: { type: Number, default: 25000, select: false },
      overtimeHourlyRate: { type: Number, default: 0, select: false },
    },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

employeeSchema.index({ companyId: 1, employeeCode: 1 }, { unique: true });
employeeSchema.index({ companyId: 1, officialEmail: 1 }, { unique: true });

export const Employee = mongoose.model('Employee', employeeSchema);

