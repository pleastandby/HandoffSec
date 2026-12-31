import { useEffect, useState } from 'react';
import { Settings, ShieldCheck, Save, Activity, Mail, BadgeCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { AuditLogItem, PlatformConfig, SupportDirectoryEntry, User } from '../types';
import { formatDateTime } from '../components/Badges';

export function AdminSettings() {
  const [platforms, setPlatforms] = useState<PlatformConfig[]>([]);
  const [govDirectory, setGovDirectory] = useState<SupportDirectoryEntry[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [integrations, setIntegrations] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [savingId, setSavingId] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest<{ platforms: PlatformConfig[]; integrations: Record<string, string> }>('/api/settings/platforms'),
      apiRequest<{ government: SupportDirectoryEntry[] }>('/api/directory?type=government'),
      apiRequest<{ users: User[] }>('/api/users'),
      apiRequest<{ logs: AuditLogItem[] }>('/api/audit-logs'),
    ]).then(([s, d, u, l]) => {
      setPlatforms(s.platforms || []);
      setIntegrations(s.integrations || {});
      setGovDirectory(d.government || []);
      setUsers(u.users || []);
      setLogs(l.logs || []);
    });
  }, []);

  const updateField = (platform: string, key: keyof PlatformConfig, value: any) => {
    setPlatforms((prev) => prev.map((p) => (p.platform === platform ? { ...p, [key]: value } : p)));
  };

  const savePlatform = async (cfg: PlatformConfig) => {
    setSavingId(cfg.platform);
    setNotice('');
    try {
      await apiRequest(`/api/settings/platforms/${encodeURIComponent(cfg.platform)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          authorityName: cfg.authorityName,
          grievanceEmail: cfg.grievanceEmail,
          responseDeadlineHours: Number(cfg.responseDeadlineHours),
        }),
      });
      setNotice(`Saved response deadline & grievance channel for ${cfg.platform}.`);
    } finally {
      setSavingId('');
    }
  };

  const toggleAutoMail = async (entry: SupportDirectoryEntry) => {
    const next = !entry.autoMailEnabled;
    await apiRequest(`/api/directory/${entry._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ autoMailEnabled: next }),
    });
    setGovDirectory((prev) => prev.map((g) => (g._id === entry._id ? { ...g, autoMailEnabled: next } : g)));
    setNotice(`Auto-mail ${next ? 'enabled' : 'disabled'} for ${entry.name}.`);
  };

  const toggleVerifyUser = async (u: User) => {
    const next = !u.isVerified;
    const res = await apiRequest<{ user: User }>(`/api/users/${u._id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({
        isVerified: next,
        verificationBadge: u.role === 'admin' ? 'Cyber Authority' : 'Verified Citizen',
      }),
    });
    setUsers((prev) => prev.map((item) => (item._id === u._id ? res.user : item)));
    setNotice(`${u.name} is now ${next ? 'verified to comment on community complaints' : 'unverified'}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D] flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#155EEF]" />
          Platform Settings, Auto-Mail & Verified Users
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Configure Excel-imported auto-mail routing, manage verified commenters, adjust deadlines, and inspect audit logs.
        </p>
      </div>

      {/* Integration Modes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'AI Complaint Assistant', value: integrations.ai || 'Built-in Smart Engine' },
          { label: 'VirusTotal Threat Intel', value: integrations.virusTotal || 'Simulated Engine' },
          { label: 'Email Escalation Transport', value: integrations.email || 'Nodemailer jsonTransport' },
        ].map((intg) => (
          <div key={intg.label} className="hs-card p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#155EEF]">
              <ShieldCheck className="w-4 h-4" />
              {intg.label}
            </div>
            <div className="text-sm font-medium text-[#172B4D] mt-1.5">{intg.value}</div>
          </div>
        ))}
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          {notice}
        </div>
      )}

      {/* Auto-Mail Routing Configured from Excel Support Directory */}
      <div className="hs-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#155EEF]" />
            <h2 className="text-base font-semibold text-[#172B4D]">Auto-Mail Routing (from Imported Excel Data)</h2>
          </div>
          <span className="text-[11px] text-slate-500">Toggle which official emails receive auto-dispatches</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Rank</th>
                <th className="py-2.5 px-4">Organisation</th>
                <th className="py-2.5 px-4">Email</th>
                <th className="py-2.5 px-4">State</th>
                <th className="py-2.5 px-4">Auto-Route Categories</th>
                <th className="py-2.5 px-4 text-right">Auto-Mail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {govDirectory.map((g) => (
                <tr key={g._id}>
                  <td className="py-3 px-4 font-bold text-[#155EEF]">#{g.rank}</td>
                  <td className="py-3 px-4 font-semibold text-[#172B4D]">{g.name}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{g.email}</td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{g.state}</td>
                  <td className="py-3 px-4 text-[11px] text-slate-500">
                    {g.autoMailCategories?.length ? g.autoMailCategories.join(', ') : 'Manual only (non-complaint inbox)'}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => toggleAutoMail(g)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        g.autoMailEnabled
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {g.autoMailEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verified Users Management (Controls Community Comment Access) */}
      <div className="hs-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-[#155EEF]" />
          <h2 className="text-base font-semibold text-[#172B4D]">Verified Users (Community Comment Access)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">User</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Badge</th>
                <th className="py-2.5 px-4 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#172B4D]">{u.name}</div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-600">{u.role}</td>
                  <td className="py-3 px-4">
                    {u.isVerified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#155EEF] border border-blue-200 text-[11px] font-semibold">
                        <BadgeCheck className="w-3 h-3" /> {u.verificationBadge || 'Verified'}
                      </span>
                    ) : (
                      <span className="text-slate-400">Unverified</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => toggleVerifyUser(u)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold border ${
                        u.isVerified
                          ? 'bg-white text-slate-600 border-slate-200 hover:bg-red-50 hover:text-red-600'
                          : 'bg-[#155EEF] text-white border-[#155EEF] hover:bg-[#0E4BD1]'
                      }`}
                    >
                      {u.isVerified ? 'Revoke' : 'Verify User'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configurable Platform Grievance Deadlines */}
      <div className="hs-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-[#172B4D]">Platform Response Deadlines</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {platforms.map((cfg) => (
            <div key={cfg._id} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-2 text-sm font-bold text-[#172B4D]">{cfg.platform}</div>
              <div className="lg:col-span-4">
                <label className="block text-[11px] text-slate-500 mb-1">Grievance Authority</label>
                <input type="text" value={cfg.authorityName} onChange={(e) => updateField(cfg.platform, 'authorityName', e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
              </div>
              <div className="lg:col-span-3">
                <label className="block text-[11px] text-slate-500 mb-1">Channel Email</label>
                <input type="email" value={cfg.grievanceEmail} onChange={(e) => updateField(cfg.platform, 'grievanceEmail', e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11px] text-slate-500 mb-1">Deadline (hours)</label>
                <input type="number" min={1} max={720} value={cfg.responseDeadlineHours} onChange={(e) => updateField(cfg.platform, 'responseDeadlineHours', Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
              </div>
              <div className="lg:col-span-1">
                <button onClick={() => savePlatform(cfg)} disabled={savingId === cfg.platform} className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#155EEF] text-white text-xs font-medium disabled:opacity-50">
                  <Save className="w-3.5 h-3.5" /> Save
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="hs-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#155EEF]" />
          <h2 className="text-base font-semibold text-[#172B4D]">Recent Audit Logs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Actor</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Target</th>
                <th className="py-2.5 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                  <td className="py-2.5 px-4 font-medium text-[#172B4D] whitespace-nowrap">{log.actorName}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-[#155EEF] whitespace-nowrap">{log.action}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap">{log.targetId}</td>
                  <td className="py-2.5 px-4 text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
