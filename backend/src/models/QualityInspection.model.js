import mongoose from 'mongoose';

const qualityInspectionSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    inspectionCode: { type: String, required: true, uppercase: true, trim: true },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductionOrder',
    },
    batchReference: { type: String, required: true },
    productName: { type: String, required: true },
    inspectorName: { type: String, required: true },
    parametersChecked: { type: String, required: true },
    certificateNumber: { type: String, default: '' },
    result: {
      type: String,
      enum: ['Passed', 'Re-work Needed', 'Rejected'],
      default: 'Passed',
    },
    inspectionDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

qualityInspectionSchema.index({ companyId: 1, inspectionCode: 1 }, { unique: true });

export const QualityInspection = mongoose.model('QualityInspection', qualityInspectionSchema);

