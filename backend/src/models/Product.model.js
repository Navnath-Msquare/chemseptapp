import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    productCode: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    description: { type: String },
    specifications: { type: String },
    unitPrice: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    images: [{ type: String }],
    status: {
      type: String,
      enum: ['Active Catalogue', 'In Production', 'Custom Order', 'Discontinued'],
      default: 'Active Catalogue',
    },
  },
  { timestamps: true }
);

productSchema.index({ companyId: 1, productCode: 1 }, { unique: true });

export const Product = mongoose.model('Product', productSchema);

