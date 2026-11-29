import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { DemoApplication, VaultDocument, ApplicationReadiness } from '@unified-vault/shared';
import {
  CheckCircle2,
  Building2,
  Sparkles,
  ArrowLeft,
  FileText,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/StateViews';

export const ApplicationFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [application, setApplication] = useState<DemoApplication | null>(null);
  const [readiness, setReadiness] = useState<ApplicationReadiness | null>(null);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);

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
        setReadiness(readRes.readiness);
        setDocuments(docsRes.documents || []);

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
    }, 500);
  };

  if (loading) {
    return <LoadingState label="Preparing autofill application..." />;
  }

  if (!application) {
    return (
      <div className="p-8 text-center text-sm text-[#5A5E55]">Application not found.</div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Link
        to="/app/applications"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5E55] hover:text-[#252823] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Application Catalogue</span>
      </Link>

      <Card padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5A5E55] mb-1">
              <Building2 className="w-3.5 h-3.5" />
              <span>{application.recipient_label}</span>
            </div>
            <h1 className="font-serif text-2xl font-medium text-[#252823]">{application.name}</h1>
            <p className="text-xs sm:text-sm text-[#5A5E55] mt-1 max-w-2xl">
              {application.description}
            </p>
          </div>

          <div className="px-4 py-3 rounded-xl bg-[#EAF0EC] border border-[#C7CBB8] shrink-0">
            <div className="text-xs font-semibold text-[#1E3A2E] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Vault Autofill Active</span>
            </div>
            <div className="text-[11px] text-[#3E5245] mt-0.5">
              Readiness Score: {readiness?.score || 0}%
            </div>
          </div>
        </div>
      </Card>

      {submitted ? (
        <Card padding="lg" className="text-center py-10">
          <div className="w-12 h-12 rounded-full bg-[#EAF0EC] text-[#1E3A2E] flex items-center justify-center mx-auto mb-3.5">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="font-serif text-xl font-medium text-[#252823]">
            Application Prefilled &amp; Prepared
          </h2>
          <p className="text-xs sm:text-sm text-[#5A5E55] max-w-md mx-auto mt-2 leading-relaxed">
            Your application details were populated directly from your private Sovereign Vault.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/app/dashboard"
              className="px-5 py-2.5 rounded-full bg-[#1E3A2E] hover:bg-[#162C22] text-[#FFFDF7] text-xs font-medium"
            >
              Return to Dashboard
            </Link>
            <Link
              to="/app/applications"
              className="px-5 py-2.5 rounded-full border border-[#D7D1C0] text-[#252823] text-xs font-medium hover:bg-[#F3EEDB]"
            >
              View More Opportunities
            </Link>
          </div>
        </Card>
      ) : (
        <form onSubmit={handleSimulateSubmit} className="space-y-6">
          <Card padding="lg" className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#ECE7DA] pb-3">
              <div>
                <h2 className="font-serif text-base font-medium text-[#252823]">
                  Applicant Details
                </h2>
                <p className="text-xs text-[#5A5E55]">Pre-populated from your master profile</p>
              </div>
              <StatusBadge tone="forest">Autofilled</StatusBadge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {application.requirements
                ?.filter((r) => r.requirement_type === 'profile_field')
                .map((req) => {
                  const val = formData[req.requirement_key] || '';
                  return (
                    <div key={req.id}>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-medium text-[#252823] capitalize">
                          {req.requirement_key.replace(/_/g, ' ')} {req.required && '*'}
                        </label>
                        {val && (
                          <span className="text-[10px] text-[#1E3A2E] font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> from vault
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        required={req.required}
                        value={val}
                        onChange={(e) => handleFieldChange(req.requirement_key, e.target.value)}
                        className="editorial-input"
                      />
                    </div>
                  );
                })}
            </div>
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="border-b border-[#ECE7DA] pb-3">
              <h2 className="font-serif text-base font-medium text-[#252823]">
                Required Supporting Documents
              </h2>
              <p className="text-xs text-[#5A5E55]">Linked automatically from your private vault</p>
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
                        hasDoc
                          ? 'bg-[#EAF0EC]/50 border-[#C7CBB8]'
                          : 'bg-[#FDF6E2]/70 border-[#EED9A7]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2 rounded-lg ${
                            hasDoc
                              ? 'bg-[#EAF0EC] text-[#1E3A2E]'
                              : 'bg-[#FDF6E2] text-[#8A5A12]'
                          }`}
                        >
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#252823] capitalize">
                            {req.requirement_key.replace(/_/g, ' ')} {req.required && '(Required)'}
                          </div>
                          <div className="text-[11px] text-[#5A5E55]">
                            {hasDoc
                              ? `Available in Vault: ${matchingDocs[0].display_name}`
                              : 'No matching document uploaded in Vault'}
                          </div>
                        </div>
                      </div>

                      {hasDoc ? (
                        <StatusBadge tone="forest">Ready</StatusBadge>
                      ) : (
                        <Link
                          to="/app/vault"
                          className="px-3 py-1.5 bg-[#1E3A2E] text-[#FFFDF7] rounded-lg text-xs font-medium"
                        >
                          Upload to Vault
                        </Link>
                      )}
                    </div>
                  );
                })}
            </div>
          </Card>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#5A5E55]">
              Documents remain private until explicit consent is granted.
            </p>
            <Button type="submit" disabled={submitting} pill size="lg">
              {submitting ? 'Submitting...' : 'Submit Application'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
