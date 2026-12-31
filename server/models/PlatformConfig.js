import mongoose from 'mongoose';

const platformConfigSchema = new mongoose.Schema(
  {
    platform: { type: String, required: true, unique: true },
    authorityName: { type: String, required: true },
    grievanceEmail: { type: String, required: true },
    supportUrl: { type: String, required: true },
    responseDeadlineHours: { type: Number, default: 72 },
    escalationAuthority: { type: String, default: 'National Cyber Grievance Portal (Authorized Channel)' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const PlatformConfig = mongoose.model('PlatformConfig', platformConfigSchema);
