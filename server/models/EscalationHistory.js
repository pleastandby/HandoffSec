import mongoose from 'mongoose';

const escalationHistorySchema = new mongoose.Schema(
  {
    complaintId: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', required: true, index: true },
    authority: { type: String, required: true },
    authorityType: { type: String, enum: ['platform', 'government', 'internal'], default: 'platform' },
    method: { type: String, required: true },
    channel: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Queued', 'Dispatched (Proof Recorded)', 'Awaiting Response', 'Response Received', 'Escalation Review', 'Closed'],
      default: 'Dispatched (Proof Recorded)',
    },
    proofRef: { type: String, default: '' },
    deliveryMode: { type: String, enum: ['smtp', 'simulated-smtp', 'manual'], default: 'simulated-smtp' },
    authorizedBy: { type: String, default: '' },
    notes: { type: String, default: '' },
    deadlineAt: { type: Date, default: null },
    sentAt: { type: Date, default: Date.now },
    responseAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const EscalationHistory = mongoose.model('EscalationHistory', escalationHistorySchema);
