import { useEffect, useState } from 'react';
import {
  Building2,
  Globe,
  Mail,
  PhoneCall,
  Search,
  ExternalLink,
  AlertTriangle,
  Info,
  CheckCircle2,
  Shield,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { SupportDirectoryEntry } from '../types';

interface DirectoryResponse {
  government: SupportDirectoryEntry[];
  companies: SupportDirectoryEntry[];
  notes: { title: string; detail: string }[];
}

export function SupportDirectory() {
  const [data, setData] = useState<DirectoryResponse>({ government: [], companies: [], notes: [] });
  const [tab, setTab] = useState<'government' | 'companies' | 'notes'>('government');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiRequest<DirectoryResponse>(`/api/directory${q}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div className="space-y-6">
      {/* Urgent 1930 Banner */}
      <div className="rounded-xl bg-red-600 text-white p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold">
              Active Financial Cyber Fraud in India? Call 1930 Immediately
            </div>
            <p className="text-xs text-red-100 mt-0.5 leading-relaxed">
              Do not wait for an email reply. Report active UPI/banking fraud right away at{' '}
              <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" className="underline font-semibold">
                cybercrime.gov.in
              </a>{' '}
              or dial <strong>1930</strong>.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="tel:1930"
            className="px-4 py-2 rounded-lg bg-white text-red-700 font-bold text-xs hover:bg-red-50 transition-colors"
          >
            Call 1930
          </a>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 border border-white/25 text-white font-semibold text-xs inline-flex items-center gap-1"
          >
            NCRP Portal <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Title & Search */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D]">Government Portals & Company Directory</h1>
          <p className="text-sm text-slate-500 mt-1">
            Official cybercrime nodal officers, CERT-In desks, and social-platform contact routes imported from your directory sheet.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Kerala, CERT-In, Telegram…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab('government')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            tab === 'government'
              ? 'bg-[#155EEF] text-white border-[#155EEF]'
              : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          Government & Cybercrime Contacts ({data.government.length})
        </button>
        <button
          onClick={() => setTab('companies')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            tab === 'companies'
              ? 'bg-[#155EEF] text-white border-[#155EEF]'
              : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          Companies & Platforms ({data.companies.length})
        </button>
        <button
          onClick={() => setTab('notes')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            tab === 'notes'
              ? 'bg-[#155EEF] text-white border-[#155EEF]'
              : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
          Important Usage Notes ({data.notes.length})
        </button>
      </div>

      {loading ? (
        <div className="hs-card p-8 text-center text-sm text-slate-500">Loading directory…</div>
      ) : tab === 'government' ? (
        <div className="space-y-3">
          {data.government.map((entry) => (
            <div key={entry._id} className="hs-card p-5 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F4F8FF] text-[#155EEF] border border-blue-100">
                      Rank #{entry.rank}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {entry.state}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      Potential: {entry.estimatedResponsePotential}
                    </span>
                    {entry.autoMailEnabled && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Auto-Mail Active
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-[#172B4D]">{entry.name}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{entry.description}</p>
                </div>
                <div className="flex flex-col gap-2 shrink-0 lg:items-end">
                  {entry.email && (
                    <a
                      href={`mailto:${entry.email}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] hover:bg-blue-100 text-[#155EEF] text-xs font-mono font-semibold border border-blue-100"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {entry.email}
                    </a>
                  )}
                  {entry.officialSource && (
                    <a
                      href={entry.officialSource}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#155EEF]"
                    >
                      <Globe className="w-3.5 h-3.5" /> Official source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
              <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
                <span>
                  <strong className="text-slate-700">Why ranked here:</strong> {entry.whyRankedHere}
                </span>
                {entry.autoMailCategories?.length > 0 && (
                  <span className="shrink-0 text-[11px] text-[#155EEF] font-medium">
                    Auto-routes: {entry.autoMailCategories.slice(0, 3).join(', ')}
                    {entry.autoMailCategories.length > 3 ? '…' : ''}
                  </span>
                )}
              </div>
              {entry.cautionNote && (
                <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-100 text-[11px] text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{entry.cautionNote}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : tab === 'companies' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.companies.map((comp) => (
            <div key={comp._id} className="hs-card p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F4F8FF] text-[#155EEF] border border-blue-100">
                    Rank #{comp.rank}
                  </span>
                  <span className="text-[11px] text-slate-500 truncate">{comp.category}</span>
                </div>
                <h3 className="text-base font-bold text-[#172B4D]">{comp.name}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{comp.description}</p>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700">
                  <div className="font-semibold text-[#172B4D] mb-0.5">Public Contact Route</div>
                  {comp.email ? (
                    <a href={`mailto:${comp.email}`} className="font-mono text-[#155EEF] hover:underline break-all">
                      {comp.email}
                    </a>
                  ) : null}
                  <div className="text-[11px] text-slate-600 mt-0.5">{comp.contactRoute}</div>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
                {comp.officialSource && (
                  <a
                    href={comp.officialSource}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#155EEF] font-medium hover:underline"
                  >
                    Official Page <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {comp.businessRoute &&
                  comp.businessRoute.split('|').map((url, idx) => (
                    <a
                      key={idx}
                      href={url.trim()}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-[#155EEF]"
                    >
                      Contact / Support Route {idx > 0 ? idx + 1 : ''} <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.notes.map((n, i) => (
            <div key={i} className="hs-card p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#172B4D]">
                <AlertTriangle className="w-4 h-4 text-[#155EEF] shrink-0" />
                {n.title}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{n.detail}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
