import mongoose from 'mongoose';

const productionOrderSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    batchCode: { type: String, required: true, uppercase: true, trim: true },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productName: { type: String, required: true },
    targetQuantity: { type: Number, required: true },
    completedQuantity: { type: Number, default: 0 },
    unit: { type: String, default: 'units' },
    productionLine: { type: String, default: 'Assembly Line 1' },
    supervisorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    supervisorName: { type: String, default: '' },
    startDate: { type: Date, default: Date.now },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: ['Scheduled', 'In Progress', 'Completed', 'Delayed', 'Cancelled'],
      default: 'Scheduled',
    },
  },
  { timestamps: true }
);

productionOrderSchema.index({ companyId: 1, batchCode: 1 }, { unique: true });

export const ProductionOrder = mongoose.model('ProductionOrder', productionOrderSchema);

