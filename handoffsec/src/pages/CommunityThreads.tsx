import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowBigUp,
  MessageSquare,
  CheckCircle2,
  ShieldCheck,
  Search,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { Complaint } from '../types';
import { StatusBadge, formatDate } from '../components/Badges';

export function CommunityThreads() {
  const [items, setItems] = useState<Complaint[]>([]);
  const [search, setSearch] = useState('');
  const [cluster, setCluster] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Resolved'>('All');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ status: statusFilter });
      if (search.trim()) q.set('search', search.trim());
      if (cluster !== 'All') q.set('cluster', cluster);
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
  }, [search, cluster, statusFilter]);

  const clusters = [
    'All',
    'Account Disabled / Suspended',
    'Online Financial Fraud & Scams',
    'Fraud Calls & Vishing Scams',
    'Account Hacking & Takeover',
    'Phishing Links & Fake Websites',
  ];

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
            Community Solved Cases
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Reddit-style anonymized cases with step-by-step resolution guides. Verified users can comment and share helpful tips.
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
              className="pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs w-56 focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20"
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

      {/* AI Cluster Filter Pills */}
      <div className="flex flex-wrap gap-2">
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
        <div className="hs-card p-10 text-center text-sm text-slate-500">No public cases match this filter yet.</div>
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
                {/* Reddit-style upvote column */}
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
