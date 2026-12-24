import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    itemCode: { type: String, required: true, uppercase: true, trim: true },
    itemName: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Raw Metal', 'Chemical Reagent', 'Seals & Gaskets', 'Adsorbent', 'Consumables', 'Finished Goods'],
      required: true,
    },
    stockOnHand: { type: Number, required: true, default: 0 },
    reorderLevel: { type: Number, required: true, default: 10 },
    unit: { type: String, default: 'units' },
    warehouseLocation: { type: String, default: 'Main Store' },
    status: {
      type: String,
      enum: ['Optimal', 'Low Stock', 'Critical'],
      default: 'Optimal',
    },
    transactions: [
      {
        type: { type: String, enum: ['IN', 'OUT', 'ADJUSTMENT'] },
        quantity: { type: Number },
        referenceId: { type: String },
        remarks: { type: String },
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

inventorySchema.index({ companyId: 1, itemCode: 1 }, { unique: true });

export const Inventory = mongoose.model('Inventory', inventorySchema);

