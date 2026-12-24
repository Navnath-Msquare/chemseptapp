import mongoose from 'mongoose';

const machineSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    machineTag: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true },
    lastServiceDate: { type: Date },
    nextServiceDate: { type: Date },
    assignedTechnician: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Operational', 'Maintenance Due', 'Under Repair', 'Decommissioned'],
      default: 'Operational',
    },
    maintenanceHistory: [
      {
        serviceDate: { type: Date, default: Date.now },
        description: { type: String },
        technician: { type: String },
        cost: { type: Number, default: 0 },
      },
    ],
  },
  { timestamps: true }
);

machineSchema.index({ companyId: 1, machineTag: 1 }, { unique: true });

export const Machine = mongoose.model('Machine', machineSchema);

