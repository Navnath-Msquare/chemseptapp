import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    description: { type: String },
    permissions: [
      {
        module: { type: String, required: true },
        actions: [{ type: String, enum: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export'] }],
      },
    ],
    isSystemRole: { type: Boolean, default: false },
  },
  { timestamps: true }
);

roleSchema.index({ companyId: 1, slug: 1 }, { unique: true });

export const Role = mongoose.model('Role', roleSchema);

