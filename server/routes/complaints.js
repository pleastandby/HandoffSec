import express from 'express';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import { Complaint, toPlatformGroup } from '../models/Complaint.js';
import { Comment } from '../models/Comment.js';
import { EscalationHistory } from '../models/EscalationHistory.js';
import { PlatformConfig } from '../models/PlatformConfig.js';
import { AuditLog } from '../models/AuditLog.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { uploadEvidence, UPLOAD_DIR } from '../middleware/upload.js';
import { scanTarget } from '../services/virusTotalService.js';
import { sendEscalationEmail } from '../services/emailService.js';
import { classifyToUnifiedCluster, resolveAutoMailContact } from '../services/aiService.js';

const router = express.Router();
const PRIORITY_RANK = { Critical: 4, High: 3, Medium: 2, Low: 1 };

async function generateComplaintId() {
  const count = await Complaint.countDocuments();
  let nextNum = count + 1;
  const existing = await Complaint.findOne({ complaintId: `CMP${String(nextNum).padStart(3, '0')}` }).lean();
  if (existing) nextNum += Math.floor(Math.random() * 50) + 1;
  return `CMP${String(nextNum).padStart(3, '0')}`;
}

async function findComplaintByParam(idOrCode) {
  if (mongoose.Types.ObjectId.isValid(idOrCode)) {
    const byId = await Complaint.findById(idOrCode).populate('userId', 'name email role phone isVerified verificationBadge');
    if (byId) return byId;
  }
  return Complaint.findOne({ complaintId: idOrCode.toUpperCase() }).populate(
    'userId',
    'name email role phone isVerified verificationBadge'
  );
}

// GET /api/complaints/community — anonymized public/resolved cases (Reddit-style hub!)
router.get('/community', requireAuth, async (req, res, next) => {
  try {
    const { search = '', cluster = '', platformGroup = '', status = 'All', sort = 'helpful' } = req.query;
    const filter = { isPublicCase: true, isSensitive: { $ne: true } };

    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ complaintId: rx }, { title: rx }, { category: rx }, { platform: rx }, { aiCluster: rx }];
    }
    if (cluster && cluster !== 'All') filter.aiCluster = cluster;
    if (platformGroup && platformGroup !== 'All') filter.platformGroup = platformGroup;
    if (status === 'Resolved') filter.status = { $in: ['Resolved', 'Closed'] };

    const sortOpt =
      sort === 'recent'
        ? { createdAt: -1 }
        : { 'resolutionGuide.helpfulCount': -1, createdAt: -1 };

    const items = await Complaint.find(filter)
      .select(
        'complaintId platform platformGroup category isCustomCategory aiCluster title aiSummary priority status escalationStage resolutionGuide upvotes createdAt updatedAt flaggedThreat'
      )
      .sort(sortOpt)
      .limit(30)
      .lean();

    const ids = items.map((i) => i._id);
    const commentCounts = await Comment.aggregate([
      { $match: { complaintId: { $in: ids }, visibility: 'public' } },
      { $group: { _id: '$complaintId', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(commentCounts.map((c) => [c._id.toString(), c.count]));

    res.json({
      items: items.map((i) => ({
        ...i,
        upvoteCount: i.upvotes?.length || 0,
        upvotedByMe: (i.upvotes || []).some((u) => u.toString() === req.user._id.toString()),
        commentCount: countMap[i._id.toString()] || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/complaints
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const {
      search = '',
      platform = '',
      platformGroup = '',
      category = '',
      aiCluster = '',
      priority = '',
      status = '',
      flagged = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = '1',
      limit = '15',
      includeHistorical = 'true',
      startDate = '',
      endDate = '',
    } = req.query;

    const filter = {};
    if (req.user.role !== 'admin') {
      filter.userId = req.user._id;
    } else if (includeHistorical === 'false') {
      filter.isHistoricalDemo = false;
    }

    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ complaintId: rx }, { title: rx }, { category: rx }, { platform: rx }, { aiCluster: rx }];
    }
    if (platform && platform !== 'All') filter.platform = platform;
    if (platformGroup && platformGroup !== 'All') filter.platformGroup = platformGroup;
    if (category && category !== 'All') filter.category = category;
    if (aiCluster && aiCluster !== 'All') filter.aiCluster = aiCluster;
    if (priority && priority !== 'All') filter.priority = priority;
    if (status && status !== 'All') filter.status = status;
    if (flagged === 'true') filter.flaggedThreat = true;

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));

    let items = [];
    let total = 0;

    if (sortBy === 'priority') {
      const dir = sortOrder === 'asc' ? 1 : -1;
      const pipeline = [
        { $match: filter },
        {
          $addFields: {
            priorityWeight: {
              $switch: {
                branches: [
                  { case: { $eq: ['$priority', 'Critical'] }, then: 4 },
                  { case: { $eq: ['$priority', 'High'] }, then: 3 },
                  { case: { $eq: ['$priority', 'Medium'] }, then: 2 },
                ],
                default: 1,
              },
            },
          },
        },
        { $sort: { priorityWeight: dir, createdAt: -1 } },
        { $skip: (pageNum - 1) * limitNum },
        { $limit: limitNum },
      ];
      [items, total] = await Promise.all([
        Complaint.aggregate(pipeline),
        Complaint.countDocuments(filter),
      ]);
      if (req.user.role === 'admin') {
        await Complaint.populate(items, { path: 'userId', select: 'name email isVerified verificationBadge' });
      }
    } else {
      const dir = sortOrder === 'asc' ? 1 : -1;
      const sortObj = sortBy === 'updatedAt' ? { updatedAt: dir } : { createdAt: dir };
      [items, total] = await Promise.all([
        Complaint.find(filter)
          .populate('userId', 'name email isVerified verificationBadge')
          .sort(sortObj)
          .skip((pageNum - 1) * limitNum)
          .limit(limitNum)
          .lean(),
        Complaint.countDocuments(filter),
      ]);
    }

    res.json({
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/complaints
router.post('/', requireAuth, uploadEvidence.array('evidence', 5), async (req, res, next) => {
  try {
    const createSchema = z.object({
      platform: z.string().min(2).max(80),
      category: z.string().min(2).max(120),
      isCustomCategory: z.union([z.boolean(), z.string()]).optional(),
      title: z.string().min(4).max(220),
      description: z.string().min(10).max(6000),
      aiSummary: z.string().max(1500).optional(),
      priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
      submittedUrl: z.string().max(500).optional(),
      state: z.string().max(80).optional(),
      authorizationConfirmed: z.union([z.boolean(), z.string()]).optional(),
      selfHelpTried: z.union([z.boolean(), z.string()]).optional(),
      isPublicCase: z.union([z.boolean(), z.string()]).optional(),
      aiRecommendedEscalation: z.union([z.boolean(), z.string()]).optional(),
      virusTotalReport: z.any().optional(),
      financialFraudDetails: z.any().optional(),
    });

    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please check your complaint details (platform, category, title, and description are required).',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const d = parsed.data;
    const authorizationConfirmed = d.authorizationConfirmed === true || d.authorizationConfirmed === 'true';
    const isCustomCategory = d.isCustomCategory === true || d.isCustomCategory === 'true';
    const selfHelpTried = d.selfHelpTried === true || d.selfHelpTried === 'true';
    const clusterInfo = classifyToUnifiedCluster(`${d.category} ${d.title} ${d.description}`);
    const isSensitive = clusterInfo.sensitive || /sexual|harass|extort/i.test(d.category);
    const isPublicCase = isSensitive ? false : d.isPublicCase === true || d.isPublicCase === 'true';

    let vtReport = null;
    if (d.virusTotalReport) {
      vtReport = typeof d.virusTotalReport === 'string' ? JSON.parse(d.virusTotalReport) : d.virusTotalReport;
    } else if (d.submittedUrl && d.submittedUrl.trim()) {
      try {
        vtReport = await scanTarget(d.submittedUrl.trim());
      } catch {
        vtReport = null;
      }
    }

    let finDetails = {};
    if (d.financialFraudDetails) {
      finDetails =
        typeof d.financialFraudDetails === 'string'
          ? JSON.parse(d.financialFraudDetails)
          : d.financialFraudDetails;
    }

    const state = finDetails.state || d.state || 'Kerala';
    const flaggedThreat = Boolean(
      vtReport && (Number(vtReport.malicious || 0) >= 1 || /malicious/i.test(vtReport.threatStatus || ''))
    );

    const priority =
      isSensitive
        ? 'Critical'
        : flaggedThreat && PRIORITY_RANK[d.priority || 'Medium'] < 3
        ? 'High'
        : d.priority || clusterInfo.priority;

    // Auto-resolve email target from the imported Excel SupportDirectory!
    const routedContact = await resolveAutoMailContact({
      category: d.category,
      state,
      platform: d.platform,
    });

    const cfg = await PlatformConfig.findOne({ platform: d.platform }).lean();
    const deadlineHours = cfg?.responseDeadlineHours || 72;
    const now = new Date();
    const deadlineAt = new Date(now.getTime() + deadlineHours * 3600 * 1000);
    const complaintId = await generateComplaintId();

    const evidence = (req.files || []).map((f) => ({
      filename: f.filename,
      originalName: f.originalname,
      mimeType: f.mimetype,
      size: f.size,
      uploadedAt: now,
    }));

    const routedEmail = routedContact?.email || cfg?.grievanceEmail || 'spcyberops.pol@kerala.gov.in';
    const routedAuthority = routedContact?.name || cfg?.authorityName || `${d.platform} Grievance Officer`;

    const complaint = await Complaint.create({
      complaintId,
      userId: req.user._id,
      platform: d.platform,
      platformGroup: toPlatformGroup(d.platform),
      category: d.category.trim(),
      isCustomCategory,
      aiCluster: clusterInfo.cluster,
      title: d.title,
      description: d.description,
      aiSummary:
        d.aiSummary ||
        `AI-classified into "${clusterInfo.cluster}" (${d.category}, priority: ${priority}).`,
      priority,
      status: authorizationConfirmed ? 'Awaiting platform' : 'Pending',
      escalationStage: authorizationConfirmed ? 'Sent to Platform Grievance Authority' : 'Complaint Submitted',
      evidence,
      submittedUrl: d.submittedUrl?.trim() || '',
      virusTotalReport: vtReport,
      flaggedThreat,
      authorizationConfirmed,
      authorizedAt: authorizationConfirmed ? now : null,
      platformAuthority: routedAuthority,
      routedEmail,
      responseDeadlineAt: deadlineAt,
      financialFraudDetails: {
        ...finDetails,
        state,
        isFinancialFraud: Boolean(finDetails.isFinancialFraud || /financial|scam|money|upi/i.test(d.category)),
        routedEmail,
        routedOrganisation: routedAuthority,
      },
      isPublicCase,
      isSensitive,
      selfHelpTried,
      aiRecommendedEscalation: clusterInfo.escalationNeeded,
      state,
      isHistoricalDemo: false,
    });

    await Comment.create({
      complaintId: complaint._id,
      authorId: req.user._id,
      authorName: 'HandoffSec System',
      authorRole: 'system',
      authorVerified: true,
      authorBadge: 'Cyber Authority',
      message: `Complaint ${complaintId} registered and AI-sorted into "${clusterInfo.cluster}".${
        isSensitive ? ' Marked strictly confidential.' : ''
      }${flaggedThreat ? ` Threat intelligence flagged ${vtReport.malicious} detections.` : ''}`,
      visibility: 'public',
    });

    // Auto-mail using the configured Excel SupportDirectory contact!
    if (authorizationConfirmed && routedEmail) {
      const mailRes = await sendEscalationEmail({
        to: routedEmail,
        subject: `[HandoffSec ${complaintId}] ${d.category} (${clusterInfo.cluster}) — ${d.platform}`,
        text: `Complaint ID: ${complaintId}\nJurisdiction/State: ${state}\nPlatform: ${d.platform}\nCategory: ${d.category}${isCustomCategory ? ' (User-defined)' : ''}\nAI Cluster: ${clusterInfo.cluster}\nPriority: ${priority}\n\nSummary:\n${complaint.aiSummary}\n\nDescription:\n${d.description}${
          complaint.financialFraudDetails?.isFinancialFraud
            ? `\n\nFinancial Fraud Details:\nAmount: ${complaint.financialFraudDetails.currency} ${complaint.financialFraudDetails.amountLost}\nMethod: ${complaint.financialFraudDetails.paymentMethod}\nTransaction/UTR: ${complaint.financialFraudDetails.transactionId}\nBank/App: ${complaint.financialFraudDetails.bankOrApp}\n1930 Called: ${complaint.financialFraudDetails.called1930 ? 'Yes' : 'No — URGENT REMINDER ISSUED'}`
            : ''
        }`,
        complaintId,
      });

      await EscalationHistory.create({
        complaintId: complaint._id,
        authority: routedAuthority,
        authorityType: routedContact?.directoryType === 'government' ? 'government' : 'platform',
        method: 'Auto-Mail (Configured from Support Directory)',
        channel: routedEmail,
        status: 'Dispatched (Proof Recorded)',
        proofRef: mailRes.proofRef,
        deliveryMode: mailRes.mode,
        authorizedBy: req.user.name,
        notes: `${mailRes.disclaimer} (Auto-routed via Support Directory rank #${routedContact?.rank || 1}.)`,
        deadlineAt,
        sentAt: now,
      });
    }

    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'COMPLAINT_CREATED',
      targetType: 'Complaint',
      targetId: complaintId,
      details: `${d.platform} · ${d.category}${isCustomCategory ? ' [CUSTOM]' : ''} → ${clusterInfo.cluster} (${priority})`,
    });

    res.status(201).json({ complaint, routedContact: { name: routedAuthority, email: routedEmail } });
  } catch (err) {
    next(err);
  }
});

// GET /api/complaints/:id
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const complaint = await findComplaintByParam(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const ownerId = complaint.userId?._id?.toString() || complaint.userId?.toString();
    const isOwner = ownerId === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isPublicReadable = Boolean(complaint.isPublicCase && !complaint.isSensitive);

    if (!isAdmin && !isOwner && !isPublicReadable) {
      return res.status(403).json({ error: 'You do not have permission to view this private complaint.' });
    }

    const commentFilter = { complaintId: complaint._id };
    if (!isAdmin) commentFilter.visibility = 'public';

    const [comments, escalations, platformConfig, autoMailTarget] = await Promise.all([
      Comment.find(commentFilter).sort({ createdAt: 1 }).lean(),
      isAdmin || isOwner
        ? EscalationHistory.find({ complaintId: complaint._id }).sort({ sentAt: 1 }).lean()
        : Promise.resolve([]),
      PlatformConfig.findOne({ platform: complaint.platform }).lean(),
      resolveAutoMailContact({ category: complaint.category, state: complaint.state, platform: complaint.platform }),
    ]);

    const obj = complaint.toObject();
    obj.upvoteCount = obj.upvotes?.length || 0;
    obj.upvotedByMe = (obj.upvotes || []).some((u) => u.toString() === req.user._id.toString());

    // Privacy guard: anonymize reporter & hide private evidence/PII when viewed by community users
    if (!isAdmin && !isOwner) {
      delete obj.userId;
      delete obj.evidence;
      delete obj.financialFraudDetails;
      delete obj.routedEmail;
      obj.anonymizedCommunityView = true;
    }

    res.json({
      complaint: obj,
      comments: comments.map((cm) => ({
        ...cm,
        upvoteCount: cm.upvotes?.length || 0,
        upvotedByMe: (cm.upvotes || []).some((u) => u.toString() === req.user._id.toString()),
      })),
      escalations,
      platformConfig,
      autoMailTarget: autoMailTarget
        ? { name: autoMailTarget.name, email: autoMailTarget.email, officialSource: autoMailTarget.officialSource }
        : null,
      permissions: {
        canEditStatus: isAdmin,
        canComment: isAdmin || isOwner || (isPublicReadable && Boolean(req.user.isVerified)),
        isOwner,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/complaints/:id (admin status/stage/priority/resolution guide management)
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const complaint = await findComplaintByParam(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const schema = z.object({
      status: z.enum(['Pending', 'Under review', 'Awaiting platform', 'Escalated', 'Resolved', 'Closed']).optional(),
      priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
      escalationStage: z
        .enum([
          'Complaint Submitted',
          'Sent to Platform Grievance Authority',
          'Awaiting Platform Response',
          'Government Authority Escalation',
          'Resolution',
        ])
        .optional(),
      platformResponse: z.string().max(2000).optional(),
      flaggedThreat: z.boolean().optional(),
      isPublicCase: z.boolean().optional(),
      aiCluster: z.string().max(120).optional(),
      resolutionGuide: z
        .object({
          summary: z.string().max(800).optional(),
          officialLink: z.string().max(500).optional(),
          steps: z
            .array(z.object({ title: z.string().min(1).max(200), detail: z.string().min(1).max(1000) }))
            .optional(),
        })
        .optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid update values.' });

    const changes = [];
    for (const [key, val] of Object.entries(parsed.data)) {
      if (val === undefined) continue;
      if (key === 'resolutionGuide') {
        complaint.resolutionGuide = {
          ...(complaint.resolutionGuide?.toObject?.() || complaint.resolutionGuide || {}),
          ...val,
        };
        changes.push('resolutionGuide updated');
      } else if (key === 'isPublicCase' && complaint.isSensitive && val === true) {
        // Protect sensitive harassment/privacy reports from accidental public exposure
        complaint.isPublicCase = false;
      } else if (complaint[key] !== val) {
        changes.push(`${key}: "${complaint[key]}" → "${val}"`);
        complaint[key] = val;
      }
    }

    if (parsed.data.status === 'Resolved' || parsed.data.status === 'Closed') {
      complaint.escalationStage = 'Resolution';
    }

    await complaint.save();

    if (changes.length > 0) {
      await AuditLog.create({
        actorId: req.user._id,
        actorName: req.user.name,
        actorRole: 'admin',
        action: 'COMPLAINT_UPDATED',
        targetType: 'Complaint',
        targetId: complaint.complaintId,
        details: changes.join('; '),
      });

      if (parsed.data.status) {
        await Comment.create({
          complaintId: complaint._id,
          authorId: req.user._id,
          authorName: req.user.name,
          authorRole: 'admin',
          authorVerified: true,
          authorBadge: req.user.verificationBadge || 'Cyber Authority',
          message: `Status updated to "${parsed.data.status}"${
            parsed.data.platformResponse ? ` — ${parsed.data.platformResponse}` : ''
          }.`,
          visibility: 'public',
        });
      }
    }

    res.json({ complaint });
  } catch (err) {
    next(err);
  }
});

// POST /api/complaints/:id/upvote
router.post('/:id/upvote', requireAuth, async (req, res, next) => {
  try {
    const complaint = await findComplaintByParam(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const uid = req.user._id.toString();
    const exists = (complaint.upvotes || []).some((u) => u.toString() === uid);
    if (exists) {
      complaint.upvotes = complaint.upvotes.filter((u) => u.toString() !== uid);
    } else {
      complaint.upvotes.push(req.user._id);
    }
    if (complaint.resolutionGuide) {
      complaint.resolutionGuide.helpfulCount = Math.max(
        0,
        (complaint.resolutionGuide.helpfulCount || 0) + (exists ? -1 : 1)
      );
    }
    await complaint.save();

    res.json({
      upvoted: !exists,
      upvoteCount: complaint.upvotes.length,
      helpfulCount: complaint.resolutionGuide?.helpfulCount || 0,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/complaints/:id/comments (verified users can comment on public cases!)
router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const complaint = await findComplaintByParam(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const ownerId = complaint.userId?._id?.toString() || complaint.userId?.toString();
    const isOwner = ownerId === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isPublic = Boolean(complaint.isPublicCase && !complaint.isSensitive);

    if (!isAdmin && !isOwner) {
      if (!isPublic) {
        return res.status(403).json({ error: 'Not authorized to comment on this private complaint.' });
      }
      if (!req.user.isVerified) {
        return res.status(403).json({
          error: 'Only verified users can comment on community complaints. Ask an administrator to verify your account.',
        });
      }
    }

    const schema = z.object({
      message: z.string().min(1).max(2000),
      visibility: z.enum(['public', 'internal']).optional(),
      isHelpfulTip: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Comment message is required.' });

    const visibility = isAdmin ? parsed.data.visibility || 'public' : 'public';

    const comment = await Comment.create({
      complaintId: complaint._id,
      authorId: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      authorVerified: Boolean(req.user.isVerified || isAdmin),
      authorBadge: req.user.verificationBadge || (isAdmin ? 'Cyber Authority' : ''),
      message: parsed.data.message.trim(),
      visibility,
      isHelpfulTip: Boolean(parsed.data.isHelpfulTip),
    });

    if (isAdmin) {
      await AuditLog.create({
        actorId: req.user._id,
        actorName: req.user.name,
        actorRole: 'admin',
        action: visibility === 'internal' ? 'INTERNAL_NOTE_ADDED' : 'COMMENT_ADDED',
        targetType: 'Complaint',
        targetId: complaint.complaintId,
        details: `${visibility} comment added.`,
      });
    }

    res.status(201).json({ comment: { ...comment.toObject(), upvoteCount: 0, upvotedByMe: false } });
  } catch (err) {
    next(err);
  }
});

// POST /api/complaints/:id/comments/:commentId/upvote
router.post('/:id/comments/:commentId/upvote', requireAuth, async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found.' });

    const uid = req.user._id.toString();
    const exists = (comment.upvotes || []).some((u) => u.toString() === uid);
    if (exists) {
      comment.upvotes = comment.upvotes.filter((u) => u.toString() !== uid);
    } else {
      comment.upvotes.push(req.user._id);
    }
    await comment.save();
    res.json({ upvoted: !exists, upvoteCount: comment.upvotes.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/complaints/:id/escalate (auto-routes from SupportDirectory Excel data!)
router.post('/:id/escalate', requireAuth, async (req, res, next) => {
  try {
    const complaint = await findComplaintByParam(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const ownerId = complaint.userId?._id?.toString() || complaint.userId?.toString();
    if (req.user.role !== 'admin' && ownerId !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to escalate this complaint.' });
    }

    const schema = z.object({
      authorityType: z.enum(['platform', 'government']).default('government'),
      customEmail: z.string().email().optional().or(z.literal('')),
      customAuthority: z.string().max(200).optional(),
      authorizationConfirmed: z.boolean(),
      notes: z.string().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !parsed.data.authorizationConfirmed) {
      return res.status(400).json({
        error: 'Explicit user/admin authorization is required before submitting or escalating externally.',
      });
    }

    const autoTarget = await resolveAutoMailContact({
      category: complaint.category,
      state: complaint.state || 'Kerala',
      platform: complaint.platform,
    });
    const cfg = await PlatformConfig.findOne({ platform: complaint.platform }).lean();

    const isGov = parsed.data.authorityType === 'government';
    const authority =
      parsed.data.customAuthority ||
      (isGov ? autoTarget?.name || cfg?.escalationAuthority : cfg?.authorityName) ||
      'Kerala Cyber Crime Police – SP Cyber Crime (Nodal Officer)';
    const channel =
      parsed.data.customEmail ||
      (isGov ? autoTarget?.email : cfg?.grievanceEmail) ||
      'spcyberops.pol@kerala.gov.in';

    const now = new Date();
    const deadlineAt = new Date(now.getTime() + (isGov ? 120 : cfg?.responseDeadlineHours || 72) * 3600 * 1000);

    const mailRes = await sendEscalationEmail({
      to: channel,
      subject: `[HandoffSec ${isGov ? 'ESCALATION' : 'GRIEVANCE'}] ${complaint.complaintId} — ${complaint.category}`,
      text: `Complaint ID: ${complaint.complaintId}\nPlatform: ${complaint.platform}\nCategory: ${complaint.category}\nCluster: ${complaint.aiCluster}\nPriority: ${complaint.priority}\nAuthorized By: ${req.user.name}\n\nSummary:\n${complaint.aiSummary}\n\nNotes:\n${parsed.data.notes || 'Escalation follow-up requested.'}`,
      complaintId: complaint.complaintId,
    });

    const record = await EscalationHistory.create({
      complaintId: complaint._id,
      authority,
      authorityType: parsed.data.authorityType,
      method: 'Auto-Mail (Support Directory Configured)',
      channel,
      status: isGov ? 'Escalation Review' : 'Dispatched (Proof Recorded)',
      proofRef: mailRes.proofRef,
      deliveryMode: mailRes.mode,
      authorizedBy: req.user.name,
      notes: `${parsed.data.notes ? parsed.data.notes + ' — ' : ''}${mailRes.disclaimer}`,
      deadlineAt,
      sentAt: now,
    });

    complaint.authorizationConfirmed = true;
    complaint.authorizedAt = complaint.authorizedAt || now;
    complaint.responseDeadlineAt = deadlineAt;
    complaint.routedEmail = channel;
    complaint.platformAuthority = authority;
    if (isGov) {
      complaint.status = 'Escalated';
      complaint.escalationStage = 'Government Authority Escalation';
    } else {
      complaint.status = 'Awaiting platform';
      complaint.escalationStage = 'Awaiting Platform Response';
    }
    await complaint.save();

    await Comment.create({
      complaintId: complaint._id,
      authorId: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      authorVerified: true,
      authorBadge: req.user.verificationBadge || '',
      message: `Authorized ${isGov ? 'authority escalation' : 'platform notice'} dispatched to ${authority} (${channel}) · Ref: ${mailRes.proofRef}.`,
      visibility: 'public',
    });

    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: isGov ? 'GOV_ESCALATION_REVIEW' : 'PLATFORM_ESCALATION_SENT',
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `To: ${channel} | Proof: ${mailRes.proofRef}`,
    });

    res.status(201).json({ escalation: record, complaint, disclaimer: mailRes.disclaimer });
  } catch (err) {
    next(err);
  }
});

// GET /api/complaints/:id/evidence/:filename
router.get('/:id/evidence/:filename', requireAuth, async (req, res, next) => {
  try {
    const complaint = await findComplaintByParam(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const ownerId = complaint.userId?._id?.toString() || complaint.userId?.toString();
    if (req.user.role !== 'admin' && ownerId !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied to private evidence file.' });
    }

    const safeName = path.basename(req.params.filename);
    const meta = (complaint.evidence || []).find((e) => e.filename === safeName);
    if (!meta) return res.status(404).json({ error: 'Evidence file not found.' });

    const fullPath = path.join(UPLOAD_DIR, safeName);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'File missing.' });

    res.setHeader('Content-Type', meta.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${meta.originalName.replace(/"/g, '')}"`);
    res.sendFile(fullPath);
  } catch (err) {
    next(err);
  }
});

export default router;
