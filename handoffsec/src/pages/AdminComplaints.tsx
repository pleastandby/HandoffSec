import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ShieldAlert, ChevronLeft, ChevronRight, RotateCcw, Lock, Sparkles } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { Complaint } from '../types';
import { PriorityBadge, formatDate } from '../components/Badges';

const STATUS_OPTIONS = ['Pending', 'Under review', 'Awaiting platform', 'Escalated', 'Resolved', 'Closed'];

export function AdminComplaints() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState<Complaint[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [platformGroup, setPlatformGroup] = useState(searchParams.get('platformGroup') || 'All');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [aiCluster, setAiCluster] = useState(searchParams.get('aiCluster') || 'All');
  const [priority, setPriority] = useState(searchParams.get('priority') || 'All');
  const [status, setStatus] = useState(searchParams.get('status') || 'All');
  const [sortBy, setSortBy] = useState<'createdAt' | 'priority'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: '15',
        sortBy,
        sortOrder,
      });
      if (search.trim()) q.set('search', search.trim());
      if (platformGroup !== 'All') q.set('platformGroup', platformGroup);
      if (category !== 'All') q.set('category', category);
      if (aiCluster !== 'All') q.set('aiCluster', aiCluster);
      if (priority !== 'All') q.set('priority', priority);
      if (status !== 'All') q.set('status', status);

      const data = await apiRequest<{
        items: Complaint[];
        pagination: { page: number; totalPages: number; total: number };
      }>(`/api/complaints?${q.toString()}`);

      setItems(data.items || []);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadComplaints, 180);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, platformGroup, category, aiCluster, priority, status, sortBy, sortOrder, page]);

  // Inline quick status update right inside the Admin Table!
  const handleInlineStatus = async (e: React.ChangeEvent<HTMLSelectElement>, complaintId: string) => {
    e.stopPropagation();
    const newStatus = e.target.value;
    setUpdatingId(complaintId);
    try {
      await apiRequest(`/api/complaints/${complaintId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setItems((prev) =>
        prev.map((item) => (item.complaintId === complaintId ? { ...item, status: newStatus as any } : item))
      );
    } finally {
      setUpdatingId('');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setPlatformGroup('All');
    setCategory('All');
    setAiCluster('All');
    setPriority('All');
    setStatus('All');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D]">All Complaints & Status Tracker</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {total.toLocaleString()} cases · Update status directly inline, or click any row for full evidence & side solution guide editor.
          </p>
        </div>
        <button
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 self-start"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="hs-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID, keyword, custom category…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20"
          />
        </div>

        <select value={platformGroup} onChange={(e) => { setPlatformGroup(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white">
          {['All', 'Meta (Instagram/Facebook)', 'Telegram', 'Google', 'WhatsApp', 'Phone / Call / SMS', 'Others'].map((p) => (
            <option key={p} value={p}>{p === 'All' ? 'All platforms' : p}</option>
          ))}
        </select>

        <select value={aiCluster} onChange={(e) => { setAiCluster(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white">
          {[
            'All',
            'Account Disabled / Suspended',
            'Online Financial Fraud & Scams',
            'Account Hacking & Takeover',
            'Fraud Calls & Vishing Scams',
            'Sexual Harassment & Online Abuse',
            'Phishing Links & Fake Websites',
            'Identity Theft & Impersonation',
            'Unauthorized Account Access',
            'Malware & Device Compromise',
          ].map((cl) => (
            <option key={cl} value={cl}>{cl === 'All' ? 'All AI clusters' : cl}</option>
          ))}
        </select>

        <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white">
          {['All', 'Critical', 'High', 'Medium', 'Low'].map((p) => (
            <option key={p} value={p}>{p === 'All' ? 'All priorities' : p}</option>
          ))}
        </select>

        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white">
          {['All', ...STATUS_OPTIONS].map((s) => (
            <option key={s} value={s}>{s === 'All' ? 'All statuses' : s}</option>
          ))}
        </select>
      </div>

      {/* Sort Row */}
      <div className="flex items-center justify-end gap-2 text-xs text-slate-600">
        <span>Sort by:</span>
        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [sb, so] = e.target.value.split(':') as ['createdAt' | 'priority', 'desc' | 'asc'];
            setSortBy(sb);
            setSortOrder(so);
            setPage(1);
          }}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#172B4D]"
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="priority:desc">Highest priority</option>
          <option value="priority:asc">Lowest priority</option>
        </select>
      </div>

      {/* Data Table with inline status tracking */}
      <div className="hs-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Platform</th>
                <th className="py-3 px-4">Category / AI Group</th>
                <th className="py-3 px-4">Summary</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Quick Status Update</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr><td colSpan={7} className="py-10 text-center text-slate-400">Loading complaints…</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-slate-500">No complaints match your filters.</td></tr>
              ) : (
                items.map((c) => (
                  <tr
                    key={c._id}
                    onClick={() => navigate(`/complaints/${c.complaintId}`)}
                    className="hover:bg-[#F4F8FF] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-[#155EEF]">{c.complaintId}</span>
                        {c.flaggedThreat && <span title="Flagged Threat" className="inline-flex"><ShieldAlert className="w-3.5 h-3.5 text-red-500" /></span>}
                        {c.isSensitive && <span title="Confidential" className="inline-flex"><Lock className="w-3.5 h-3.5 text-purple-600" /></span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#172B4D] whitespace-nowrap">{c.platform}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-medium text-slate-700">
                        {c.category}
                        {c.isCustomCategory && <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-purple-50 text-purple-700">Custom</span>}
                      </div>
                      {c.aiCluster && (
                        <div className="text-[10px] text-[#155EEF] flex items-center gap-1 mt-0.5">
                          <Sparkles className="w-2.5 h-2.5" /> {c.aiCluster}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 max-w-[230px] truncate">{c.title}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap"><PriorityBadge priority={c.priority} /></td>
                    <td className="py-3.5 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={c.status}
                        disabled={updatingId === c.complaintId}
                        onChange={(e) => handleInlineStatus(e, c.complaintId)}
                        className={`px-2 py-1 rounded-lg border text-xs font-medium bg-white cursor-pointer ${
                          c.status === 'Resolved'
                            ? 'border-emerald-300 text-emerald-700 bg-emerald-50'
                            : c.status === 'Escalated'
                            ? 'border-red-300 text-red-700 bg-red-50'
                            : c.status === 'Under review'
                            ? 'border-blue-300 text-[#155EEF] bg-blue-50'
                            : 'border-slate-200 text-slate-700'
                        }`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 text-right whitespace-nowrap">{formatDate(c.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <span>Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total.toLocaleString()} total)</span>
          <div className="flex items-center gap-1.5">
            <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40">
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40">
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
