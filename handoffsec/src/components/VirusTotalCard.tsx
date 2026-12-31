import { ShieldAlert, ShieldCheck, AlertTriangle, Info } from 'lucide-react';
import type { VirusTotalReport } from '../types';

export function VirusTotalCard({ report, compact = false }: { report: VirusTotalReport; compact?: boolean }) {
  const isMalicious = report.malicious >= 5 || /malicious/i.test(report.threatStatus);
  const isSuspicious = !isMalicious && (report.malicious >= 1 || report.suspicious >= 1);

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div
        className={`px-4 py-3 flex items-center justify-between gap-3 border-b ${
          isMalicious
            ? 'bg-red-50/80 border-red-200'
            : isSuspicious
            ? 'bg-amber-50/80 border-amber-200'
            : 'bg-emerald-50/80 border-emerald-200'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isMalicious ? (
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
          ) : isSuspicious ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#172B4D] truncate">
              {report.threatStatus}
            </div>
            <div className="text-xs text-slate-600">
              {report.malicious > 0
                ? `${report.malicious} security vendor${report.malicious > 1 ? 's' : ''} flagged this ${report.type}`
                : 'No security vendors flagged this indicator'}
            </div>
          </div>
        </div>
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/80 border border-slate-200 text-slate-600 shrink-0">
          {report.mode === 'live-virustotal' ? 'Live VT v3' : 'Demo Engine'}
        </span>
      </div>

      {/* Exact plan-style summary table */}
      <div className="divide-y divide-slate-100 text-sm">
        <div className="grid grid-cols-3 px-4 py-2.5">
          <span className="text-slate-500 font-medium">Submitted {report.type.toUpperCase()}</span>
          <span className="col-span-2 text-[#172B4D] font-mono text-xs break-all self-center">
            {report.target}
          </span>
        </div>
        <div className="grid grid-cols-3 px-4 py-2.5">
          <span className="text-slate-500 font-medium">Detection</span>
          <span className={`col-span-2 font-semibold ${isMalicious ? 'text-red-600' : isSuspicious ? 'text-amber-600' : 'text-emerald-600'}`}>
            {report.malicious} malicious · {report.suspicious} suspicious · {report.harmless} clean
            <span className="text-slate-400 font-normal"> / {report.totalEngines || 92} engines</span>
          </span>
        </div>
        <div className="grid grid-cols-3 px-4 py-2.5">
          <span className="text-slate-500 font-medium">Threat status</span>
          <span className="col-span-2 text-[#172B4D]">{report.threatStatus}</span>
        </div>
        <div className="grid grid-cols-3 px-4 py-2.5">
          <span className="text-slate-500 font-medium">Scan status</span>
          <span className="col-span-2 text-[#172B4D]">{report.scanStatus}</span>
        </div>
      </div>

      {!compact && report.indicators && report.indicators.length > 0 && (
        <div className="px-4 py-3 bg-[#F4F8FF] border-t border-slate-100">
          <div className="text-xs font-semibold text-[#172B4D] mb-1.5">Heuristic Indicators</div>
          <ul className="space-y-1 text-xs text-slate-600">
            {report.indicators.map((ind, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-[#155EEF] mt-0.5">•</span>
                <span>{ind}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!compact && report.vendors && report.vendors.length > 0 && (
        <div className="px-4 py-3 border-t border-slate-100">
          <div className="text-xs font-semibold text-[#172B4D] mb-2">Security Vendor Results</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {report.vendors.map((v, i) => (
              <div
                key={i}
                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-xs"
              >
                <span className="text-slate-700 font-medium truncate pr-2">{v.name}</span>
                <span
                  className={`font-semibold capitalize ${
                    v.category === 'malicious'
                      ? 'text-red-600'
                      : v.category === 'suspicious'
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {v.result}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!compact && (
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#155EEF]" />
          <span>
            {report.privacyNotice ||
              'Links are never opened directly by HandoffSec. Avoid submitting private URLs or confidential files containing personal tokens.'}
          </span>
        </div>
      )}
    </div>
  );
}
