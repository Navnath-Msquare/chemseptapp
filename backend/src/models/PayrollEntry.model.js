import mongoose from 'mongoose';

const payrollEntrySchema = new mongoose.Schema(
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
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2000, max: 2100 },
    entryType: {
      type: String,
      enum: ['ADVANCE', 'PAYMENT', 'BONUS', 'OVERTIME', 'DEDUCTION'],
      required: true,
    },
    amount: { type: Number, required: true, min: 1 },
    paymentMode: {
      type: String,
      enum: ['Bank Transfer', 'UPI', 'Cash', 'Cheque', 'Adjustment'],
      default: 'Bank Transfer',
    },
    date: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '' },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

payrollEntrySchema.index({ companyId: 1, employeeId: 1, year: 1, month: 1 });

export const PayrollEntry = mongoose.model('PayrollEntry', payrollEntrySchema);
