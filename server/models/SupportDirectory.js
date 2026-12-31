import mongoose from 'mongoose';

const supportDirectorySchema = new mongoose.Schema(
  {
    directoryType: {
      type: String,
      enum: ['government', 'company'],
      required: true,
      index: true,
    },
    rank: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'Cybercrime Authority' },
    email: { type: String, default: '', trim: true },
    contactRoute: { type: String, default: '' },
    description: { type: String, default: '' },
    estimatedResponsePotential: { type: String, default: '' },
    whyRankedHere: { type: String, default: '' },
    officialSource: { type: String, default: '' },
    businessRoute: { type: String, default: '' },
    purposeTag: {
      type: String,
      enum: [
        'nodal',
        'escalation',
        'coordination',
        'collaboration',
        'info',
        'incident',
        'vulnerability',
        'training',
        'hygiene',
        'platform',
      ],
      default: 'platform',
    },
    state: { type: String, default: 'All India' },
    autoMailCategories: [{ type: String }],
    autoMailEnabled: { type: Boolean, default: false },
    cautionNote: { type: String, default: '' },
  },
  { timestamps: true }
);

supportDirectorySchema.index({ directoryType: 1, rank: 1 });

export const SupportDirectory = mongoose.model('SupportDirectory', supportDirectorySchema);
