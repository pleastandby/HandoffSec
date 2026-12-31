import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  ShieldAlert,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Newspaper,
  AlertTriangle,
  ShieldCheck,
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
import type { AnalyticsResponse } from '../types';

const BAR_COLORS = ['#155EEF', '#2E74F7', '#4B8BF8', '#6EA3FA', '#94B8FB'];

export function AdminDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ range });
      if (startDate) q.set('startDate', startDate);
      if (endDate) q.set('endDate', endDate);
      const res = await apiRequest<AnalyticsResponse>(`/api/analytics?${q.toString()}`);
      setData(res);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, startDate, endDate]);

  const handleBarClick = (entry: any) => {
    const group = entry?.platform || entry?.payload?.platform;
    if (group) {
      navigate(`/admin/complaints?platformGroup=${encodeURIComponent(group)}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D] tracking-tight">Cyber Grievance Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor complaints, identify platform trends, and manage cyber threat escalations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/admin/complaints')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-medium shadow-sm transition-colors"
          >
            <FileText className="w-4 h-4" />
            View All Complaints
          </button>
        </div>
      </div>

      {/* 4 Key KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total complaints',
            value: data?.kpis.totalComplaints ?? '—',
            sub: 'All registered complaints',
            icon: FileText,
            iconBg: 'bg-blue-50 text-[#155EEF]',
            onClick: () => navigate('/admin/complaints'),
          },
          {
            label: 'Pending complaints',
            value: data?.kpis.pendingComplaints ?? '—',
            sub: 'Awaiting response or review',
            icon: Clock,
            iconBg: 'bg-amber-50 text-amber-600',
            onClick: () => navigate('/admin/complaints?status=Pending'),
          },
          {
            label: 'Resolved complaints',
            value: data?.kpis.resolvedComplaints ?? '—',
            sub: data ? `${data.kpis.resolutionRate}% resolution rate` : 'Successfully closed',
            icon: CheckCircle2,
            iconBg: 'bg-emerald-50 text-emerald-600',
            onClick: () => navigate('/admin/complaints?status=Resolved'),
          },
          {
            label: 'High-risk complaints',
            value: data?.kpis.highRiskComplaints ?? '—',
            sub: data ? `${data.kpis.flaggedThreats} threat-flagged URLs` : 'Critical cyber incidents',
            icon: ShieldAlert,
            iconBg: 'bg-red-50 text-red-600',
            onClick: () => navigate('/admin/complaints?priority=Critical'),
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              onClick={kpi.onClick}
              className="hs-card hs-card-hover p-5 text-left flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">{kpi.label}</span>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold text-[#172B4D] tabular-nums">
                {typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value}
              </div>
              <div className="mt-1 text-xs text-slate-500">{kpi.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Platform Bar Chart + Trending Problems */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 hs-card p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#172B4D]">Platform-wise Complaint Analytics</h2>
              <p className="text-xs text-slate-500">
                Hover bars for exact numbers · Click any bar to view complaints for that platform
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-transparent focus:outline-none text-xs w-[112px]"
                  aria-label="Start date"
                />
                <span>–</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-transparent focus:outline-none text-xs w-[112px]"
                  aria-label="End date"
                />
              </div>
              <select
                value={range}
                onChange={(e) => {
                  setStartDate('');
                  setEndDate('');
                  setRange(e.target.value as any);
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="h-[310px] w-full">
            {loading || !data ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Loading analytics…
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.platformBreakdown}
                  margin={{ top: 12, right: 12, left: 0, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F4F8FF' }}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      boxShadow: '0 8px 20px rgba(23,43,77,0.08)',
                      fontSize: '12px',
                    }}
                    formatter={(val: any) => [`${val} complaints`, 'Total']}
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.platform || _label}
                  />
                  <Bar
                    dataKey="complaints"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={68}
                    cursor="pointer"
                    onClick={handleBarClick}
                  >
                    {data.platformBreakdown.map((_entry, index) => (
                      <Cell key={index} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Trending Problems Ranked List */}
        <div className="lg:col-span-4 hs-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-semibold text-[#172B4D] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#155EEF]" />
              Trending Problems
            </h2>
            <button
              onClick={() => navigate('/admin/trending')}
              className="text-xs font-medium text-[#155EEF] hover:underline"
            >
              Details
            </button>
          </div>
          <p className="text-xs text-slate-500 mb-4">Compared with previous {range} period</p>

          <div className="space-y-2.5 flex-1">
            {(data?.trendingProblems || []).slice(0, 5).map((item) => {
              const up = item.changePercent >= 0;
              return (
                <div
                  key={item.problem}
                  className="p-3 rounded-xl bg-[#F4F8FF]/70 border border-blue-50 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-white border border-blue-100 text-[#155EEF] text-xs font-bold flex items-center justify-center shrink-0">
                      {item.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#172B4D] truncate">{item.problem}</div>
                      <div className="text-[11px] text-slate-500">{item.count} reports</div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      up ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {Math.abs(item.changePercent)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Newsletter-style Weekly Cybersecurity Report */}
      {data?.weeklyReport && (
        <section className="hs-card overflow-hidden">
          <div className="px-6 py-4 bg-[#172B4D] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#155EEF] flex items-center justify-center">
                <Newspaper className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold tracking-tight">Weekly Cybersecurity Intelligence Report</h2>
                <p className="text-[11px] text-blue-200">{data.weeklyReport.periodLabel} · Auto-generated from anonymized records</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-white/10 text-blue-100 self-start sm:self-auto">
              WoW Trend: {data.weeklyReport.wowChangePercent >= 0 ? '+' : ''}
              {data.weeklyReport.wowChangePercent}% ({data.weeklyReport.thisWeekCount} reports)
            </span>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#F4F8FF] border border-blue-100">
                <div className="text-[11px] font-semibold text-[#155EEF] uppercase tracking-wider">Most Reported Platform</div>
                <div className="text-base font-bold text-[#172B4D] mt-1">{data.weeklyReport.mostReportedPlatform}</div>
                <div className="text-xs text-slate-500">{data.weeklyReport.mostReportedPlatformCount} complaints logged</div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-100">
                <div className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">Most Common Category</div>
                <div className="text-base font-bold text-[#172B4D] mt-1">{data.weeklyReport.mostCommonCategory}</div>
                <div className="text-xs text-slate-500">{data.weeklyReport.mostCommonCategoryCount} reports in current window</div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#172B4D] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                Emerging Cyber Threats
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                {data.weeklyReport.emergingThreats.map((t, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#172B4D] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Suggested Preventive Measures
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                {data.weeklyReport.preventiveMeasures.map((m, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
