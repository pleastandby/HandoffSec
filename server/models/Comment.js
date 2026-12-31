import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    complaintId: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', required: true, index: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    authorRole: { type: String, enum: ['user', 'admin', 'system'], default: 'user' },
    authorVerified: { type: Boolean, default: false },
    authorBadge: { type: String, default: '' },
    message: { type: String, required: true, maxlength: 2000 },
    visibility: { type: String, enum: ['public', 'internal'], default: 'public' },
    isHelpfulTip: { type: Boolean, default: false },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export const Comment = mongoose.model('Comment', commentSchema);
