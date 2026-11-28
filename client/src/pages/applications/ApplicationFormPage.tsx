import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { DemoApplication, UserProfile, VaultDocument, ApplicationReadiness } from '@unified-vault/shared';
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Building2,
  Sparkles,
  ArrowLeft,
  ShieldCheck,
  FileText,
  Lock,
} from 'lucide-react';

export const ApplicationFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [application, setApplication] = useState<DemoApplication | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [readiness, setReadiness] = useState<ApplicationReadiness | null>(null);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);

  // Form values (prefilled from profile, independently editable)
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const loadAppData = async () => {
      if (!id) return;
      try {
        const [appRes, profRes, readRes, docsRes] = await Promise.all([
          api.getApplication(id),
          api.getProfile(),
          api.getApplicationReadiness(id),
          api.listDocuments(),
        ]);
        setApplication(appRes.application);
        setProfile(profRes.profile);
        setReadiness(readRes.readiness);
        setDocuments(docsRes.documents);

        // Autofill form state with profile values
        const initialForm: Record<string, string> = {};
        if (profRes.profile) {
          const p = profRes.profile as any;
          appRes.application.requirements?.forEach((req) => {
            if (req.requirement_type === 'profile_field') {
              initialForm[req.requirement_key] = p[req.requirement_key] || '';
            }
          });
        }
        setFormData(initialForm);
      } catch (err) {
        console.error('Failed to load application form data', err);
      } finally {
        setLoading(false);
      }
    };
    loadAppData();
  }, [id]);

  const handleFieldChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSimulateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 600);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[350px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!application) {
    return <div className="p-6 text-center text-slate-500">Application not found</div>;
  }

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="flex items-center justify-between">
        <Link
          to="/app/applications"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Opportunities</span>
        </Link>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <span>{application.recipient_label}</span>
            </span>
            <h1 className="text-xl font-bold text-slate-900">{application.name}</h1>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">{application.description}</p>
          </div>

          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-right shrink-0">
            <span className="text-[11px] text-emerald-800 font-semibold block flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Vault Autofill Active
            </span>
            <span className="text-xs text-emerald-600 font-medium">
              Readiness Score: {readiness?.score || 0}%
            </span>
          </div>
        </div>
      </div>

      {submitted ? (
        <div className="bg-white border border-emerald-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Application Prefilled & Ready!</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-2 leading-relaxed">
            Your form was prefilled directly from your private Sovereign Vault. To test external third-party verification and data retrieval, switch to the Third-Party Portal Simulator!
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/demo-recipient"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-md transition-colors"
            >
              Launch 3rd-Party Verification Demo
            </Link>
            <Link
              to="/app/dashboard"
              className="px-4 py-2.5 border border-slate-200 text-slate-600 font-semibold text-xs rounded-xl hover:bg-slate-50 transition-colors"
            >
              Return to Vault Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSimulateSubmit} className="space-y-6">
          {/* Profile fields prefilled */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Applicant Details (Autofilled)</h2>
                <p className="text-[11px] text-slate-500">Values pre-populated from your master profile</p>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
                Autofilled
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {application.requirements
                ?.filter((r) => r.requirement_type === 'profile_field')
                .map((req) => {
                  const val = formData[req.requirement_key] || '';
                  return (
                    <div key={req.id}>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-700 capitalize">
                          {req.requirement_key.replace('_', ' ')} {req.required && '*'}
                        </label>
                        {val && (
                          <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3" /> from vault
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        required={req.required}
                        value={val}
                        onChange={(e) => handleFieldChange(req.requirement_key, e.target.value)}
                        className="w-full px-3.5 py-2 bg-emerald-50/20 border border-emerald-200/80 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Attached Documents from Vault */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Required Supporting Documents</h2>
                <p className="text-[11px] text-slate-500">Linked automatically from your private vault</p>
              </div>
            </div>

            <div className="space-y-3">
              {application.requirements
                ?.filter((r) => r.requirement_type === 'document_category')
                .map((req) => {
                  const matchingDocs = documents.filter((d) => d.category === req.requirement_key);
                  const hasDoc = matchingDocs.length > 0;

                  return (
                    <div
                      key={req.id}
                      className={`p-3.5 rounded-xl border flex items-center justify-between ${
                        hasDoc ? 'bg-emerald-50/40 border-emerald-200' : 'bg-amber-50/50 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2 rounded-lg ${
                            hasDoc ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 capitalize">
                            {req.requirement_key.replace('_', ' ')} {req.required && '(Required)'}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {hasDoc
                              ? `Available in Vault: ${matchingDocs[0].display_name}`
                              : 'No matching document uploaded in Vault'}
                          </div>
                        </div>
                      </div>

                      {hasDoc ? (
                        <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Ready
                        </span>
                      ) : (
                        <Link
                          to="/app/vault"
                          className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold"
                        >
                          Upload to Vault
                        </Link>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-slate-400">
              Applying with autofill does not share documents with third parties until explicit consent is granted.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-md transition-all disabled:opacity-50"
            >
              {submitting ? 'Submitting Application...' : 'Submit Application'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
