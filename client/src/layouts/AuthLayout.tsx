import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl mb-4 text-emerald-400">
          <ShieldCheck className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">
          Unified Identity Vault
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          FS-PS04 — Sovereign Identity Profile & Granular Consent Guardian
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-800 border border-slate-700 py-8 px-6 shadow-xl rounded-2xl sm:px-10">
          <Outlet />
        </div>

        <div className="mt-6 text-center text-xs text-slate-500">
          Synthetic Demo Environment — No real government or Aadhaar identity data required.
        </div>
      </div>
    </div>
  );
};
