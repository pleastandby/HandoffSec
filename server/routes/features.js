import express from 'express';
import { z } from 'zod';
import {
  refineComplaintWithAI,
  refineDescriptionOnly,
  runAIClustering,
  resolveAutoMailContact,
} from '../services/aiService.js';
import { scanTarget } from '../services/virusTotalService.js';
import { SolutionArticle } from '../models/SolutionArticle.js';
import { SecurityAdvisory } from '../models/SecurityAdvisory.js';
import { Complaint } from '../models/Complaint.js';
import { AuditLog } from '../models/AuditLog.js';
import { PlatformConfig } from '../models/PlatformConfig.js';
import { EscalationHistory } from '../models/EscalationHistory.js';
import { ClusterBatch } from '../models/ClusterBatch.js';
import {
  getPendingClusterCandidates,
  dispatchClusterBatches,
  checkAndAutoEscalateOverdue,
} from '../services/clusterEscalationService.js';
import { SupportDirectory } from '../models/SupportDirectory.js';
import { User } from '../models/User.js';
import { DIRECTORY_NOTES } from '../config/directoryData.js';
import { getEmailMode } from '../services/emailService.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// POST /api/ai/refine
router.post('/ai/refine', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      message: z.string().min(3).max(4000),
      conversation: z
        .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000) }))
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please describe your issue in a sentence or two.' });
    }
    const result = await refineComplaintWithAI(parsed.data);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/refine-description (dedicated Refine button beside Description field)
router.post('/ai/refine-description', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      description: z.string().min(5).max(5000),
      platform: z.string().max(80).optional(),
      category: z.string().max(120).optional(),
      title: z.string().max(220).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Write a few words in the description box before clicking Refine.' });
    }
    const result = await refineDescriptionOnly(parsed.data);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/ai/clusters (grouped related problems including custom categories)
router.get('/ai/clusters', requireAuth, async (_req, res, next) => {
  try {
    const result = await runAIClustering({ persist: false });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/cluster (admin triggers full AI re-sort & persist)
router.post('/ai/cluster', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const result = await runAIClustering({ persist: true });
    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: 'admin',
      action: 'AI_CLUSTERING_RUN',
      targetType: 'Complaint',
      targetId: `${result.totalProcessed} records`,
      details: `Sorted into ${result.clusters.length} unified categories (${result.updatedCount} updated).`,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/directory (Govt cyber portals + Companies & Platforms sheet data)
router.get('/directory', async (req, res, next) => {
  try {
    const { type = 'all', search = '' } = req.query;
    const filter = {};
    if (type === 'government' || type === 'company') filter.directoryType = type;
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { category: rx }, { description: rx }, { state: rx }];
    }
    const entries = await SupportDirectory.find(filter).sort({ directoryType: -1, rank: 1 }).lean();
    res.json({
      government: entries.filter((e) => e.directoryType === 'government'),
      companies: entries.filter((e) => e.directoryType === 'company'),
      notes: DIRECTORY_NOTES,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/directory/route-preview (shows which Excel contact will receive auto-mail!)
router.get('/directory/route-preview', requireAuth, async (req, res, next) => {
  try {
    const { category = '', state = 'Kerala', platform = '' } = req.query;
    const target = await resolveAutoMailContact({
      category: String(category),
      state: String(state),
      platform: String(platform),
    });
    res.json({ target });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/directory/:id (admin configures auto-mail rules from Excel data)
router.patch('/directory/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const schema = z.object({
      autoMailEnabled: z.boolean().optional(),
      autoMailCategories: z.array(z.string()).optional(),
      email: z.string().email().or(z.literal('')).optional(),
      state: z.string().max(80).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid directory update values.' });

    const entry = await SupportDirectory.findByIdAndUpdate(req.params.id, parsed.data, { new: true }).lean();
    if (!entry) return res.status(404).json({ error: 'Directory contact not found.' });

    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: 'admin',
      action: 'DIRECTORY_AUTOMAIL_UPDATED',
      targetType: 'SupportDirectory',
      targetId: entry.name,
      details: `autoMailEnabled=${entry.autoMailEnabled}, categories=${(entry.autoMailCategories || []).join(', ')}`,
    });

    res.json({ entry });
  } catch (err) {
    next(err);
  }
});

// GET /api/users & PATCH /api/users/:id/verify (admin manages verified commenters)
router.get('/users', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/verify', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const schema = z.object({
      isVerified: z.boolean(),
      verificationBadge: z.enum(['Verified Citizen', 'Cyber Authority', 'Security Volunteer', '']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid verification update.' });

    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        isVerified: parsed.data.isVerified,
        verificationBadge: parsed.data.isVerified ? parsed.data.verificationBadge || 'Verified Citizen' : '',
      },
      { new: true }
    )
      .select('-password')
      .lean();
    if (!user) return res.status(404).json({ error: 'User not found.' });

    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: 'admin',
      action: 'USER_VERIFICATION_UPDATED',
      targetType: 'User',
      targetId: user.email,
      details: `Verified=${user.isVerified} (${user.verificationBadge || 'none'})`,
    });

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// POST /api/virustotal/scan
router.post('/virustotal/scan', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      target: z.string().min(3).max(500),
      type: z.enum(['url', 'domain', 'ip', 'hash', '']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid URL, domain, IP address, or file hash.' });
    }
    const report = await scanTarget(parsed.data.target, parsed.data.type || '');
    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'VIRUSTOTAL_SCAN',
      targetType: 'Indicator',
      targetId: report.target.slice(0, 80),
      details: `${report.type.toUpperCase()} scan — ${report.malicious} malicious (${report.threatStatus}, mode: ${report.mode})`,
    });
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

// GET /api/virustotal/flagged
router.get('/virustotal/flagged', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const items = await Complaint.find({
      $or: [{ flaggedThreat: true }, { virusTotalReport: { $ne: null } }],
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// GET /api/solutions
router.get('/solutions', async (req, res, next) => {
  try {
    const { search = '', category = '', platform = '' } = req.query;
    const filter = {};
    if (category && category !== 'All') filter.category = category;
    if (platform && platform !== 'All') {
      filter.$or = [{ platform }, { platform: 'All Platforms' }];
    }
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const searchCond = [{ title: rx }, { summary: rx }, { category: rx }, { platform: rx }];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }
    const articles = await SolutionArticle.find(filter).sort({ views: -1 }).lean();
    res.json({ articles });
  } catch (err) {
    next(err);
  }
});

// GET /api/solutions/:slug
router.get('/solutions/:slug', async (req, res, next) => {
  try {
    const article = await SolutionArticle.findOneAndUpdate(
      { slug: req.params.slug },
      { $inc: { views: 1 } },
      { new: true }
    ).lean();
    if (!article) return res.status(404).json({ error: 'Solution guide not found.' });
    res.json({ article });
  } catch (err) {
    next(err);
  }
});

// GET /api/advisories
router.get('/advisories', async (_req, res, next) => {
  try {
    const advisories = await SecurityAdvisory.find().sort({ publishedAt: -1 }).lean();
    res.json({ advisories });
  } catch (err) {
    next(err);
  }
});

// GET /api/escalations
router.get('/escalations', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const items = await EscalationHistory.find()
      .populate('complaintId', 'complaintId platform category priority status escalationStage responseDeadlineAt title')
      .sort({ sentAt: -1 })
      .limit(50)
      .lean();
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// GET /api/escalations/clusters — pending cluster candidates + dispatched/escalated ClusterBatches
router.get('/escalations/clusters', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const [pending, batches] = await Promise.all([
      getPendingClusterCandidates(),
      ClusterBatch.find().sort({ sentToPlatformAt: -1 }).limit(40).lean(),
    ]);
    res.json({ pending, batches });
  } catch (err) {
    next(err);
  }
});

// POST /api/escalations/clusters/dispatch — send clustered complaints email to platform authority (48h SLA)
router.post('/escalations/clusters/dispatch', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const schema = z.object({
      platform: z.string().max(80).optional(),
      aiCluster: z.string().max(150).optional(),
      slaHours: z.number().min(1).max(720).optional(),
    });
    const parsed = schema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: 'Invalid cluster dispatch parameters.' });

    const result = await dispatchClusterBatches({
      platform: parsed.data.platform || '',
      aiCluster: parsed.data.aiCluster || '',
      slaHours: parsed.data.slaHours || 48,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/escalations/clusters/:batchId/respond — record platform authority response (stops 48h escalation)
router.post('/escalations/clusters/:batchId/respond', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const note = String(req.body?.note || 'Platform authority acknowledged and responded to cluster digest.').trim();
    const batch = await ClusterBatch.findOne({ batchId: req.params.batchId });
    if (!batch) return res.status(404).json({ error: 'Cluster batch not found.' });

    batch.platformResponded = true;
    batch.platformResponseNote = note;
    batch.platformRespondedAt = new Date();
    batch.status = 'Response Received';
    await batch.save();

    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: 'admin',
      action: 'CLUSTER_RESPONSE_RECORDED',
      targetType: 'ClusterBatch',
      targetId: batch.batchId,
      details: `Platform response logged — 48h auto-escalation stopped. Note: ${note.slice(0, 120)}`,
    });

    res.json({ batch });
  } catch (err) {
    next(err);
  }
});

// POST /api/escalations/clusters/:batchId/hold — manual human intervention (pauses 48h auto-escalation)
router.post('/escalations/clusters/:batchId/hold', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const batch = await ClusterBatch.findOne({ batchId: req.params.batchId });
    if (!batch) return res.status(404).json({ error: 'Cluster batch not found.' });

    const hold = req.body?.hold !== undefined ? Boolean(req.body.hold) : !batch.manualHold;
    const reason = String(req.body?.reason || 'Manual human review in progress').trim();

    batch.manualHold = hold;
    batch.manualHoldBy = hold ? req.user.name : '';
    batch.manualHoldReason = hold ? reason : '';
    if (batch.status !== 'Auto-Escalated to Govt' && batch.status !== 'Response Received') {
      batch.status = hold ? 'Manual Hold' : 'Awaiting Platform (48h)';
    }
    await batch.save();

    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: 'admin',
      action: hold ? 'CLUSTER_MANUAL_HOLD_ON' : 'CLUSTER_MANUAL_HOLD_OFF',
      targetType: 'ClusterBatch',
      targetId: batch.batchId,
      details: hold ? `Paused 48h auto-escalation: ${reason}` : 'Resumed 48h auto-escalation monitoring.',
    });

    res.json({ batch });
  } catch (err) {
    next(err);
  }
});

// POST /api/escalations/clusters/:batchId/force-escalate — simulate 48h elapsed & trigger immediate govt escalation
router.post('/escalations/clusters/:batchId/force-escalate', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const result = await checkAndAutoEscalateOverdue({
      forceBatchId: req.params.batchId,
      actorId: req.user._id,
      actorName: `${req.user.name} (48h Escalation Trigger)`,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/escalations/clusters/run-check — run overdue 48h check right now
router.post('/escalations/clusters/run-check', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const result = await checkAndAutoEscalateOverdue({
      actorId: req.user._id,
      actorName: `${req.user.name} (Manual SLA Sweep)`,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/settings/platforms
router.get('/settings/platforms', requireAuth, async (_req, res, next) => {
  try {
    const platforms = await PlatformConfig.find().sort({ platform: 1 }).lean();
    res.json({
      platforms,
      integrations: {
        ai: process.env.GEMINI_API_KEY
          ? `Live Gemini (${process.env.GEMINI_MODEL || 'gemini-2.0-flash'})`
          : process.env.OPENAI_API_KEY
          ? `Live OpenAI (${process.env.OPENAI_MODEL || 'gpt-4o-mini'})`
          : 'Built-in Smart Engine (no API key needed)',
        virusTotal: process.env.VIRUSTOTAL_API_KEY ? 'Live VirusTotal API v3' : 'Simulated Threat Engine (safe offline demo)',
        email: getEmailMode() === 'smtp' ? 'Live SMTP Configured' : 'Nodemailer jsonTransport (demo proof mode)',
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/settings/platforms/:platform
router.patch('/settings/platforms/:platform', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const schema = z.object({
      authorityName: z.string().min(2).max(150).optional(),
      grievanceEmail: z.string().email().optional(),
      responseDeadlineHours: z.number().min(1).max(720).optional(),
      escalationAuthority: z.string().min(2).max(200).optional(),
      notes: z.string().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid platform configuration values.' });
    const config = await PlatformConfig.findOneAndUpdate(
      { platform: req.params.platform },
      parsed.data,
      { new: true }
    ).lean();
    if (!config) return res.status(404).json({ error: 'Platform config not found.' });
    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: 'admin',
      action: 'SETTINGS_UPDATED',
      targetType: 'PlatformConfig',
      targetId: req.params.platform,
      details: `Updated deadline/channel settings for ${req.params.platform} (${config.responseDeadlineHours}h).`,
    });
    res.json({ config });
  } catch (err) {
    next(err);
  }
});

// GET /api/audit-logs
router.get('/audit-logs', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(60).lean();
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

export default router;
