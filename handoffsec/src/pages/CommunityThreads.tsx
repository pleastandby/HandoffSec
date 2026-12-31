import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowBigUp,
  MessageSquare,
  CheckCircle2,
  ShieldCheck,
  Search,
  Sparkles,
  BookOpen,
  BarChart3,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { apiRequest } from '../services/api';
import type { Complaint } from '../types';
import { StatusBadge, formatDate } from '../components/Badges';

const BAR_COLORS = ['#155EEF', '#2E74F7', '#4B8BF8', '#6EA3FA', '#7C3AED', '#94B8FB'];

interface CommunityAnalytics {
  range: string;
  summary: {
    totalComplaints: number;
    resolvedComplaints: number;
    resolutionRate: number;
    publicSolvedCount: number;
  };
  platformBreakdown: { platform: string; shortName: string; complaints: number }[];
  topClusters: { cluster: string; count: number }[];
}

export function CommunityThreads() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<Complaint[]>([]);
  const [analytics, setAnalytics] = useState<CommunityAnalytics | null>(null);
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [search, setSearch] = useState('');
  const [cluster, setCluster] = useState('All');
  const [platformGroup, setPlatformGroup] = useState(searchParams.get('platformGroup') || 'All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Resolved'>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<CommunityAnalytics>(`/api/analytics/community-public?range=${range}`)
      .then(setAnalytics)
      .catch(() => {});
  }, [range]);

  const load = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ status: statusFilter });
      if (search.trim()) q.set('search', search.trim());
      if (cluster !== 'All') q.set('cluster', cluster);
      if (platformGroup !== 'All') q.set('platformGroup', platformGroup);
      const res = await apiRequest<{ items: Complaint[] }>(`/api/complaints/community?${q.toString()}`);
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, cluster, platformGroup, statusFilter]);

  const clusters = [
    'All',
    'Account Disabled / Suspended',
    'Online Financial Fraud & Scams',
    'Fraud Calls & Vishing Scams',
    'Account Hacking & Takeover',
    'Phishing Links & Fake Websites',
  ];

  const handleBarClick = (entry: any) => {
    const group = entry?.platform || entry?.payload?.platform;
    if (!group) return;
    const next = platformGroup === group ? 'All' : group;
    setPlatformGroup(next);
    if (next === 'All') setSearchParams({});
    else setSearchParams({ platformGroup: next });
  };

  const handleUpvote = async (e: React.MouseEvent, complaintId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await apiRequest<{ upvoted: boolean; upvoteCount: number; helpfulCount: number }>(
      `/api/complaints/${complaintId}/upvote`,
      { method: 'POST' }
    );
    setItems((prev) =>
      prev.map((c) =>
        c.complaintId === complaintId
          ? {
              ...c,
              upvotedByMe: res.upvoted,
              upvoteCount: res.upvoteCount,
              resolutionGuide: c.resolutionGuide
                ? { ...c.resolutionGuide, helpfulCount: res.helpfulCount }
                : c.resolutionGuide,
            }
          : c
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D] flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#155EEF]" />
            Community Insights & Solved Cases
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Explore anonymized platform-wise trends, read step-by-step resolution guides, and join verified discussions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search solved issues…"
              className="pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs w-52 focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium"
          >
            <option value="All">All Public Threads</option>
            <option value="Resolved">Resolved with Guides</option>
          </select>
        </div>
      </div>

      {/* Platform-wise Anonymized Community Analytics */}
      <section className="hs-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#172B4D] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#155EEF]" />
              Platform-wise Community Report Trends
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Anonymized & aggregated counts — click any bar to filter community threads for that platform.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {analytics && (
              <div className="hidden md:flex items-center gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-full bg-[#F4F8FF] text-[#155EEF] font-semibold border border-blue-100">
                  {analytics.summary.totalComplaints.toLocaleString()} total reports
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  {analytics.summary.resolutionRate}% resolved
                </span>
              </div>
            )}
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as any)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#172B4D]"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-8 h-[240px] w-full">
            {!analytics ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Loading chart…</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.platformBreakdown} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F4F8FF' }}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      fontSize: '12px',
                    }}
                    formatter={(val: any) => [`${val} reports`, 'Anonymized count']}
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.platform || _label}
                  />
                  <Bar
                    dataKey="complaints"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={58}
                    cursor="pointer"
                    onClick={handleBarClick}
                  >
                    {analytics.platformBreakdown.map((entry, idx) => (
                      <Cell
                        key={entry.platform}
                        fill={BAR_COLORS[idx % BAR_COLORS.length]}
                        opacity={platformGroup === 'All' || platformGroup === entry.platform ? 1 : 0.35}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="lg:col-span-4 space-y-2">
            <div className="text-xs font-semibold text-[#172B4D] uppercase tracking-wider mb-1">
              Top Issue Groups
            </div>
            {(analytics?.topClusters || []).slice(0, 5).map((cl) => (
              <button
                key={cl.cluster}
                onClick={() => setCluster(cluster === cl.cluster ? 'All' : cl.cluster)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                  cluster === cl.cluster
                    ? 'bg-blue-50 border-[#155EEF] text-[#155EEF] font-semibold'
                    : 'bg-[#F4F8FF]/60 border-blue-50 text-[#172B4D] hover:border-blue-200'
                }`}
              >
                <span className="truncate">{cl.cluster}</span>
                <span className="font-bold tabular-nums shrink-0">{cl.count}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Active filter badges */}
      <div className="flex flex-wrap items-center gap-2">
        {platformGroup !== 'All' && (
          <button
            onClick={() => {
              setPlatformGroup('All');
              setSearchParams({});
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#172B4D] text-white text-xs font-medium"
          >
            Platform: {platformGroup} <X className="w-3 h-3" />
          </button>
        )}
        {clusters.map((cl) => (
          <button
            key={cl}
            onClick={() => setCluster(cl)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              cluster === cl
                ? 'bg-[#155EEF] text-white border-[#155EEF]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
            }`}
          >
            {cl}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="hs-card p-8 text-center text-sm text-slate-500">Loading community threads…</div>
      ) : items.length === 0 ? (
        <div className="hs-card p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#172B4D]">No public threads match this filter yet.</p>
          <button
            onClick={() => {
              setPlatformGroup('All');
              setCluster('All');
              setSearch('');
              setSearchParams({});
            }}
            className="text-xs font-semibold text-[#155EEF] hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((c) => {
            const hasGuide = (c.resolutionGuide?.steps?.length || 0) > 0;
            return (
              <Link
                key={c._id}
                to={`/complaints/${c.complaintId}`}
                className="hs-card hs-card-hover p-4 sm:p-5 flex gap-4 items-start block"
              >
                <button
                  type="button"
                  onClick={(e) => handleUpvote(e, c.complaintId)}
                  className={`flex flex-col items-center justify-center w-12 py-2 rounded-xl border shrink-0 transition-colors ${
                    c.upvotedByMe
                      ? 'bg-blue-50 border-[#155EEF] text-[#155EEF]'
                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-blue-300 hover:text-[#155EEF]'
                  }`}
                >
                  <ArrowBigUp className="w-5 h-5" />
                  <span className="text-xs font-bold tabular-nums">
                    {c.resolutionGuide?.helpfulCount ?? c.upvoteCount ?? 0}
                  </span>
                </button>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono font-bold text-[#155EEF]">{c.complaintId}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-medium text-slate-600">{c.platform}</span>
                    {c.aiCluster && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F4F8FF] text-[#155EEF] border border-blue-100 font-medium">
                        <Sparkles className="w-3 h-3" /> {c.aiCluster}
                      </span>
                    )}
                    {c.isCustomCategory && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-medium">
                        Custom: {c.category}
                      </span>
                    )}
                    <StatusBadge status={c.status} />
                  </div>

                  <h3 className="text-base font-semibold text-[#172B4D] leading-snug">{c.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{c.aiSummary}</p>

                  <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" /> {c.commentCount || 0} comments
                    </span>
                    {hasGuide && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {c.resolutionGuide!.steps.length}-step solution guide on side
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[#155EEF]">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified comments open
                    </span>
                    <span className="text-slate-400">{formatDate(c.createdAt)}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
