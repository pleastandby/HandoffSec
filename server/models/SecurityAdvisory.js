import mongoose from 'mongoose';

const securityAdvisorySchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    severity: { type: String, enum: ['Info', 'Medium', 'High', 'Critical'], default: 'High' },
    platform: { type: String, default: 'Multi-platform' },
    summary: { type: String, required: true },
    tips: [{ type: String }],
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const SecurityAdvisory = mongoose.model('SecurityAdvisory', securityAdvisorySchema);
