import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, CheckCircle2, ArrowRight, Sparkles, Lock, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register(name, email, password, phone);
      navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(demoEmail, demoPassword);
      navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (err: any) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FF] flex flex-col lg:flex-row">
      {/* Left Hero Panel */}
      <div className="lg:w-[50%] bg-[#172B4D] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #155EEF 0%, transparent 50%), radial-gradient(circle at 80% 80%, #3B82F6 0%, transparent 45%)',
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl bg-[#155EEF] flex items-center justify-center shadow-lg">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-lg tracking-tight leading-none">HandoffSec</div>
              <div className="text-xs text-blue-200/90 mt-0.5">Cybercrime & Digital Grievance Platform</div>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight max-w-lg">
            Self-help first, intelligent reporting second, accountable escalation third.
          </h1>
          <p className="mt-4 text-slate-300 text-sm sm:text-base max-w-lg leading-relaxed">
            A calm, modern cybersecurity platform helping citizens resolve account issues fast, report cyber incidents in plain language, and track platform or authority escalations transparently.
          </p>

          <div className="mt-10 space-y-4">
            {[
              {
                icon: Sparkles,
                title: 'AI Complaint Assistant',
                desc: 'Describe your problem in everyday words — we structure the complaint and surface recovery steps first.',
              },
              {
                icon: Lock,
                title: 'VirusTotal Threat Intelligence',
                desc: 'Safely inspect suspicious URLs, domains, IPs, and file hashes without visiting dangerous sites.',
              },
              {
                icon: CheckCircle2,
                title: 'Accountable Escalation Tracking',
                desc: 'Monitor response deadlines, email dispatch proofs, and authorized authority escalation reviews.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-blue-300" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-white">{item.title}</div>
                    <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mt-12 pt-6 border-t border-white/10 text-xs text-slate-400">
          Hackathon MVP · MERN Stack · JWT + bcrypt · Role-Based Security
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="hs-card p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-[#172B4D]">
                {mode === 'login' ? 'Sign in to HandoffSec' : 'Create citizen account'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {mode === 'login'
                  ? 'Access the citizen helpdesk or administrator dashboard.'
                  : 'Register to report issues, access guides, and track complaints.'}
              </p>
            </div>

            {/* Demo Quick-Access Cards */}
            {mode === 'login' && (
              <div className="mb-6 p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                <div className="text-[11px] font-semibold text-[#155EEF] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  Quick Demo Access
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => quickLogin('citizen@handoffsec.demo', 'Citizen@123')}
                    className="px-3 py-2 rounded-lg bg-white border border-blue-200 hover:border-[#155EEF] text-left transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#172B4D]">Citizen Portal</div>
                    <div className="text-[10px] text-slate-500 truncate">Arjun Menon</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => quickLogin('admin@handoffsec.demo', 'Admin@123')}
                    className="px-3 py-2 rounded-lg bg-[#172B4D] hover:bg-[#1e3a68] text-left transition-colors text-white"
                  >
                    <div className="text-xs font-semibold">Admin Console</div>
                    <div className="text-[10px] text-blue-200 truncate">Priya Nair</div>
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Rahul Sharma"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1.5">Phone (optional)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-medium transition-colors disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait…'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 text-center text-xs text-slate-500">
              {mode === 'login' ? (
                <>
                  New to HandoffSec?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                    }}
                    className="font-semibold text-[#155EEF] hover:underline"
                  >
                    Create a citizen account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="font-semibold text-[#155EEF] hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
