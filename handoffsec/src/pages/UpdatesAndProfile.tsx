import React, { useEffect, useState } from 'react';
import { BellRing, ShieldCheck, CheckCircle2, User as UserIcon } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { SecurityAdvisory } from '../types';
import { SeverityBadge, formatDate } from '../components/Badges';

export function CybersecurityUpdates() {
  const [advisories, setAdvisories] = useState<SecurityAdvisory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ advisories: SecurityAdvisory[] }>('/api/advisories')
      .then((d) => setAdvisories(d.advisories || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D] flex items-center gap-2">
          <BellRing className="w-6 h-6 text-[#155EEF]" />
          Cybersecurity Updates & Advisories
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Latest public threat alerts and practical safety checklists published by HandoffSec.
        </p>
      </div>

      {loading ? (
        <div className="hs-card p-8 text-sm text-slate-500">Loading advisories…</div>
      ) : (
        <div className="space-y-4">
          {advisories.map((adv) => (
            <div key={adv._id} className="hs-card p-6 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={adv.severity} />
                  <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {adv.platform}
                  </span>
                </div>
                <span className="text-xs text-slate-400">{formatDate(adv.publishedAt)}</span>
              </div>
              <h2 className="text-lg font-semibold text-[#172B4D]">{adv.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{adv.summary}</p>
              {adv.tips?.length > 0 && (
                <div className="p-4 rounded-xl bg-[#F4F8FF] border border-blue-100">
                  <div className="text-xs font-semibold text-[#155EEF] mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> Recommended Preventive Actions
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[#172B4D]">
                    {adv.tips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await apiRequest('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, phone }),
      });
      await refreshUser();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D] flex items-center gap-2">
          <UserIcon className="w-6 h-6 text-[#155EEF]" />
          Profile & Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">Manage your account contact details and privacy preferences.</p>
      </div>

      <form onSubmit={handleSave} className="hs-card p-6 space-y-4">
        {saved && (
          <div className="px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
            Profile updated successfully.
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-[#172B4D] mb-1">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172B4D] mb-1">Email Address</label>
          <input
            type="email"
            disabled
            value={user?.email || ''}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172B4D] mb-1">Phone Number</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-medium disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
