import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Building2, ArrowLeft, ShieldAlert } from 'lucide-react';

export const ThirdPartyLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Top Banner indicating simulated external client */}
      <div className="bg-indigo-600 px-4 py-2 text-center text-xs font-semibold text-white tracking-wide uppercase flex items-center justify-center gap-2">
        <ShieldAlert className="w-4 h-4" />
        <span>Demonstration Simulator: External Third-Party Recipient Client View</span>
      </div>

      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-white text-lg leading-tight block">Third-Party Portal</span>
              <span className="text-xs text-slate-400">Verifying Organization Client Simulator</span>
            </div>
          </div>

          <div>
            <Link
              to="/app/dashboard"
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-medium rounded-lg transition-colors border border-slate-600"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Identity Vault</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        <Outlet />
      </main>
    </div>
  );
};
