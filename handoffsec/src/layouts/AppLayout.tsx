import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  FileText,
  TrendingUp,
  BarChart3,
  ShieldAlert,
  BookOpen,
  ArrowUpRight,
  Settings,
  Home,
  MessageSquarePlus,
  Search,
  ListChecks,
  BellRing,
  User,
  LogOut,
  Menu,
  X,
  Building2,
  MessagesSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  const adminNav = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/complaints', label: 'All Complaints', icon: FileText },
    { to: '/admin/trending', label: 'AI Clusters & Trends', icon: TrendingUp },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/threats', label: 'Threat Intelligence', icon: ShieldAlert },
    { to: '/community', label: 'Solved Threads', icon: MessagesSquare },
    { to: '/directory', label: 'Support Directory', icon: Building2 },
    { to: '/solutions', label: 'Knowledge Base', icon: BookOpen },
    { to: '/admin/escalations', label: 'Escalations', icon: ArrowUpRight },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const userNav = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/report', label: 'Report', icon: MessageSquarePlus },
    { to: '/community', label: 'Community', icon: MessagesSquare },
    { to: '/solutions', label: 'Solutions', icon: Search },
    { to: '/directory', label: 'Portals', icon: Building2 },
    { to: '/complaints', label: 'My Cases', icon: ListChecks },
    { to: '/updates', label: 'Updates', icon: BellRing },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const navItems = isAdmin ? adminNav : userNav;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (isAdmin) {
    return (
      <div className="min-h-screen flex bg-[#F4F8FF]">
        {/* Dark Navy Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#172B4D] text-white flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#155EEF] flex items-center justify-center shadow-sm">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="font-bold text-sm tracking-tight leading-none">HandoffSec</div>
                <div className="text-[10px] text-blue-200/80 mt-0.5 font-medium uppercase tracking-wider">
                  Authority Console
                </div>
              </div>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-slate-300 hover:text-white p-1"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#155EEF] text-white shadow-sm'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-3 border-t border-white/10">
            <div className="px-3 py-2 rounded-lg bg-white/5 mb-2">
              <div className="text-xs font-semibold text-white truncate">{user?.name}</div>
              <div className="text-[11px] text-slate-300 truncate">{user?.email}</div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Backdrop for mobile */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-lg text-[#172B4D] hover:bg-slate-100"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 bg-[#F4F8FF] border border-blue-100 px-3 py-1.5 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Self-help first · Intelligent reporting · Accountable escalation</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/admin/complaints')}
                className="text-xs font-medium text-[#155EEF] bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
              >
                View All Complaints
              </button>
              <div className="w-8 h-8 rounded-full bg-[#172B4D] text-white flex items-center justify-center text-xs font-semibold">
                {user?.name?.charAt(0).toUpperCase() || 'A'}
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
        </div>
      </div>
    );
  }

  // Citizen / User Portal — Clean, bright, ultra-simple top navigation
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FF]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-lg text-[#172B4D] hover:bg-slate-100"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <NavLink to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#155EEF] flex items-center justify-center">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <div className="leading-tight">
                <div className="font-bold text-sm text-[#172B4D]">HandoffSec</div>
                <div className="text-[10px] text-slate-500 hidden sm:block">Citizen Cyber Helpdesk</div>
              </div>
            </NavLink>
          </div>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#F4F8FF] text-[#155EEF]'
                        : 'text-slate-600 hover:text-[#172B4D] hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block text-right mr-1">
              <div className="text-xs font-semibold text-[#172B4D] leading-tight">{user?.name}</div>
              <div className="text-[11px] text-slate-500 leading-tight">Citizen Portal</div>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Mobile dropdown nav */}
        {mobileOpen && (
          <nav className="lg:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-[#F4F8FF] text-[#155EEF]' : 'text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>HandoffSec MVP — Self-help first, intelligent reporting second, accountable escalation third.</span>
          <span>Privacy-protected · Encrypted authentication · Role-based access</span>
        </div>
      </footer>
    </div>
  );
}
