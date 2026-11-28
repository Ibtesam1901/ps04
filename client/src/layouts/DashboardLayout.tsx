import React from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../app/providers/AuthContext';
import {
  ShieldCheck,
  LayoutDashboard,
  UserCheck,
  FileLock2,
  FileSpreadsheet,
  KeyRound,
  History,
  LogOut,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard },
    { label: 'My Identity Profile', path: '/app/profile', icon: UserCheck },
    { label: 'Document Vault', path: '/app/vault', icon: FileLock2 },
    { label: 'Application Catalogue', path: '/app/applications', icon: FileSpreadsheet },
    { label: 'Sharing & Consent', path: '/app/consents', icon: KeyRound },
    { label: 'Activity & Audit Logs', path: '/app/activity', icon: History },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600 border border-emerald-100">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-slate-900 text-lg leading-tight block">Identity Vault</span>
              <span className="text-xs text-slate-500 font-medium">User Sovereign Space</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Third-Party Portal Link on Port 5174 */}
            <a
              href="http://localhost:5174"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-200 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Scholarship Portal (Port 5174)</span>
            </a>

            <div className="h-6 w-px bg-slate-200" />

            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-slate-800">{user?.email}</div>
              <div className="text-[11px] text-emerald-600 font-medium flex items-center justify-end gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Verified Session
              </div>
            </div>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1 flex flex-col md:flex-row gap-6">
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 shrink-0">
          <nav className="bg-white border border-slate-200 rounded-2xl p-2 shadow-sm space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center space-x-3">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-200' : 'text-slate-300'}`} />
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-4 p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl text-xs text-slate-600">
            <div className="font-semibold text-emerald-900 mb-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Granular Privacy
            </div>
            Third parties only receive data you explicitly approve. Revoking consent stops all future platform access immediately.
          </div>
        </aside>

        {/* Content View */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
