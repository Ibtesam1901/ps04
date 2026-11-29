import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { UserProfile, VaultDocument, ConsentRecord, DemoApplication } from '@unified-vault/shared';
import { LoadingState } from '../../components/ui/StateViews';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import {
  FileText,
  ShieldCheck,
  Layers,
  Upload,
  Rocket,
  SlidersHorizontal,
  ArrowUpRight,
} from 'lucide-react';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export const Dashboard: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [applications, setApplications] = useState<DemoApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [profRes, docsRes, consentsRes, appsRes] = await Promise.all([
          api.getProfile(),
          api.listDocuments(),
          api.listConsents(),
          api.listApplications(),
        ]);
        setProfile(profRes.profile);
        setDocuments(docsRes.documents || []);
        setConsents(consentsRes.consents || []);
        setApplications(appsRes.applications || []);
      } catch (err: any) {
        setErrorMsg(err.message || 'Unable to load vault overview.');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return <LoadingState label="Loading your sovereign vault..." />;
  }

  const profileFields = [
    profile?.full_name,
    profile?.email,
    profile?.phone,
    profile?.institution,
    profile?.degree,
    profile?.branch,
    profile?.semester,
    profile?.city,
  ];
  const filledFields = profileFields.filter((f) => f && f.trim().length > 0).length;
  const profilePercent = Math.round((filledFields / profileFields.length) * 100);
  const activeConsents = consents.filter((c) => c.status === 'active');
  const firstName = profile?.full_name?.split(' ')[0] || 'Identity Owner';

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Greeting Header */}
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#252823] tracking-tight">
          {getTimeGreeting()}, {firstName} <span aria-hidden="true">👋</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#5A5E55] mt-1">
          Your digital identity, all in one place.
        </p>
      </div>

      {errorMsg && (
        <FeedbackBanner type="error" message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      {/* Primary Row: Identity Overview + 3 Summary Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Identity Overview Card (Deep Forest Green with organic contour) */}
        <Link
          to="/app/profile"
          className="lg:col-span-5 group relative rounded-2xl bg-[#1E3A2E] text-[#FFFDF7] p-6 shadow-editorial overflow-hidden flex flex-col justify-between min-h-[168px] hover:shadow-floating transition-all"
        >
          {/* Subtle organic mountain/topographic backdrop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 180"
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
            preserveAspectRatio="none"
          >
            <path
              d="M0,180 L0,120 Q70,85 140,115 T280,75 T400,55 L400,180 Z"
              fill="#355E4B"
            />
            <path
              d="M120,180 Q210,110 290,135 T400,90 L400,180 Z"
              fill="#152920"
            />
          </svg>

          <div className="relative z-10 flex items-start justify-between">
            <div>
              <h2 className="text-base font-medium text-[#FFFDF7]">Identity Overview</h2>
              <p className="text-xs text-[#C7CBB8] mt-1">Profile Completeness</p>
            </div>
            <span className="p-1.5 rounded-lg bg-white/10 text-[#E8E4D8] opacity-80 group-hover:opacity-100 transition-opacity">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="relative z-10 mt-5">
            <div className="font-serif text-3xl font-semibold text-[#FFFDF7] mb-3">
              {profilePercent}%
            </div>
            <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#E8E4D8] transition-all duration-700"
                style={{ width: `${profilePercent}%` }}
              />
            </div>
          </div>
        </Link>

        {/* 3 Minimal Metric Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/app/vault"
            className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-5 shadow-card hover:border-[#C7CBB8] hover:shadow-editorial transition-all flex flex-col justify-between min-h-[168px]"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EAF0EC] text-[#1E3A2E] flex items-center justify-center">
              <FileText className="w-4 h-4 stroke-[1.85]" />
            </div>
            <div className="mt-4">
              <div className="font-serif text-3xl font-semibold text-[#252823]">
                {documents.length}
              </div>
              <div className="text-xs text-[#5A5E55] mt-1 font-medium">Documents</div>
            </div>
          </Link>

          <Link
            to="/app/consents"
            className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-5 shadow-card hover:border-[#C7CBB8] hover:shadow-editorial transition-all flex flex-col justify-between min-h-[168px]"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EAF0EC] text-[#1E3A2E] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 stroke-[1.85]" />
            </div>
            <div className="mt-4">
              <div className="font-serif text-3xl font-semibold text-[#252823]">
                {activeConsents.length}
              </div>
              <div className="text-xs text-[#5A5E55] mt-1 font-medium">Active Consents</div>
            </div>
          </Link>

          <Link
            to="/app/applications"
            className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-5 shadow-card hover:border-[#C7CBB8] hover:shadow-editorial transition-all flex flex-col justify-between min-h-[168px]"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EAF0EC] text-[#1E3A2E] flex items-center justify-center">
              <Layers className="w-4 h-4 stroke-[1.85]" />
            </div>
            <div className="mt-4">
              <div className="font-serif text-3xl font-semibold text-[#252823]">
                {applications.length}
              </div>
              <div className="text-xs text-[#5A5E55] mt-1 font-medium">Applications</div>
            </div>
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <section className="space-y-3.5">
        <h2 className="text-sm font-semibold text-[#252823] tracking-tight">Quick Actions</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/app/vault"
            className="group bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-4 sm:p-5 shadow-card hover:border-[#1E3A2E]/40 hover:shadow-editorial transition-all flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F3EEDB] text-[#1E3A2E] flex items-center justify-center shrink-0 group-hover:bg-[#1E3A2E] group-hover:text-[#FFFDF7] transition-colors">
              <Upload className="w-4 h-4 stroke-[1.85]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#252823]">Upload Document</div>
              <div className="text-xs text-[#5A5E55] mt-0.5">Add to your vault</div>
            </div>
          </Link>

          <Link
            to="/app/applications"
            className="group bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-4 sm:p-5 shadow-card hover:border-[#1E3A2E]/40 hover:shadow-editorial transition-all flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F3EEDB] text-[#1E3A2E] flex items-center justify-center shrink-0 group-hover:bg-[#1E3A2E] group-hover:text-[#FFFDF7] transition-colors">
              <Rocket className="w-4 h-4 stroke-[1.85]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#252823]">Apply to Opportunity</div>
              <div className="text-xs text-[#5A5E55] mt-0.5">Use your saved data</div>
            </div>
          </Link>

          <Link
            to="/app/consents"
            className="group bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-4 sm:p-5 shadow-card hover:border-[#1E3A2E]/40 hover:shadow-editorial transition-all flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F3EEDB] text-[#1E3A2E] flex items-center justify-center shrink-0 group-hover:bg-[#1E3A2E] group-hover:text-[#FFFDF7] transition-colors">
              <SlidersHorizontal className="w-4 h-4 stroke-[1.85]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#252823]">Manage Consent</div>
              <div className="text-xs text-[#5A5E55] mt-0.5">Review &amp; control access</div>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
};
