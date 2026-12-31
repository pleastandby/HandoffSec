import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Search, Info } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { Complaint, VirusTotalReport } from '../types';
import { VirusTotalCard } from '../components/VirusTotalCard';
import { PriorityBadge, StatusBadge, formatDate } from '../components/Badges';

export function ThreatIntelligence() {
  const navigate = useNavigate();
  const [target, setTarget] = useState('');
  const [type, setType] = useState<'url' | 'domain' | 'ip' | 'hash'>('url');
  const [report, setReport] = useState<VirusTotalReport | null>(null);
  const [scanning, setScanning] = useState(false);
  const [flaggedItems, setFlaggedItems] = useState<Complaint[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ items: Complaint[] }>('/api/virustotal/flagged')
      .then((d) => setFlaggedItems(d.items || []))
      .catch(() => {});
  }, []);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target.trim()) return;
    setError('');
    setScanning(true);
    try {
      const data = await apiRequest<{ report: VirusTotalReport }>('/api/virustotal/scan', {
        method: 'POST',
        body: JSON.stringify({ target: target.trim(), type }),
      });
      setReport(data.report);
    } catch (err: any) {
      setError(err.message || 'Scan failed.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D] flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-[#155EEF]" />
          Threat Intelligence (VirusTotal Integration)
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Safely analyze suspicious URLs, domains, IP addresses, and file hashes without visiting malicious sites.
        </p>
      </div>

      {/* Scanner Box */}
      <div className="hs-card p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'url', label: 'URL Scan' },
            { id: 'domain', label: 'Domain Reputation' },
            { id: 'ip', label: 'IP Analysis' },
            { id: 'hash', label: 'File Hash Lookup' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setType(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                type === tab.id
                  ? 'bg-[#155EEF] text-white border-[#155EEF]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleScan} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder={
              type === 'url'
                ? 'https://suspicious-example.com/login'
                : type === 'domain'
                ? 'task-bonus-pay.xyz'
                : type === 'ip'
                ? '185.220.101.4'
                : 'SHA-256 / SHA-1 / MD5 file hash'
            }
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
          />
          <button
            type="submit"
            disabled={scanning || !target.trim()}
            className="px-5 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Search className="w-4 h-4" />
            {scanning ? 'Scanning…' : 'Analyze Indicator'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <span>Quick test samples:</span>
          {['suspicious-example.com', 'http://meta-badge-verify.top/login', 'https://google.com'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setType(sample.startsWith('http') ? 'url' : 'domain');
                setTarget(sample);
              }}
              className="px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 hover:text-[#155EEF] font-mono"
            >
              {sample}
            </button>
          ))}
        </div>

        <div className="p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 text-xs text-slate-600 flex items-start gap-2">
          <Info className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
          <span>
            HandoffSec never automatically visits submitted URLs or downloads files. When live VirusTotal API mode is enabled, submissions may expose samples to third-party researchers — warn citizens before uploading private files.
          </span>
        </div>

        {error && <div className="text-xs text-red-600 font-medium">{error}</div>}
        {report && <VirusTotalCard report={report} />}
      </div>

      {/* Flagged Submissions Table */}
      <div className="hs-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-[#172B4D]">Flagged & Scanned Complaint Submissions</h2>
          <p className="text-xs text-slate-500">Malicious indicators automatically highlighted for administrator review</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Platform</th>
                <th className="py-3 px-4">Submitted Indicator</th>
                <th className="py-3 px-4">Detections</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {flaggedItems.map((c) => (
                <tr
                  key={c._id}
                  onClick={() => navigate(`/complaints/${c.complaintId}`)}
                  className="hover:bg-[#F4F8FF] cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono font-bold text-[#155EEF]">{c.complaintId}</td>
                  <td className="py-3 px-4 font-medium text-[#172B4D]">{c.platform}</td>
                  <td className="py-3 px-4 font-mono text-slate-600 max-w-[260px] truncate">
                    {c.submittedUrl || c.virusTotalReport?.target || '—'}
                  </td>
                  <td className="py-3 px-4">
                    {c.virusTotalReport ? (
                      <span className="font-semibold text-red-600">
                        {c.virusTotalReport.malicious} vendors flagged
                      </span>
                    ) : (
                      <span className="text-slate-400">Manual flag</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <PriorityBadge priority={c.priority} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-3 px-4 text-right text-slate-500">{formatDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
