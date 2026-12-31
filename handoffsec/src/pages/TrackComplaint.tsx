import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, ArrowRight, ShieldAlert, Clock } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { Complaint } from '../types';
import { PriorityBadge, StatusBadge, formatDate } from '../components/Badges';

export function TrackComplaint() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ limit: '50' });
      if (search.trim()) q.set('search', search.trim());
      if (status !== 'All') q.set('status', status);
      const data = await apiRequest<{ items: Complaint[] }>(`/api/complaints?${q.toString()}`);
      setComplaints(data.items || []);
    } catch {
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D]">My Complaints</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track status updates, platform response deadlines, and escalation stages.
          </p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-medium shrink-0"
        >
          <Plus className="w-4 h-4" />
          Report New Problem
        </Link>
      </div>

      <div className="hs-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by complaint ID (e.g., CMP001) or keyword…"
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
        >
          {['All', 'Pending', 'Under review', 'Awaiting platform', 'Escalated', 'Resolved', 'Closed'].map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All statuses' : s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="hs-card p-8 text-center text-sm text-slate-500">Loading complaints…</div>
      ) : complaints.length === 0 ? (
        <div className="hs-card p-10 text-center">
          <p className="text-sm font-medium text-[#172B4D]">No complaints found</p>
          <p className="text-xs text-slate-500 mt-1">Submit a problem via the AI assistant to start tracking it here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <Link
              key={c._id}
              to={`/complaints/${c.complaintId}`}
              className="hs-card hs-card-hover p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 block"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#155EEF] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                    {c.complaintId}
                  </span>
                  <span className="text-xs font-medium text-slate-600">{c.platform}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs text-slate-500">{c.category}</span>
                  {c.flaggedThreat && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                      <ShieldAlert className="w-3 h-3" /> Threat Flagged
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-[#172B4D] truncate">{c.title}</h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span>Submitted {formatDate(c.createdAt)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {c.escalationStage}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <PriorityBadge priority={c.priority} />
                <StatusBadge status={c.status} />
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
