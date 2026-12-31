import mongoose from 'mongoose';

const clusterBatchSchema = new mongoose.Schema(
  {
    batchId: { type: String, required: true, unique: true, index: true },
    platform: { type: String, required: true, index: true },
    platformGroup: { type: String, required: true },
    aiCluster: { type: String, required: true, index: true },
    complaintIds: [{ type: String, required: true }],
    complaintObjectIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' }],
    complaintCount: { type: Number, required: true, default: 0 },
    platformAuthority: { type: String, required: true },
    platformEmail: { type: String, required: true },
    platformProofRef: { type: String, default: '' },
    platformDeliveryMode: { type: String, enum: ['smtp', 'simulated-smtp', 'manual'], default: 'simulated-smtp' },
    sentToPlatformAt: { type: Date, default: Date.now },
    deadlineAt: { type: Date, required: true, index: true },
    platformResponded: { type: Boolean, default: false },
    platformResponseNote: { type: String, default: '' },
    platformRespondedAt: { type: Date, default: null },
    manualHold: { type: Boolean, default: false, index: true },
    manualHoldBy: { type: String, default: '' },
    manualHoldReason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Awaiting Platform (48h)', 'Response Received', 'Manual Hold', 'Auto-Escalated to Govt'],
      default: 'Awaiting Platform (48h)',
      index: true,
    },
    govAuthority: { type: String, default: '' },
    govEmail: { type: String, default: '' },
    govProofRef: { type: String, default: '' },
    govDeliveryMode: { type: String, default: '' },
    escalatedToGovAt: { type: Date, default: null },
    triggeredBy: { type: String, default: 'Auto-Cluster Engine' },
    state: { type: String, default: 'Kerala' },
  },
  { timestamps: true }
);

export const ClusterBatch = mongoose.model('ClusterBatch', clusterBatchSchema);
