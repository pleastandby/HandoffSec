import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  TrendingUp,
  ArrowDownRight,
  Sparkles,
  RefreshCw,
  Send,
  Clock,
  PauseCircle,
  PlayCircle,
  CheckCircle2,
  ShieldAlert,
  Mail,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { AIClusterSummary, AnalyticsResponse, EscalationItem } from '../types';
import { StatusBadge, PriorityBadge, formatDateTime } from '../components/Badges';

interface PendingClusterCandidate {
  platform: string;
  platformGroup: string;
  aiCluster: string;
  complaintCount: number;
  complaintIds: string[];
  hasSensitive: boolean;
  highPriorityCount: number;
  platformAuthority: string;
  platformEmail: string;
  govAuthority: string;
  govEmail: string;
  slaHours: number;
  sampleTitles: { id: string; title: string; priority: string }[];
}

interface ClusterBatchRecord {
  _id: string;
  batchId: string;
  platform: string;
  aiCluster: string;
  complaintIds: string[];
  complaintCount: number;
  platformAuthority: string;
  platformEmail: string;
  platformProofRef: string;
  platformDeliveryMode: string;
  sentToPlatformAt: string;
  deadlineAt: string;
  platformResponded: boolean;
  platformResponseNote: string;
  manualHold: boolean;
  manualHoldBy: string;
  manualHoldReason: string;
  status: string;
  govAuthority: string;
  govEmail: string;
  govProofRef: string;
  escalatedToGovAt?: string | null;
}

function formatRemaining(deadlineIso: string) {
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  if (diffMs <= 0) return 'Overdue (48h elapsed)';
  const hrs = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `${hrs}h ${mins}m left`;
}

export function AdminTrending() {
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [clusters, setClusters] = useState<AIClusterSummary[]>([]);
  const [clustering, setClustering] = useState(false);
  const [clusterNote, setClusterNote] = useState('');

  useEffect(() => {
    apiRequest<AnalyticsResponse>('/api/analytics?range=weekly').then(setData).catch(() => {});
    apiRequest<{ clusters: AIClusterSummary[] }>('/api/ai/clusters')
      .then((d) => setClusters(d.clusters || []))
      .catch(() => {});
  }, []);

  const handleRunClustering = async () => {
    setClustering(true);
    setClusterNote('');
    try {
      const res = await apiRequest<{ updatedCount: number; totalProcessed: number; clusters: AIClusterSummary[] }>(
        '/api/ai/cluster',
        { method: 'POST' }
      );
      setClusters(res.clusters || []);
      setClusterNote(
        `AI sorted ${res.totalProcessed.toLocaleString()} complaints into ${res.clusters.length} unified categories (${res.updatedCount} newly assigned).`
      );
    } finally {
      setClustering(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D] flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-[#155EEF]" />
            Trending Problems & AI Category Clustering
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            AI automatically groups related problems — including user-defined custom categories — into unified categories.
          </p>
        </div>
        <button
          onClick={handleRunClustering}
          disabled={clustering}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-xs font-semibold shadow-sm disabled:opacity-60 self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${clustering ? 'animate-spin' : ''}`} />
          {clustering ? 'Sorting with AI…' : 'Sort & Group All with AI'}
        </button>
      </div>

      {clusterNote && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          {clusterNote}
        </div>
      )}

      {/* AI Unified Problem Clusters */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-[#172B4D] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#155EEF]" />
          AI-Sorted Unified Problem Categories ({clusters.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clusters.map((cl) => (
            <button
              key={cl.cluster}
              onClick={() => navigate(`/admin/complaints?aiCluster=${encodeURIComponent(cl.cluster)}`)}
              className="hs-card hs-card-hover p-5 text-left space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-[#172B4D] leading-snug">{cl.cluster}</h3>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#155EEF] text-xs font-bold shrink-0">
                  {cl.count}
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                {cl.resolutionRate}% resolved ({cl.resolvedCount} solved)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cl.rawCategories.slice(0, 3).map((rc) => (
                  <span key={rc} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                    {rc}
                  </span>
                ))}
                {cl.customCategoriesMerged.map((cc) => (
                  <span key={cc} className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-medium">
                    Custom: {cc}
                  </span>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="truncate pr-2">Samples: {cl.sampleIds.join(', ')}</span>
                <span className="text-[#155EEF] font-semibold shrink-0">View cases →</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Weekly Leaderboard */}
      <div className="hs-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 font-semibold text-sm text-[#172B4D]">
          Week-over-Week Trend Ranking
        </div>
        <div className="divide-y divide-slate-100">
          {(data?.trendingProblems || []).map((item) => {
            const up = item.changePercent >= 0;
            const max = data?.trendingProblems[0]?.count || 1;
            const widthPct = Math.max(8, Math.round((item.count / max) * 100));
            return (
              <div key={item.problem} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-9 h-9 rounded-xl bg-[#F4F8FF] border border-blue-100 text-[#155EEF] font-bold flex items-center justify-center shrink-0">
                  #{item.rank}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#172B4D]">{item.problem}</span>
                    <span className="text-xs font-bold text-[#172B4D]">{item.count} complaints</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-[#155EEF] rounded-full" style={{ width: `${widthPct}%` }} />
                  </div>
                  <div className="text-[11px] text-slate-500">Previous week: {item.previousCount} complaints</div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 self-start sm:self-center ${
                    up ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                  {up ? '+' : ''}
                  {item.changePercent}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AdminEscalations() {
  const navigate = useNavigate();
  const [items, setItems] = useState<EscalationItem[]>([]);
  const [pending, setPending] = useState<PendingClusterCandidate[]>([]);
  const [batches, setBatches] = useState<ClusterBatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [banner, setBanner] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [escRes, clRes] = await Promise.all([
        apiRequest<{ items: EscalationItem[] }>('/api/escalations'),
        apiRequest<{ pending: PendingClusterCandidate[]; batches: ClusterBatchRecord[] }>('/api/escalations/clusters'),
      ]);
      setItems(escRes.items || []);
      setPending(clRes.pending || []);
      setBatches(clRes.batches || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDispatch = async (platform = '', aiCluster = '') => {
    const key = platform ? `${platform}::${aiCluster}` : 'ALL';
    setBusyKey(key);
    setBanner('');
    try {
      const res = await apiRequest<{ message: string }>('/api/escalations/clusters/dispatch', {
        method: 'POST',
        body: JSON.stringify({ platform, aiCluster, slaHours: 48 }),
      });
      setBanner(`${res.message} Emails sent via configured SMTP / Mailtrap with 48h auto-escalation timer started.`);
      await loadAll();
    } catch (err: any) {
      setBanner(err.message || 'Dispatch failed.');
    } finally {
      setBusyKey('');
    }
  };

  const handleRunSweep = async () => {
    setBusyKey('SWEEP');
    setBanner('');
    try {
      const res = await apiRequest<{ message: string }>('/api/escalations/clusters/run-check', {
        method: 'POST',
      });
      setBanner(res.message);
      await loadAll();
    } finally {
      setBusyKey('');
    }
  };

  const handleRecordResponse = async (batchId: string) => {
    setBusyKey(batchId);
    setBanner('');
    try {
      await apiRequest(`/api/escalations/clusters/${batchId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ note: 'Platform grievance team responded within 48h SLA. Auto-escalation stopped.' }),
      });
      setBanner(`Marked ${batchId} as Response Received — 48h auto-escalation cancelled.`);
      await loadAll();
    } finally {
      setBusyKey('');
    }
  };

  const handleToggleHold = async (batch: ClusterBatchRecord) => {
    setBusyKey(batch.batchId);
    setBanner('');
    try {
      await apiRequest(`/api/escalations/clusters/${batch.batchId}/hold`, {
        method: 'POST',
        body: JSON.stringify({
          hold: !batch.manualHold,
          reason: 'Manual human intervention — verifying evidence before govt escalation',
        }),
      });
      setBanner(
        !batch.manualHold
          ? `Manual Hold enabled on ${batch.batchId} — 48h auto-escalation paused.`
          : `Manual Hold removed on ${batch.batchId} — 48h monitoring resumed.`
      );
      await loadAll();
    } finally {
      setBusyKey('');
    }
  };

  const handleForceEscalate = async (batchId: string) => {
    setBusyKey(batchId);
    setBanner('');
    try {
      const res = await apiRequest<{ message: string }>(`/api/escalations/clusters/${batchId}/force-escalate`, {
        method: 'POST',
      });
      setBanner(`${res.message} Check your Mailtrap Sandbox inbox for the government escalation notice.`);
      await loadAll();
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D]">Clustered Auto-Mail & 48h Escalation Engine</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Send AI-grouped complaints to platform authorities; if no response after 48 hours (and no manual hold), automatically escalate to the configured government authority.
          </p>
        </div>
        <button
          onClick={handleRunSweep}
          disabled={busyKey === 'SWEEP'}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#172B4D] shrink-0 self-start"
        >
          <Clock className="w-3.5 h-3.5 text-[#155EEF]" />
          {busyKey === 'SWEEP' ? 'Checking…' : 'Check 48h Overdue Now'}
        </button>
      </div>

      {banner && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 font-medium flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{banner}</span>
        </div>
      )}

      {/* Pending Sorted Clusters Ready to Dispatch */}
      <section className="hs-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#172B4D] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#155EEF]" />
              Sorted Clusters Ready to Email Platform Authorities ({pending.length})
            </h2>
            <p className="text-xs text-slate-500">
              Anonymized digests group similar complaints by Platform + AI Category. Sensitive cases withhold personal details.
            </p>
          </div>
          {pending.length > 0 && (
            <button
              onClick={() => handleDispatch()}
              disabled={busyKey === 'ALL'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-xs font-semibold disabled:opacity-50 self-start"
            >
              <Send className="w-3.5 h-3.5" />
              {busyKey === 'ALL' ? 'Sending All…' : 'Dispatch All Clusters (48h SLA)'}
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-6 text-xs text-slate-400">Scanning open complaints…</div>
        ) : pending.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">All open non-historical complaints have already been batched and dispatched.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pending.map((cand) => {
              const key = `${cand.platform}::${cand.aiCluster}`;
              return (
                <div key={key} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#F4F8FF] text-[#155EEF] border border-blue-100 text-xs font-bold">
                        {cand.platform}
                      </span>
                      <span className="text-sm font-bold text-[#172B4D]">{cand.aiCluster}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {cand.complaintCount} complaint{cand.complaintCount > 1 ? 's' : ''}
                      </span>
                      {cand.hasSensitive && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-semibold">
                          Sensitive details redacted
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      IDs: {cand.complaintIds.join(', ')}
                    </div>
                    <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>Platform mail: <strong className="font-mono text-[#172B4D]">{cand.platformEmail}</strong></span>
                      <span>48h auto-escalate to: <strong className="font-mono text-red-700">{cand.govEmail}</strong></span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDispatch(cand.platform, cand.aiCluster)}
                    disabled={busyKey === key || busyKey === 'ALL'}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#172B4D] hover:bg-[#1e3a68] text-white text-xs font-semibold shrink-0 disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {busyKey === key ? 'Sending…' : 'Send Cluster Mail (48h)'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active & Escalated Cluster Batches (with Manual Hold + Simulate 48h Escalation!) */}
      <section className="hs-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-[#172B4D]">Active Cluster Batches & 48h SLA Monitor ({batches.length})</h2>
          <p className="text-xs text-slate-500">
            Background monitor checks every 10 min. Auto-escalation skips any batch with a recorded response or Manual Hold.
          </p>
        </div>

        {batches.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">No clustered batches sent yet. Click <strong>Send Cluster Mail (48h)</strong> above to test!</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {batches.map((b) => {
              const isAwaiting = b.status === 'Awaiting Platform (48h)';
              const isHold = b.manualHold;
              const isEscalated = b.status === 'Auto-Escalated to Govt';
              const isDone = b.platformResponded || b.status === 'Response Received';
              return (
                <div key={b._id} className="p-5 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#155EEF] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                          {b.batchId}
                        </span>
                        <span className="text-xs font-bold text-[#172B4D]">{b.platform} · {b.aiCluster}</span>
                        <span className="text-[11px] text-slate-500">({b.complaintCount} grouped)</span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            isEscalated
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : isDone
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : isHold
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {b.status}
                        </span>
                        {isAwaiting && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                            <Clock className="w-3 h-3" /> {formatRemaining(b.deadlineAt)}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        Complaints: {b.complaintIds.join(', ')}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Platform mail: <span className="font-mono">{b.platformEmail}</span> · Proof: <span className="font-mono">{b.platformProofRef}</span> ({b.platformDeliveryMode})
                      </div>
                      {isEscalated && b.govEmail && (
                        <div className="text-[11px] text-red-700 font-medium">
                          Auto-escalated to {b.govAuthority} (<span className="font-mono">{b.govEmail}</span>) · Proof: <span className="font-mono">{b.govProofRef}</span>
                        </div>
                      )}
                      {isHold && b.manualHoldReason && (
                        <div className="text-[11px] text-purple-700">
                          Paused by {b.manualHoldBy}: {b.manualHoldReason}
                        </div>
                      )}
                    </div>

                    {!isEscalated && !isDone && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleRecordResponse(b.batchId)}
                          disabled={busyKey === b.batchId}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Record Response
                        </button>
                        <button
                          onClick={() => handleToggleHold(b)}
                          disabled={busyKey === b.batchId}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-800 text-[11px] font-semibold"
                        >
                          {isHold ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
                          {isHold ? 'Resume 48h Timer' : 'Hold (Manual Review)'}
                        </button>
                        {!isHold && (
                          <button
                            onClick={() => handleForceEscalate(b.batchId)}
                            disabled={busyKey === b.batchId}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold"
                            title="Demo helper: simulate 48h elapsed & email government authority immediately"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" /> Simulate 48h → Escalate
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Individual Escalation History Table */}
      <div className="hs-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-[#172B4D]">Individual Dispatch Proofs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Complaint</th>
                <th className="py-3 px-4">Authority / Channel</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Proof Reference</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Dispatched</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">Loading escalation queue…</td></tr>
              ) : (
                items.map((esc) => {
                  const cmp = typeof esc.complaintId === 'object' ? esc.complaintId : null;
                  return (
                    <tr
                      key={esc._id}
                      onClick={() => cmp?.complaintId && navigate(`/complaints/${cmp.complaintId}`)}
                      className="hover:bg-[#F4F8FF] cursor-pointer"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-[#155EEF]">{cmp?.complaintId || '—'}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>{cmp?.platform}</span>
                          {cmp?.priority && <PriorityBadge priority={cmp.priority} />}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#172B4D]">{esc.authority}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{esc.channel}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-slate-600">{esc.method}</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-700">{esc.proofRef}</td>
                      <td className="py-3.5 px-4">{cmp?.status ? <StatusBadge status={cmp.status} /> : esc.status}</td>
                      <td className="py-3.5 px-4 text-right text-slate-500 whitespace-nowrap">{formatDateTime(esc.sentAt)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
