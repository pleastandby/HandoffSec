import mongoose from 'mongoose';

const evidenceSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const resolutionStepSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    detail: { type: String, required: true },
  },
  { _id: false }
);

const financialFraudSchema = new mongoose.Schema(
  {
    isFinancialFraud: { type: Boolean, default: false },
    amountLost: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    paymentMethod: { type: String, default: '' },
    transactionId: { type: String, default: '' },
    bankOrApp: { type: String, default: '' },
    incidentDate: { type: String, default: '' },
    state: { type: String, default: 'Kerala' },
    called1930: { type: Boolean, default: false },
    ncrpFiled: { type: Boolean, default: false },
    ncrpAckNumber: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    routedEmail: { type: String, default: '' },
    routedOrganisation: { type: String, default: '' },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    platform: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    platformGroup: {
      type: String,
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    isCustomCategory: { type: Boolean, default: false },
    aiCluster: { type: String, default: '', index: true },
    title: { type: String, required: true, trim: true, maxlength: 220 },
    description: { type: String, required: true, maxlength: 6000 },
    aiSummary: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Under review', 'Awaiting platform', 'Escalated', 'Resolved', 'Closed'],
      default: 'Pending',
      index: true,
    },
    escalationStage: {
      type: String,
      enum: [
        'Complaint Submitted',
        'Sent to Platform Grievance Authority',
        'Awaiting Platform Response',
        'Government Authority Escalation',
        'Resolution',
      ],
      default: 'Complaint Submitted',
    },
    evidence: [evidenceSchema],
    submittedUrl: { type: String, default: '' },
    virusTotalReport: { type: mongoose.Schema.Types.Mixed, default: null },
    flaggedThreat: { type: Boolean, default: false, index: true },
    authorizationConfirmed: { type: Boolean, default: false },
    authorizedAt: { type: Date, default: null },
    platformAuthority: { type: String, default: '' },
    routedEmail: { type: String, default: '' },
    responseDeadlineAt: { type: Date, default: null },
    platformResponse: { type: String, default: '' },
    resolutionGuide: {
      summary: { type: String, default: '' },
      steps: [resolutionStepSchema],
      officialLink: { type: String, default: '' },
      helpfulCount: { type: Number, default: 0 },
    },
    financialFraudDetails: { type: financialFraudSchema, default: () => ({}) },
    isPublicCase: { type: Boolean, default: false, index: true },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    selfHelpTried: { type: Boolean, default: false },
    aiRecommendedEscalation: { type: Boolean, default: true },
    isHistoricalDemo: { type: Boolean, default: false, index: true },
    isSensitive: { type: Boolean, default: false },
    state: { type: String, default: 'Kerala' },
  },
  { timestamps: true }
);

complaintSchema.index({ createdAt: -1, platformGroup: 1 });
complaintSchema.index({ category: 1, createdAt: -1 });
complaintSchema.index({ aiCluster: 1, createdAt: -1 });

export function toPlatformGroup(platform) {
  const p = String(platform || '').toLowerCase();
  if (p === 'instagram' || p === 'facebook' || p.includes('meta')) {
    return 'Meta (Instagram/Facebook)';
  }
  if (p === 'telegram') return 'Telegram';
  if (p === 'google' || p === 'gmail' || p === 'youtube') return 'Google';
  if (p === 'whatsapp') return 'WhatsApp';
  if (p.includes('phone') || p.includes('sms') || p.includes('call')) return 'Phone / Call / SMS';
  return 'Others';
}

export const Complaint = mongoose.model('Complaint', complaintSchema);
