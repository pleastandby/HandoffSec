import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { apiRequest } from '../services/api';
import type { AnalyticsResponse } from '../types';

const STATUS_COLORS = ['#155EEF', '#10B981', '#F59E0B', '#EF4444', '#64748B', '#3B82F6'];

export function Analytics() {
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    apiRequest<AnalyticsResponse>(`/api/analytics?range=${range}`).then(setData).catch(() => {});
  }, [range]);

  const exportReport = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data.weeklyReport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `handoffsec-weekly-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D]">Complaint Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">Anonymized, aggregated cybersecurity trends and SLA performance.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as any)}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#172B4D]"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <button
            onClick={exportReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" /> Export Report
          </button>
        </div>
      </div>

      {/* Volume Trend Area Chart */}
      <div className="hs-card p-6">
        <h2 className="text-base font-semibold text-[#172B4D] mb-1">Complaint Volume & Resolution Trend</h2>
        <p className="text-xs text-slate-500 mb-4">Daily/periodic intake compared with resolved and high-risk incidents</p>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.timeline || []}>
              <defs>
                <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#155EEF" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#155EEF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="resGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fill: '#64748B', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area type="monotone" dataKey="complaints" name="Complaints" stroke="#155EEF" strokeWidth={2} fill="url(#compGrad)" />
              <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#10B981" strokeWidth={2} fill="url(#resGrad)" />
              <Area type="monotone" dataKey="highRisk" name="High Risk" stroke="#EF4444" strokeWidth={1.5} fillOpacity={0} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status Pie + Priority Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="hs-card p-6">
          <h2 className="text-base font-semibold text-[#172B4D] mb-4">Status Distribution</h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.statusBreakdown || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {(data?.statusBreakdown || []).map((_s, idx) => (
                    <Cell key={idx} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="hs-card p-6">
          <h2 className="text-base font-semibold text-[#172B4D] mb-4">Priority Breakdown</h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.priorityBreakdown || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" name="Complaints" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {(data?.priorityBreakdown || []).map((p, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        p.name === 'Critical'
                          ? '#EF4444'
                          : p.name === 'High'
                          ? '#F59E0B'
                          : p.name === 'Medium'
                          ? '#155EEF'
                          : '#94A3B8'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
