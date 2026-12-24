import mongoose from 'mongoose';

const designationSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    careerLevel: {
      type: String,
      default: 'L3 - Mid',
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

designationSchema.index({ companyId: 1, code: 1 }, { unique: true });

export const Designation = mongoose.model('Designation', designationSchema);

