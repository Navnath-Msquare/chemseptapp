import mongoose from 'mongoose';

const purchaseOrderSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    poNumber: { type: String, required: true, uppercase: true, trim: true },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
    },
    supplierName: { type: String, required: true },
    orderedItems: { type: String, required: true },
    orderDate: { type: Date, default: Date.now },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    paymentTerms: { type: String, default: 'Net 30 Days' },
    status: {
      type: String,
      enum: ['Draft', 'Pending Approval', 'Approved', 'Dispatched', 'Under Inspection', 'Received', 'Cancelled'],
      default: 'Pending Approval',
    },
  },
  { timestamps: true }
);

purchaseOrderSchema.index({ companyId: 1, poNumber: 1 }, { unique: true });

export const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema);

