import express from 'express';
import { Complaint } from '../models/Complaint.js';
import { EscalationHistory } from '../models/EscalationHistory.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const ORDERED_GROUPS = ['Meta (Instagram/Facebook)', 'Telegram', 'Google', 'WhatsApp', 'Phone / Call / SMS', 'Others'];

function buildDateWindow(range, startDate, endDate) {
  const now = new Date();
  let start = null;
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (startDate || endDate) {
    start = startDate ? new Date(startDate) : new Date(now.getTime() - 30 * 86400000);
    if (endDate) {
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    }
  } else if (range === 'daily') {
    start = new Date(now.getTime() - 24 * 3600 * 1000);
  } else if (range === 'weekly') {
    start = new Date(now.getTime() - 7 * 86400000);
  } else if (range === 'monthly') {
    start = new Date(now.getTime() - 30 * 86400000);
  } else {
    start = new Date(now.getTime() - 30 * 86400000);
  }

  const durationMs = Math.max(86400000, end.getTime() - start.getTime());
  const prevEnd = new Date(start.getTime());
  const prevStart = new Date(start.getTime() - durationMs);

  return { start, end, prevStart, prevEnd };
}

function pctChange(curr, prev) {
  if (prev === 0) return curr > 0 ? 100 : 0;
  return Math.round(((curr - prev) / prev) * 100);
}

// GET /api/analytics (Admin full analytics; anonymized summary available for user trending widgets via /trending-public)
router.get('/trending-public', async (_req, res, next) => {
  try {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 86400000);

    const [curr, prev] = await Promise.all([
      Complaint.aggregate([
        { $match: { createdAt: { $gte: weekAgo } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      Complaint.aggregate([
        { $match: { createdAt: { $gte: twoWeeksAgo, $lt: weekAgo } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const prevMap = Object.fromEntries(prev.map((p) => [p._id, p.count]));
    const trending = curr.map((c) => ({
      problem: c._id,
      count: c.count,
      changePercent: pctChange(c.count, prevMap[c._id] || 0),
    }));

    res.json({ trending });
  } catch (err) {
    next(err);
  }
});

// GET /api/analytics/community-public — Anonymized platform-wise analytics for Users to explore community trends
router.get('/community-public', async (req, res, next) => {
  try {
    const { range = 'monthly' } = req.query;
    const { start, end } = buildDateWindow(String(range), '', '');
    const rangeMatch = { createdAt: { $gte: start, $lte: end } };

    const [
      totalComplaints,
      resolvedComplaints,
      publicSolvedCount,
      allPlatformAgg,
      rangePlatformAgg,
      clusterAgg,
      timelineAgg,
    ] = await Promise.all([
      Complaint.countDocuments({}),
      Complaint.countDocuments({ status: { $in: ['Resolved', 'Closed'] } }),
      Complaint.countDocuments({ isPublicCase: true, isSensitive: { $ne: true } }),
      Complaint.aggregate([{ $group: { _id: '$platformGroup', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $match: rangeMatch }, { $group: { _id: '$platformGroup', count: { $sum: 1 } } }]),
      Complaint.aggregate([
        { $match: { aiCluster: { $ne: '' } } },
        { $group: { _id: '$aiCluster', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      Complaint.aggregate([
        { $match: rangeMatch },
        {
          $group: {
            _id: { $dateToString: { format: range === 'daily' ? '%H:00' : '%Y-%m-%d', date: '$createdAt' } },
            complaints: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const useAgg = range === 'monthly' ? allPlatformAgg : rangePlatformAgg;
    const platMap = Object.fromEntries(useAgg.map((p) => [p._id, p.count]));
    const platformBreakdown = ORDERED_GROUPS.map((name) => ({
      platform: name,
      shortName:
        name === 'Meta (Instagram/Facebook)'
          ? 'Meta'
          : name === 'Phone / Call / SMS'
          ? 'Calls/SMS'
          : name,
      complaints: platMap[name] || 0,
    }));

    res.json({
      range,
      summary: {
        totalComplaints,
        resolvedComplaints,
        resolutionRate: totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0,
        publicSolvedCount,
      },
      platformBreakdown,
      topClusters: clusterAgg.map((c) => ({ cluster: c._id, count: c.count })),
      timeline: timelineAgg.map((t) => ({
        date: t._id,
        complaints: t.complaints,
        resolved: t.resolved,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { range = 'monthly', startDate = '', endDate = '' } = req.query;
    const { start, end, prevStart, prevEnd } = buildDateWindow(range, startDate, endDate);

    // Overview KPIs across all complaints in DB (or selected date window when custom dates given)
    const kpiMatch = startDate || endDate ? { createdAt: { $gte: start, $lte: end } } : {};
    const rangeMatch = { createdAt: { $gte: start, $lte: end } };
    const prevMatch = { createdAt: { $gte: prevStart, $lt: prevEnd } };

    const [
      totalComplaints,
      pendingComplaints,
      resolvedComplaints,
      highRiskComplaints,
      flaggedThreats,
      platformAgg,
      allPlatformAgg,
      categoryCurr,
      categoryPrev,
      statusAgg,
      priorityAgg,
      timelineAgg,
      pendingEscalations,
    ] = await Promise.all([
      Complaint.countDocuments(kpiMatch),
      Complaint.countDocuments({ ...kpiMatch, status: { $in: ['Pending', 'Under review', 'Awaiting platform', 'Escalated'] } }),
      Complaint.countDocuments({ ...kpiMatch, status: { $in: ['Resolved', 'Closed'] } }),
      Complaint.countDocuments({ ...kpiMatch, priority: { $in: ['Critical', 'High'] } }),
      Complaint.countDocuments({ ...kpiMatch, flaggedThreat: true }),
      Complaint.aggregate([
        { $match: rangeMatch },
        { $group: { _id: '$platformGroup', count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $group: { _id: '$platformGroup', count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $match: rangeMatch },
        { $group: { _id: { category: '$category', platform: '$platform' }, count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $match: prevMatch },
        { $group: { _id: { category: '$category', platform: '$platform' }, count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([{ $match: kpiMatch }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $match: kpiMatch }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Complaint.aggregate([
        { $match: rangeMatch },
        {
          $group: {
            _id: {
              $dateToString: {
                format: range === 'daily' ? '%H:00' : '%Y-%m-%d',
                date: '$createdAt',
              },
            },
            complaints: { $sum: 1 },
            resolved: {
              $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
            },
            highRisk: {
              $sum: { $cond: [{ $in: ['$priority', ['Critical', 'High']] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      EscalationHistory.countDocuments({ status: { $in: ['Awaiting Response', 'Escalation Review', 'Dispatched (Proof Recorded)'] } }),
    ]);

    // When showing default monthly view, use exact all-platform totals if dates aren't overridden
    const usePlatformAgg = range === 'monthly' && !startDate && !endDate ? allPlatformAgg : platformAgg;
    const platMap = Object.fromEntries(usePlatformAgg.map((p) => [p._id, p.count]));
    const platformBreakdown = ORDERED_GROUPS.map((name) => ({
      platform: name,
      shortName: name === 'Meta (Instagram/Facebook)' ? 'Meta' : name,
      complaints: platMap[name] || 0,
    }));

    // Build trending problems leaderboard (grouped cleanly by recognizable phrases)
    const currCatTotals = {};
    const prevCatTotals = {};
    for (const row of categoryCurr) {
      const label =
        row._id.category === 'Account disabled' && row._id.platform === 'Instagram'
          ? 'Instagram account disabled'
          : row._id.category === 'Financial scam' && row._id.platform === 'Telegram'
          ? 'Telegram financial scams'
          : row._id.category === 'Account hacked'
          ? 'Social media account hacked'
          : row._id.category === 'Phishing links'
          ? 'Phishing links & fraudulent websites'
          : row._id.category;
      currCatTotals[label] = (currCatTotals[label] || 0) + row.count;
    }
    for (const row of categoryPrev) {
      const label =
        row._id.category === 'Account disabled' && row._id.platform === 'Instagram'
          ? 'Instagram account disabled'
          : row._id.category === 'Financial scam' && row._id.platform === 'Telegram'
          ? 'Telegram financial scams'
          : row._id.category === 'Account hacked'
          ? 'Social media account hacked'
          : row._id.category === 'Phishing links'
          ? 'Phishing links & fraudulent websites'
          : row._id.category;
      prevCatTotals[label] = (prevCatTotals[label] || 0) + row.count;
    }

    const trendingProblems = Object.entries(currCatTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([problem, count], idx) => ({
        rank: idx + 1,
        problem,
        count,
        previousCount: prevCatTotals[problem] || 0,
        changePercent: pctChange(count, prevCatTotals[problem] || 0),
      }));

    // Weekly Cybersecurity Report (auto-generated from real DB numbers)
    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const twoWeeksAgo = new Date(Date.now() - 14 * 86400000);
    const [thisWeekCount, lastWeekCount] = await Promise.all([
      Complaint.countDocuments({ createdAt: { $gte: weekAgo } }),
      Complaint.countDocuments({ createdAt: { $gte: twoWeeksAgo, $lt: weekAgo } }),
    ]);

    const topPlatform = [...platformBreakdown].sort((a, b) => b.complaints - a.complaints)[0] || {
      platform: 'Meta (Instagram/Facebook)',
      complaints: 0,
    };
    const topCategory = trendingProblems[0] || { problem: 'Instagram account disabled', count: 0 };

    const weeklyReport = {
      generatedAt: new Date().toISOString(),
      periodLabel: `${weekAgo.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
      thisWeekCount,
      lastWeekCount,
      wowChangePercent: pctChange(thisWeekCount, lastWeekCount),
      mostReportedPlatform: topPlatform.platform,
      mostReportedPlatformCount: topPlatform.complaints,
      mostCommonCategory: topCategory.problem,
      mostCommonCategoryCount: topCategory.count,
      flaggedMaliciousLinks: flaggedThreats,
      emergingThreats: [
        'Fake "Instagram Copyright Violation" DM phishing campaigns redirecting to look-alike domains.',
        'Telegram prepaid-task & crypto investment groups using small initial payouts as bait.',
        'Malicious Android APK files disguised as wedding invitations shared on WhatsApp.',
      ],
      preventiveMeasures: [
        'Recommend app-based 2FA (TOTP) and WhatsApp 6-digit PIN across all recovery guides.',
        'Flag and scan every submitted URL via VirusTotal before any investigator opens a ticket.',
        'Encourage users to complete official platform appeals first and preserve transaction IDs.',
      ],
    };

    res.json({
      range,
      window: { start: start.toISOString(), end: end.toISOString() },
      kpis: {
        totalComplaints,
        pendingComplaints,
        resolvedComplaints,
        highRiskComplaints,
        flaggedThreats,
        pendingEscalations,
        resolutionRate: totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0,
      },
      platformBreakdown,
      trendingProblems,
      statusBreakdown: statusAgg.map((s) => ({ name: s._id, value: s.count })),
      priorityBreakdown: priorityAgg.map((p) => ({ name: p._id, value: p.count })),
      timeline: timelineAgg.map((t) => ({
        date: t._id,
        complaints: t.complaints,
        resolved: t.resolved,
        highRisk: t.highRisk,
      })),
      weeklyReport,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
