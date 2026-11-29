import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../app/providers/AuthContext';
import { api } from '../services/apiClient';
import { BrandLogo } from '../components/ui/BrandLogo';
import {
  LayoutGrid,
  User,
  FileLock2,
  Briefcase,
  ShieldCheck,
  History,
  LogOut,
  Search,
  Bell,
  Menu,
  X,
} from 'lucide-react';

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [displayName, setDisplayName] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    api
      .getProfile()
      .then((res) => {
        if (mounted && res.profile?.full_name) {
          setDisplayName(res.profile.full_name);
        }
      })
      .catch(() => {
        // Fallback to email prefix
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/auth/login');
  };

  const resolvedName = displayName || user?.email?.split('@')[0] || 'Identity Owner';
  const initials = resolvedName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'IV';

  const navItems = [
    { label: 'Dashboard', path: '/app/dashboard', icon: LayoutGrid },
    { label: 'Profile', path: '/app/profile', icon: User },
    { label: 'Document Vault', path: '/app/vault', icon: FileLock2 },
    { label: 'Applications', path: '/app/applications', icon: Briefcase },
    { label: 'Consents', path: '/app/consents', icon: ShieldCheck },
    { label: 'Activity Logs', path: '/app/activity', icon: History },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between py-6 px-4 bg-[#F5F0E1] border-r border-[#E2DDD0]">
      <div>
        <Link to="/" className="block px-2 mb-8">
          <BrandLogo size="sm" />
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-[#1E3A2E] text-[#FFFDF7] shadow-sm'
                      : 'text-[#4A4E45] hover:bg-[#E8E4D8]/70 hover:text-[#252823]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 stroke-[1.85] ${
                        isActive ? 'text-[#FFFDF7]' : 'text-[#6A6E64]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card */}
      <div className="pt-4 border-t border-[#E2DDD0] flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#4E6353] text-[#FFFDF7] text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#252823] truncate">{resolvedName}</div>
            <div className="text-[11px] text-[#5A5E55]">Verified User</div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Sign Out"
          aria-label="Sign Out"
          className="p-2 rounded-lg text-[#6A6E64] hover:text-[#9B2C2C] hover:bg-[#FDF2F2] transition-colors shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF5E4] text-[#252823] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-[#252823]/30 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-64 h-full relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-5 right-3 p-1.5 rounded-lg text-[#5A5E55] hover:bg-[#E8E4D8]"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Minimal Top Utility Bar */}
        <header className="h-16 px-5 sm:px-8 flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-xl border border-[#E2DDD0] bg-[#FFFDF7] text-[#252823]"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Link to="/app/dashboard">
              <BrandLogo size="sm" />
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/app/vault"
              title="Search Document Vault"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#5A5E55] hover:text-[#252823] hover:bg-[#EFEAD8] transition-colors"
            >
              <Search className="w-4 h-4 stroke-[1.8]" />
            </Link>
            <Link
              to="/app/activity"
              title="Activity & Audit Logs"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#5A5E55] hover:text-[#252823] hover:bg-[#EFEAD8] transition-colors relative"
            >
              <Bell className="w-4 h-4 stroke-[1.8]" />
            </Link>
            <Link
              to="/app/profile"
              title={user?.email || 'Profile'}
              className="w-8 h-8 rounded-full bg-[#4E6353] text-[#FFFDF7] text-[11px] font-semibold flex items-center justify-center ml-1 shadow-xs"
            >
              {initials}
            </Link>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 px-5 sm:px-8 pb-12 pt-1 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
