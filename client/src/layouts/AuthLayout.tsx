import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { ArrowLeft } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FAF5E4] text-[#252823] flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link to="/">
          <BrandLogo />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5E55] hover:text-[#252823] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </Link>
      </div>

      <div className="my-auto py-10 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#FFFDF7] border border-[#E2DDD0] py-8 px-6 sm:px-9 shadow-editorial rounded-2xl">
          <Outlet />
        </div>
        <p className="mt-5 text-center text-[11px] text-[#868A80]">
          Synthetic Demo Environment — Sovereign Identity &amp; Granular Consent Vault.
        </p>
      </div>

      <div />
    </div>
  );
};
