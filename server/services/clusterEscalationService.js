import { Complaint } from '../models/Complaint.js';
import { ClusterBatch } from '../models/ClusterBatch.js';
import { EscalationHistory } from '../models/EscalationHistory.js';
import { PlatformConfig } from '../models/PlatformConfig.js';
import { Comment } from '../models/Comment.js';
import { AuditLog } from '../models/AuditLog.js';
import { User } from '../models/User.js';
import { resolveAutoMailContact } from './aiService.js';
import { sendEscalationEmail } from './emailService.js';

const DEFAULT_SLA_HOURS = 48;

async function nextBatchId() {
  const count = await ClusterBatch.countDocuments();
  return `CLB-${String(count + 1).padStart(3, '0')}`;
}

async function getSystemActor() {
  const admin = await User.findOne({ role: 'admin' }).lean();
  return {
    id: admin?._id || null,
    name: 'HandoffSec Auto-Escalation Engine',
    role: 'system',
  };
}

// Find all open, non-historical complaints that have NOT yet been dispatched inside a ClusterBatch
export async function getPendingClusterCandidates() {
  const activeBatches = await ClusterBatch.find({}, { complaintIds: 1 }).lean();
  const alreadyBatched = new Set(activeBatches.flatMap((b) => b.complaintIds || []));

  const openComplaints = await Complaint.find({
    isHistoricalDemo: false,
    status: { $in: ['Pending', 'Under review', 'Awaiting platform'] },
  })
    .select('complaintId platform platformGroup aiCluster category title aiSummary priority status state isSensitive createdAt')
    .sort({ createdAt: -1 })
    .lean();

  const groups = new Map();
  for (const c of openComplaints) {
    if (alreadyBatched.has(c.complaintId)) continue;
    const cluster = c.aiCluster || 'General Digital Grievances';
    const key = `${c.platform}::${cluster}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        platform: c.platform,
        platformGroup: c.platformGroup,
        aiCluster: cluster,
        state: c.state || 'Kerala',
        complaints: [],
      });
    }
    groups.get(key).complaints.push(c);
  }

  const platformConfigs = await PlatformConfig.find().lean();
  const cfgMap = Object.fromEntries(platformConfigs.map((p) => [p.platform, p]));

  const results = [];
  for (const g of groups.values()) {
    const cfg = cfgMap[g.platform] || cfgMap.Others;
    const govTarget = await resolveAutoMailContact({
      category: g.complaints[0]?.category || g.aiCluster,
      state: g.state,
      platform: g.platform,
    });
    results.push({
      platform: g.platform,
      platformGroup: g.platformGroup,
      aiCluster: g.aiCluster,
      complaintCount: g.complaints.length,
      complaintIds: g.complaints.map((c) => c.complaintId),
      hasSensitive: g.complaints.some((c) => c.isSensitive),
      highPriorityCount: g.complaints.filter((c) => c.priority === 'Critical' || c.priority === 'High').length,
      platformAuthority: cfg?.authorityName || `${g.platform} Grievance Officer`,
      platformEmail: cfg?.grievanceEmail || 'grievance-general@platform-demo.local',
      govAuthority: govTarget?.name || 'Kerala Cyber Crime Police – SP Cyber Crime (Nodal Officer)',
      govEmail: govTarget?.email || 'spcyberops.pol@kerala.gov.in',
      slaHours: DEFAULT_SLA_HOURS,
      sampleTitles: g.complaints.slice(0, 3).map((c) => ({ id: c.complaintId, title: c.isSensitive ? 'Confidential sensitive report' : c.title, priority: c.priority })),
    });
  }

  return results.sort((a, b) => b.complaintCount - a.complaintCount);
}

// Dispatch one or all pending clusters to their respective Platform Grievance Authorities (48h SLA)
export async function dispatchClusterBatches({
  platform = '',
  aiCluster = '',
  actorId = null,
  actorName = 'Admin',
  actorRole = 'admin',
  slaHours = DEFAULT_SLA_HOURS,
} = {}) {
  const candidates = await getPendingClusterCandidates();
  const targets = candidates.filter((cand) => {
    if (platform && cand.platform !== platform) return false;
    if (aiCluster && cand.aiCluster !== aiCluster) return false;
    return true;
  });

  if (targets.length === 0) {
    return { dispatched: [], message: 'No eligible unbatched complaints matched.' };
  }

  const dispatched = [];
  const sysActor = await getSystemActor();

  for (const cand of targets) {
    const docs = await Complaint.find({ complaintId: { $in: cand.complaintIds } }).lean();
    if (docs.length === 0) continue;

    const batchId = await nextBatchId();
    const now = new Date();
    const deadlineAt = new Date(now.getTime() + slaHours * 3600 * 1000);

    // Build anonymized cluster digest email (NEVER leak reporter email/phone or sensitive harassment descriptions)
    const lines = docs.map((d, idx) => {
      const safeTitle = d.isSensitive ? '[Confidential report — details withheld; contact nodal officer securely]' : d.title;
      const safeSummary = d.isSensitive ? 'Sensitive case prioritized for confidential authority review.' : (d.aiSummary || '').slice(0, 220);
      return `${idx + 1}. [${d.complaintId}] (${d.priority}) ${safeTitle}\n   Category: ${d.category}${d.isCustomCategory ? ' (custom)' : ''} | Summary: ${safeSummary}`;
    });

    const subject = `[HandoffSec CLUSTER ${batchId}] ${docs.length} Similar "${cand.aiCluster}" Complaints — ${cand.platform}`;
    const text = [
      `Dear ${cand.platformAuthority},`,
      ``,
      `HandoffSec has AI-grouped ${docs.length} similar open complaint(s) under the unified category "${cand.aiCluster}" for ${cand.platform}.`,
      ``,
      `Cluster Batch ID: ${batchId}`,
      `Included Complaint IDs: ${cand.complaintIds.join(', ')}`,
      `Response Deadline: ${deadlineAt.toUTCString()} (${slaHours} hours)`,
      ``,
      `--- Anonymized Clustered Complaints ---`,
      ...lines,
      ``,
      `--- Automatic Escalation Policy ---`,
      `If no response is recorded within ${slaHours} hours (and no manual human hold is placed), this cluster will automatically be escalated to the authorized government cybercrime contact:`,
      `${cand.govAuthority} (${cand.govEmail}).`,
      ``,
      `Note: This digest is anonymized to protect citizen privacy. Email dispatch does not replace official NCRP/1930 registration.`,
    ].join('\n');

    const mailRes = await sendEscalationEmail({
      to: cand.platformEmail,
      subject,
      text,
      complaintId: batchId,
    });

    const batch = await ClusterBatch.create({
      batchId,
      platform: cand.platform,
      platformGroup: cand.platformGroup,
      aiCluster: cand.aiCluster,
      complaintIds: cand.complaintIds,
      complaintObjectIds: docs.map((d) => d._id),
      complaintCount: docs.length,
      platformAuthority: cand.platformAuthority,
      platformEmail: cand.platformEmail,
      platformProofRef: mailRes.proofRef,
      platformDeliveryMode: mailRes.mode,
      sentToPlatformAt: now,
      deadlineAt,
      status: 'Awaiting Platform (48h)',
      govAuthority: cand.govAuthority,
      govEmail: cand.govEmail,
      triggeredBy: actorName,
      state: cand.state || 'Kerala',
    });

    // Update each complaint in the cluster + log proof & comment
    for (const doc of docs) {
      await Complaint.updateOne(
        { _id: doc._id },
        {
          $set: {
            status: 'Awaiting platform',
            escalationStage: 'Awaiting Platform Response',
            platformAuthority: cand.platformAuthority,
            routedEmail: cand.platformEmail,
            responseDeadlineAt: deadlineAt,
          },
        }
      );

      await EscalationHistory.create({
        complaintId: doc._id,
        authority: cand.platformAuthority,
        authorityType: 'platform',
        method: `Clustered Digest Mail (${batchId} · ${docs.length} grouped)`,
        channel: cand.platformEmail,
        status: 'Awaiting Response',
        proofRef: mailRes.proofRef,
        deliveryMode: mailRes.mode,
        authorizedBy: actorName,
        notes: `Grouped with similar "${cand.aiCluster}" complaints (${cand.complaintIds.join(', ')}). Auto-escalates to ${cand.govEmail} after ${slaHours}h if no response and no manual hold.`,
        deadlineAt,
        sentAt: now,
      });

      if (actorId || sysActor.id) {
        await Comment.create({
          complaintId: doc._id,
          authorId: actorId || sysActor.id,
          authorName: actorName,
          authorRole: actorRole === 'admin' ? 'admin' : 'system',
          authorVerified: true,
          authorBadge: 'Cyber Authority',
          message: `Included in clustered authority dispatch ${batchId} (${docs.length} similar "${cand.aiCluster}" reports) sent to ${cand.platformEmail}. Monitoring ${slaHours}h response deadline.`,
          visibility: 'public',
        });
      }
    }

    await AuditLog.create({
      actorId: actorId || sysActor.id,
      actorName,
      actorRole,
      action: 'CLUSTER_BATCH_DISPATCHED',
      targetType: 'ClusterBatch',
      targetId: batchId,
      details: `${cand.platform} · "${cand.aiCluster}" (${docs.length} complaints) → ${cand.platformEmail} | Proof: ${mailRes.proofRef} (${mailRes.mode})`,
    });

    dispatched.push(batch);
  }

  return { dispatched, message: `Dispatched ${dispatched.length} clustered batch email(s).` };
}

// Check overdue 48h batches (or force-escalate one batchId for instant demo) and auto-escalate to Government Authority
export async function checkAndAutoEscalateOverdue({ forceBatchId = '', actorId = null, actorName = 'Auto-Escalation Scheduler (48h SLA)' } = {}) {
  const now = new Date();
  const query = forceBatchId
    ? { batchId: forceBatchId, platformResponded: false, manualHold: false, status: { $ne: 'Auto-Escalated to Govt' } }
    : {
        status: 'Awaiting Platform (48h)',
        platformResponded: false,
        manualHold: false,
        deadlineAt: { $lte: now },
      };

  const overdueBatches = await ClusterBatch.find(query);
  if (overdueBatches.length === 0) {
    return { escalated: [], checkedAt: now.toISOString(), message: 'No overdue batches eligible for auto-escalation.' };
  }

  const sysActor = await getSystemActor();
  const escalated = [];

  for (const batch of overdueBatches) {
    const govTarget = await resolveAutoMailContact({
      category: batch.aiCluster,
      state: batch.state || 'Kerala',
      platform: batch.platform,
    });
    const govAuthority = govTarget?.name || batch.govAuthority || 'Kerala Cyber Crime Police – SP Cyber Crime (Nodal Officer)';
    const govEmail = govTarget?.email || batch.govEmail || 'spcyberops.pol@kerala.gov.in';

    const subject = `[HandoffSec 48h ESCALATION ${batch.batchId}] No Platform Response — ${batch.complaintCount} "${batch.aiCluster}" Cases (${batch.platform})`;
    const text = [
      `To: ${govAuthority}`,
      ``,
      `Automated 48-hour escalation notice from HandoffSec.`,
      ``,
      `Cluster Batch ID: ${batch.batchId}`,
      `Platform: ${batch.platform}`,
      `AI-Sorted Problem Category: ${batch.aiCluster}`,
      `Total Affected Complaints: ${batch.complaintCount}`,
      `Complaint IDs: ${batch.complaintIds.join(', ')}`,
      ``,
      `Timeline:`,
      `• Sent to Platform Authority (${batch.platformEmail}): ${batch.sentToPlatformAt?.toUTCString()}`,
      `• Platform Dispatch Proof Ref: ${batch.platformProofRef}`,
      `• 48h Response Deadline: ${batch.deadlineAt?.toUTCString()}`,
      `• Escalation Trigger: ${forceBatchId ? 'Manual/Simulated 48h trigger (demo)' : '48 hours elapsed with NO platform response and NO manual human hold'}`,
      ``,
      `Note: Unresolved platform grievances are routed here for authorized human review and do not automatically classify every case as a cybercrime. For active financial fraud emergencies, citizens are instructed to call 1930 and file at cybercrime.gov.in.`,
    ].join('\n');

    const mailRes = await sendEscalationEmail({
      to: govEmail,
      subject,
      text,
      complaintId: batch.batchId,
    });

    batch.status = 'Auto-Escalated to Govt';
    batch.govAuthority = govAuthority;
    batch.govEmail = govEmail;
    batch.govProofRef = mailRes.proofRef;
    batch.govDeliveryMode = mailRes.mode;
    batch.escalatedToGovAt = now;
    await batch.save();

    // Update all included complaints to Escalated / Government Authority Escalation
    for (const objId of batch.complaintObjectIds || []) {
      await Complaint.updateOne(
        { _id: objId },
        {
          $set: {
            status: 'Escalated',
            escalationStage: 'Government Authority Escalation',
            platformAuthority: govAuthority,
            routedEmail: govEmail,
          },
        }
      );

      await EscalationHistory.create({
        complaintId: objId,
        authority: govAuthority,
        authorityType: 'government',
        method: `48h No-Response Auto-Escalation (${batch.batchId})`,
        channel: govEmail,
        status: 'Escalation Review',
        proofRef: mailRes.proofRef,
        deliveryMode: mailRes.mode,
        authorizedBy: actorName,
        notes: `Escalated automatically after no response from ${batch.platformEmail} within 48h (no manual human hold active).`,
        sentAt: now,
      });

      if (actorId || sysActor.id) {
        await Comment.create({
          complaintId: objId,
          authorId: actorId || sysActor.id,
          authorName: actorName,
          authorRole: 'system',
          authorVerified: true,
          authorBadge: 'Cyber Authority',
          message: `48-hour SLA elapsed with no platform response (and no manual hold). Cluster ${batch.batchId} auto-escalated to ${govAuthority} (${govEmail}) · Proof: ${mailRes.proofRef}.`,
          visibility: 'public',
        });
      }
    }

    await AuditLog.create({
      actorId: actorId || sysActor.id,
      actorName,
      actorRole: 'system',
      action: 'CLUSTER_AUTO_ESCALATED_48H',
      targetType: 'ClusterBatch',
      targetId: batch.batchId,
      details: `${batch.complaintCount} complaints → ${govEmail} | Proof: ${mailRes.proofRef} (${mailRes.mode})`,
    });

    escalated.push(batch);
  }

  return {
    escalated,
    checkedAt: now.toISOString(),
    message: `Auto-escalated ${escalated.length} overdue cluster batch(es) to government authority.`,
  };
}

let schedulerTimer = null;

export function startAutoEscalationScheduler() {
  if (schedulerTimer) return;
  const CHECK_INTERVAL_MS = 10 * 60 * 1000; // Every 10 minutes
  schedulerTimer = setInterval(async () => {
    try {
      const res = await checkAndAutoEscalateOverdue();
      if (res.escalated.length > 0) {
        console.log(`[AutoEscalation] ${res.message}`);
      }
    } catch (err) {
      console.warn('[AutoEscalation] Background check error:', err.message);
    }
  }, CHECK_INTERVAL_MS);
  console.log('[AutoEscalation] Background 48h SLA monitor started (checks every 10 min).');
}
