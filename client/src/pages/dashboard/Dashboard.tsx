import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { UserProfile, VaultDocument, ConsentRecord, DemoApplication } from '@unified-vault/shared';
import {
  UserCheck,
  FileLock2,
  KeyRound,
  FileSpreadsheet,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  History,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [applications, setApplications] = useState<DemoApplication[]>([]);
  const [loading, setLoading] = useState(true);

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
        setDocuments(docsRes.documents);
        setConsents(consentsRes.consents);
        setApplications(appsRes.applications);
      } catch (err) {
        console.error('Error loading dashboard stats', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[350px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  // Calculate profile completeness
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

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 text-slate-900 shadow-sm border border-slate-200/90 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[11px] font-semibold rounded-lg border border-emerald-200/80 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Sovereign Identity Space</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {profile?.full_name || 'Identity Owner'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl leading-relaxed">
            Your personal identity attributes and verified documents are stored securely. You maintain full ownership and granular consent control over third-party access.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/app/vault"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-all shadow-xs"
          >
            <FileLock2 className="w-4 h-4 text-emerald-400" />
            <span>Manage Vault</span>
          </Link>
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Profile Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Profile</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{profilePercent}%</div>
          <p className="text-xs text-slate-500 mt-1">Identity attributes completed</p>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${profilePercent}%` }}></div>
          </div>
          <Link
            to="/app/profile"
            className="mt-3 text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
          >
            <span>Edit Profile</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Documents Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Document Vault</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <FileLock2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{documents.length}</div>
          <p className="text-xs text-slate-500 mt-1">Private documents stored</p>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${Math.min(documents.length * 25, 100)}%` }}></div>
          </div>
          <Link
            to="/app/vault"
            className="mt-3 text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
          >
            <span>Manage Vault</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Active Consents Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Permissions</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <KeyRound className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{activeConsents.length}</div>
          <p className="text-xs text-slate-500 mt-1">Active platform consents</p>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: `${activeConsents.length > 0 ? 100 : 0}%` }}></div>
          </div>
          <Link
            to="/app/consents"
            className="mt-3 text-xs font-semibold text-amber-600 hover:text-amber-700 inline-flex items-center gap-1"
          >
            <span>Review Consents</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Applications Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Catalogue</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{applications.length}</div>
          <p className="text-xs text-slate-500 mt-1">Autofill demo opportunities</p>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div className="bg-purple-500 h-1.5 rounded-full" style={{ width: '100%' }}></div>
          </div>
          <Link
            to="/app/applications"
            className="mt-3 text-xs font-semibold text-purple-600 hover:text-purple-700 inline-flex items-center gap-1"
          >
            <span>View Applications</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Demo Applications Grid */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Demo Applications (Autofill Showcase)</h2>
            <p className="text-xs text-slate-500">Apply to opportunities using your prefilled identity profile</p>
          </div>
          <Link to="/app/applications" className="text-xs font-semibold text-emerald-600 hover:underline">
            View All ({applications.length})
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {applications.map((app) => (
            <div key={app.id} className="p-4 border border-slate-200 rounded-xl hover:border-emerald-300 transition-all bg-slate-50/50">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-200 text-slate-700 rounded-md">
                    {app.recipient_label}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-2">{app.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{app.description}</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Autofill Ready
                </span>
                <Link
                  to={`/app/applications/${app.id}`}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:border-emerald-500 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                >
                  Apply Form
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Security & Audit Guidance Card */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Immutable Access Audit Trail</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Every third-party request, approval, data access, and revocation is recorded securely.
            </p>
          </div>
        </div>
        <Link
          to="/app/activity"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors shrink-0"
        >
          <History className="w-3.5 h-3.5" />
          <span>View Audit Log</span>
        </Link>
      </div>
    </div>
  );
};
