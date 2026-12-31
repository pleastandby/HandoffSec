import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MessageSquarePlus,
  BookOpen,
  ListChecks,
  TrendingUp,
  ArrowRight,
  ShieldAlert,
  Clock,
  CheckCircle2,
  Sparkles,
  BarChart3,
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
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import type { Complaint, SecurityAdvisory } from '../types';
import { SeverityBadge, StatusBadge, formatDate } from '../components/Badges';

const BAR_COLORS = ['#155EEF', '#2E74F7', '#4B8BF8', '#6EA3FA', '#7C3AED', '#94B8FB'];

interface PublicTrend {
  problem: string;
  count: number;
  changePercent: number;
}

interface PlatformStat {
  platform: string;
  shortName: string;
  complaints: number;
}

export function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [trending, setTrending] = useState<PublicTrend[]>([]);
  const [platforms, setPlatforms] = useState<PlatformStat[]>([]);
  const [advisories, setAdvisories] = useState<SecurityAdvisory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ items: Complaint[] }>('/api/complaints?limit=4'),
      apiRequest<{ trending: PublicTrend[] }>('/api/analytics/trending-public'),
      apiRequest<{ platformBreakdown: PlatformStat[] }>('/api/analytics/community-public?range=monthly'),
      apiRequest<{ advisories: SecurityAdvisory[] }>('/api/advisories'),
    ])
      .then(([c, t, p, a]) => {
        setComplaints(c.items || []);
        setTrending(t.trending || []);
        setPlatforms(p.platformBreakdown || []);
        setAdvisories(a.advisories || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-8">
      {/* Friendly Hero */}
      <section className="hs-card p-6 sm:p-8 bg-gradient-to-br from-white via-white to-[#F4F8FF] border-blue-100">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#155EEF] bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Guided Cyber & Digital Helpdesk
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#172B4D] tracking-tight">
              Hi {firstName}, how can we help you today?
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              No technical words needed. Tell us what happened in plain language — we will check quick recovery steps first, scan suspicious links safely, and help you file or track a formal complaint if needed.
            </p>
          </div>
          <Link
            to="/report"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-medium shadow-sm transition-colors shrink-0"
          >
            Start AI Assistant
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Three Main Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-7">
          <Link
            to="/report"
            className="group p-5 rounded-xl bg-white border border-slate-200 hover:border-[#155EEF] hover:shadow-md transition-all"
          >
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#155EEF] flex items-center justify-center mb-4 group-hover:bg-[#155EEF] group-hover:text-white transition-colors">
              <MessageSquarePlus className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-base text-[#172B4D]">Report a Problem</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
              Explain your issue to our AI assistant. It creates a clear complaint and checks suspicious links safely.
            </p>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#155EEF]">
              Open assistant <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>

          <Link
            to="/solutions"
            className="group p-5 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-base text-[#172B4D]">Find a Solution</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
              Step-by-step official guides to recover disabled accounts, stop scams, and secure hacked profiles.
            </p>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              Browse guides <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>

          <Link
            to="/complaints"
            className="group p-5 rounded-xl bg-white border border-slate-200 hover:border-[#172B4D] hover:shadow-md transition-all"
          >
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#172B4D] flex items-center justify-center mb-4 group-hover:bg-[#172B4D] group-hover:text-white transition-colors">
              <ListChecks className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-base text-[#172B4D]">Track My Complaint</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
              View live status, platform response deadlines, authority escalation steps, and updates.
            </p>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#172B4D]">
              View complaints <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent My Complaints + Security Advisories */}
        <div className="lg:col-span-2 space-y-6">
          <div className="hs-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-[#172B4D]">Your Recent Complaints</h2>
                <p className="text-xs text-slate-500">Quick snapshot of your latest submissions</p>
              </div>
              <Link to="/complaints" className="text-xs font-medium text-[#155EEF] hover:underline">
                View all
              </Link>
            </div>
            {loading ? (
              <div className="p-6 text-sm text-slate-500">Loading your complaints…</div>
            ) : complaints.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-[#172B4D]">You have no active complaints</p>
                <p className="text-xs text-slate-500 mt-1">Need help with an account or suspicious link? Start with our self-help guides or AI assistant.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <Link
                    key={c._id}
                    to={`/complaints/${c.complaintId}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F4F8FF]/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-[#155EEF]">{c.complaintId}</span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs font-medium text-slate-600">{c.platform}</span>
                        <span className="text-xs text-slate-400 hidden sm:inline">·</span>
                        <span className="text-xs text-slate-500 hidden sm:inline">{formatDate(c.createdAt)}</span>
                      </div>
                      <div className="text-sm font-medium text-[#172B4D] truncate mt-0.5">{c.title}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        Stage: {c.escalationStage}
                      </div>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Platform-wise Anonymized Analytics Preview */}
          <div className="hs-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold text-[#172B4D] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#155EEF]" />
                  Platform-wise Reports (Community View)
                </h2>
                <p className="text-xs text-slate-500">
                  Anonymized counts across platforms · Click a bar to explore solved community threads
                </p>
              </div>
              <Link to="/community" className="text-xs font-medium text-[#155EEF] hover:underline shrink-0">
                Explore community →
              </Link>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platforms} margin={{ top: 6, right: 6, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="shortName" tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: '#F4F8FF' }}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '12px' }}
                    formatter={(val: any) => [`${val} reports`, 'Anonymized count']}
                    labelFormatter={(_l, payload) => payload?.[0]?.payload?.platform || _l}
                  />
                  <Bar
                    dataKey="complaints"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={52}
                    cursor="pointer"
                    onClick={(entry: any) => {
                      const group = entry?.platform || entry?.payload?.platform;
                      if (group) navigate(`/community?platformGroup=${encodeURIComponent(group)}`);
                    }}
                  >
                    {platforms.map((p, idx) => (
                      <Cell key={p.platform} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Security Advisories */}
          <div className="hs-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#155EEF]" />
                <h2 className="font-semibold text-[#172B4D]">Recent Security Advisories</h2>
              </div>
              <Link to="/updates" className="text-xs font-medium text-[#155EEF] hover:underline">
                See all updates
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {advisories.slice(0, 3).map((adv) => (
                <div key={adv._id} className="p-5">
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={adv.severity} />
                      <span className="text-xs font-medium text-slate-500">{adv.platform}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDate(adv.publishedAt)}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#172B4D]">{adv.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{adv.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Trending Issues Sidebar */}
        <div className="space-y-6">
          <div className="hs-card p-5">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-[#155EEF]" />
              <h2 className="font-semibold text-[#172B4D]">Trending Issues This Week</h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">Most reported problems (anonymized aggregate)</p>
            <div className="space-y-3">
              {trending.map((t, i) => (
                <div key={t.problem} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#F4F8FF]/70 border border-blue-50">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-white border border-blue-100 text-[#155EEF] text-xs font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-xs font-medium text-[#172B4D] truncate">{t.problem}</span>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                      t.changePercent >= 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {t.changePercent >= 0 ? '+' : ''}
                    {t.changePercent}%
                  </span>
                </div>
              ))}
            </div>
            <Link
              to="/solutions"
              className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-[#155EEF] text-xs font-medium text-[#172B4D] transition-colors"
            >
              Read prevention guides
            </Link>
          </div>

          <div className="rounded-xl bg-[#172B4D] text-white p-5">
            <h3 className="font-semibold text-sm">Emergency Financial Fraud?</h3>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              If money was stolen from your bank or UPI account, contact your bank fraud desk immediately to freeze transfers before filing a formal platform complaint.
            </p>
            <Link
              to="/report"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-white"
            >
              Report fraud with AI <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
