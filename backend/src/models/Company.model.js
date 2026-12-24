import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    tagline: { type: String, default: 'Precision Chemical Separation & Mass Transfer Equipment' },
    registrationNumber: { type: String, trim: true }, // CIN
    gstNumber: { type: String, trim: true },
    logo: { type: String, default: null },
    corporateEmail: { type: String, trim: true },
    phone: { type: String, trim: true },
    website: { type: String, trim: true },
    officeAddress: { type: String },
    factoryAddress: { type: String },
    description: { type: String },
    policies: [
      {
        title: { type: String },
        content: { type: String },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    holidays: [
      {
        name: { type: String },
        date: { type: Date },
        isOptional: { type: Boolean, default: false },
      },
    ],
    announcements: [
      {
        title: { type: String },
        message: { type: String },
        publishedAt: { type: Date, default: Date.now },
        isPublished: { type: Boolean, default: true },
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Company = mongoose.model('Company', companySchema);

