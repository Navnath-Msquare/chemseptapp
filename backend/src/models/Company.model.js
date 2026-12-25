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
    tagline: { type: String, default: 'Leaders in Separation Technology • Complete Turnkey Solutions' },
    establishedSince: { type: String, default: '2015' },
    coreMotto: {
      type: String,
      default: 'We do right things at right time with best quality at low cost at right time.',
    },
    registrationNumber: { type: String, trim: true }, // CIN
    gstNumber: { type: String, trim: true },
    logo: { type: String, default: null },
    corporateEmail: { type: String, trim: true, default: 'info@chemsept.in' },
    phone: { type: String, trim: true, default: '+91-7972-84-0160' },
    website: { type: String, trim: true, default: 'https://www.chemsept.in' },
    secondaryWebsite: { type: String, trim: true, default: 'https://chem-sep-t.vercel.app/' },
    officeAddress: { type: String },
    factoryAddress: { type: String },
    description: { type: String },
    certifications: {
      type: [String],
      default: ['ISO 9001:2015', 'ASME', 'EN', 'IS', 'TEMA', 'API', 'PED', 'CE', 'DOSH'],
    },
    services: {
      type: [String],
      default: [
        'Basic Engineering Packages (BEP)',
        'Process Detailed Engineering',
        'Procurement & Vendor Sourcing',
        '3D Plant Modeling',
        'Construction, Erection & Commissioning',
        'Site Work & Labour Services',
      ],
    },
    products: {
      type: [String],
      default: [
        'Reactors & Blenders (Jacketed, Limpet, Agitators)',
        'Evaporators (Falling Film, Forced Circulation, Multi Effect, Wiped Film)',
        'Distillation Columns & Auxiliary Equipment',
        'Heat Exchangers, Condensers & Reboilers',
        'Pressure Vessels, Storage Tanks & Industrial Scrubbers',
        'Dryers (Spray, Flash, Rotary, Fluidised Bed, Paddle, Thin Film)',
      ],
    },
    industries: {
      type: [String],
      default: [
        'Petroleum (Used Oil Refining, Lube Oil Blending)',
        'Pharma (Mobile/Super Skids, Liquid Oral, Herbal Extract)',
        'Chemical (Ethyl Acetate Plants, Methanol Recovery)',
      ],
    },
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

