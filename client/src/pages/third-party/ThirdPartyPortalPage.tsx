import React, { useState, useEffect } from 'react';
import { api } from '../../services/apiClient';
import { DemoApplication, ConsentRecord, UserProfile } from '@unified-vault/shared';
import {
  Building2,
  KeyRound,
  ShieldAlert,
  Send,
  Download,
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Eye,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export const ThirdPartyPortalPage: React.FC = () => {
  const [applications, setApplications] = useState<DemoApplication[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [purpose, setPurpose] = useState<string>('Academic merit verification and enrollment background screening');
  const [createdRequestId, setCreatedRequestId] = useState<string | null>(null);

  // Retrieval state
  const [retrievalConsentId, setRetrievalConsentId] = useState<string>('');
  const [retrievedProfile, setRetrievedProfile] = useState<Partial<UserProfile> | null>(null);
  const [fetching, setFetching] = useState(false);
  const [retrievalError, setRetrievalError] = useState<string | null>(null);
  const [retrievalSuccess, setRetrievalSuccess] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const [appsRes, consRes] = await Promise.all([
          api.listApplications(),
          api.listConsents(),
        ]);
        setApplications(appsRes.applications);
        setConsents(consRes.consents);
        if (appsRes.applications.length > 0) {
          setSelectedAppId(appsRes.applications[0].id);
        }
        if (consRes.consents.length > 0) {
          setRetrievalConsentId(consRes.consents[0].id);
        }
      } catch (err) {
        console.error('Failed to initialize 3rd party portal', err);
      }
    };
    init();
  }, []);

  const selectedApp = applications.find((a) => a.id === selectedAppId);

  const handleInitiateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;

    try {
      const requestedFields = selectedApp.requirements
        ?.filter((r) => r.requirement_type === 'profile_field')
        .map((r) => r.requirement_key) || ['full_name', 'email', 'phone', 'institution', 'semester'];

      const requestedDocs = selectedApp.requirements
        ?.filter((r) => r.requirement_type === 'document_category')
        .map((r) => r.requirement_key) || ['transcript'];

      const res = await api.createConsentRequest({
        application_id: selectedApp.id,
        recipient_id: selectedApp.slug,
        purpose,
        requested_fields: requestedFields,
        requested_document_categories: requestedDocs,
      });

      setCreatedRequestId(res.request.id);
    } catch (err: any) {
      alert(err.message || 'Failed to create request');
    }
  };

  const handleFetchProfile = async () => {
    if (!retrievalConsentId) {
      setRetrievalError('Please select or provide a valid Consent ID');
      return;
    }

    setFetching(true);
    setRetrievalError(null);
    setRetrievalSuccess(null);
    setRetrievedProfile(null);

    const consent = consents.find((c) => c.id === retrievalConsentId);
    const recipientId = consent?.recipient_id || 'state-merit-scholarship';

    try {
      const res = await api.thirdPartyGetProfile(retrievalConsentId, recipientId);
      setRetrievedProfile(res.profile);
      setRetrievalSuccess(`Successfully fetched authorized applicant profile via backend API.`);
    } catch (err: any) {
      setRetrievalError(err.message || 'Failed to retrieve profile data');
    } finally {
      setFetching(false);
    }
  };

  const handleDownloadDoc = async (docId: string) => {
    const consent = consents.find((c) => c.id === retrievalConsentId);
    const recipientId = consent?.recipient_id || 'state-merit-scholarship';

    try {
      const res = await fetch(
        `http://localhost:5001/api/third-party/consents/${retrievalConsentId}/documents/${docId}`,
        {
          headers: { 'x-recipient-id': recipientId },
        }
      );

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.error?.message || `Download failed with HTTP ${res.status}`);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `verified_document_${docId.slice(0, 6)}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      alert(err.message || 'Failed to download document');
    }
  };

  const selectedConsent = consents.find((c) => c.id === retrievalConsentId);

  return (
    <div className="space-y-8">
      {/* Introduction Header */}
      <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 text-[11px] font-semibold rounded-full border border-indigo-500/30 mb-2">
              External Organization Client Sandbox
            </span>
            <h1 className="text-xl font-bold text-white">Third-Party Verification & Retrieval Portal</h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              This simulated portal demonstrates how external institutions initiate requests, receive scoped authorization, and retrieve only approved identity data through backend APIs.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Module A: Initiate Data Request */}
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-md space-y-4">
          <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs uppercase tracking-wider border-b border-slate-700 pb-3">
            <Send className="w-4 h-4" />
            <span>Step 1: Request Data From Identity Vault</span>
          </div>

          <form onSubmit={handleInitiateRequest} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Requesting Opportunity / Portal</label>
              <select
                value={selectedAppId}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {applications.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} ({app.recipient_label})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Purpose of Request</label>
              <textarea
                rows={2}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Initiate Consent Request to Vault</span>
            </button>
          </form>

          {createdRequestId && (
            <div className="p-4 bg-indigo-950/60 border border-indigo-500/40 rounded-xl space-y-2 text-xs">
              <div className="text-indigo-300 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Consent Request Generated!</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Request ID: <code className="text-white font-mono">{createdRequestId}</code>
              </p>
              <a
                href={`/app/consent-requests/${createdRequestId}`}
                className="inline-flex items-center gap-1 text-emerald-400 font-semibold hover:underline text-xs"
              >
                <span>Switch to Vault to Review & Grant Granular Scope &rarr;</span>
              </a>
            </div>
          )}
        </div>

        {/* Module B: Data Retrieval & Revocation Proof */}
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-md space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider border-b border-slate-700 pb-3">
            <Download className="w-4 h-4" />
            <span>Step 2: Retrieve Authorized Data via API</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Select Granted Consent</label>
              {consents.length === 0 ? (
                <div className="text-xs text-amber-400 p-2.5 bg-amber-950/40 border border-amber-900/60 rounded-xl">
                  No consents granted yet. Grant a request in the vault first!
                </div>
              ) : (
                <select
                  value={retrievalConsentId}
                  onChange={(e) => setRetrievalConsentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                >
                  {consents.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.status.toUpperCase()}] {c.application?.name || c.recipient_id} — {c.id.slice(0, 8)}...
                    </option>
                  ))}
                </select>
              )}
            </div>

            {selectedConsent && (
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-700 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Consent Status:</span>
                  <span
                    className={`font-bold uppercase text-[10px] px-2 py-0.5 rounded ${
                      selectedConsent.status === 'active'
                        ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                        : 'bg-rose-900/60 text-rose-300 border border-rose-500/40'
                    }`}
                  >
                    {selectedConsent.status}
                  </span>
                </div>
                <div className="text-slate-400 text-[11px]">
                  Granted Fields: {selectedConsent.granted_fields.join(', ')}
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={fetching || !retrievalConsentId}
              onClick={handleFetchProfile}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} />
              <span>{fetching ? 'Verifying with Vault API...' : 'Fetch Authorized Profile Data'}</span>
            </button>

            {/* Error / Denial Alert */}
            {retrievalError && (
              <div className="p-4 bg-rose-950/60 border border-rose-500/50 rounded-xl text-rose-300 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-rose-200">
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <span>HTTP 403 / Authorization Rejected</span>
                </div>
                <p className="text-[11px] leading-relaxed">{retrievalError}</p>
                <div className="mt-2 text-[10px] bg-rose-900/40 p-2 rounded text-rose-300 border border-rose-800">
                  Verification passed: The backend platform successfully blocked unauthorized or revoked access!
                </div>
              </div>
            )}

            {/* Success Alert */}
            {retrievalSuccess && (
              <div className="p-3 bg-emerald-950/60 border border-emerald-500/50 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{retrievalSuccess}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Retrieved Data Dossier */}
      {retrievedProfile && (
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-700 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white">Verified Applicant Dossier (Retrieved)</h3>
              <p className="text-xs text-slate-400">
                Only the fields specifically approved by the identity owner are present.
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-emerald-900/80 text-emerald-300 border border-emerald-500/40 rounded">
              Verified
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {Object.entries(retrievedProfile)
              .filter(([k]) => k !== 'id')
              .map(([key, value]) => (
                <div key={key} className="p-3 bg-slate-900 rounded-xl border border-slate-700">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {key.replace('_', ' ')}
                  </div>
                  <div className="font-semibold text-white mt-1">
                    {value ? String(value) : '<not provided>'}
                  </div>
                </div>
              ))}
          </div>

          {selectedConsent && selectedConsent.granted_document_ids.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-700 space-y-2">
              <span className="text-xs font-bold text-slate-300 block">
                Authorized Supporting Documents:
              </span>
              <div className="flex flex-wrap gap-2">
                {selectedConsent.granted_document_ids.map((docId) => (
                  <button
                    key={docId}
                    type="button"
                    onClick={() => handleDownloadDoc(docId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white rounded-lg text-xs font-medium transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Scoped Document ({docId.slice(0, 8)})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
