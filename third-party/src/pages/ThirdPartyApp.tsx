import React, { useState, useEffect } from 'react';
import {
  Building2,
  KeyRound,
  ShieldAlert,
  Send,
  Download,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:5001/api';

export const ThirdPartyApp: React.FC = () => {
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [purpose, setPurpose] = useState<string>('Academic merit verification and enrollment background screening');
  const [createdRequestId, setCreatedRequestId] = useState<string | null>(null);

  // Retrieval state
  const [retrievalConsentId, setRetrievalConsentId] = useState<string>('');
  const [retrievedProfile, setRetrievedProfile] = useState<any | null>(null);
  const [fetching, setFetching] = useState(false);
  const [retrievalError, setRetrievalError] = useState<string | null>(null);
  const [retrievalSuccess, setRetrievalSuccess] = useState<string | null>(null);
  const [retrievedDocs, setRetrievedDocs] = useState<string[]>([]);

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/applications`);
        const data = await res.json();
        if (data.data?.applications) {
          setApplications(data.data.applications);
          if (data.data.applications.length > 0) {
            setSelectedAppId(data.data.applications[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load applications from API', err);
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
        ?.filter((r: any) => r.requirement_type === 'profile_field')
        .map((r: any) => r.requirement_key) || ['full_name', 'email', 'phone', 'institution', 'semester'];

      const requestedDocs = selectedApp.requirements
        ?.filter((r: any) => r.requirement_type === 'document_category')
        .map((r: any) => r.requirement_key) || ['transcript'];

      // Demo owner ID (Aarav Sharma)
      const ownerId = 'u1111111-1111-1111-1111-111111111111';

      const res = await fetch(`${API_BASE_URL}/consent-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner_id: ownerId,
          application_id: selectedApp.id,
          recipient_id: selectedApp.slug,
          purpose,
          requested_fields: requestedFields,
          requested_document_categories: requestedDocs,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to create consent request');
      }

      setCreatedRequestId(json.data.request.id);
    } catch (err: any) {
      alert(err.message || 'Failed to create request');
    }
  };

  const handleFetchProfile = async () => {
    if (!retrievalConsentId.trim()) {
      setRetrievalError('Please paste or type a valid Consent ID');
      return;
    }

    setFetching(true);
    setRetrievalError(null);
    setRetrievalSuccess(null);
    setRetrievedProfile(null);

    const recipientId = selectedApp?.slug || 'state-merit-scholarship';

    try {
      const res = await fetch(`${API_BASE_URL}/third-party/consents/${retrievalConsentId.trim()}/profile`, {
        headers: {
          'x-recipient-id': recipientId,
        },
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error?.message || `Access Denied with HTTP ${res.status}`);
      }

      setRetrievedProfile(json.data.profile);
      setRetrievalSuccess('Successfully retrieved authorized profile attributes via Platform API.');
    } catch (err: any) {
      setRetrievalError(err.message || 'Retrieval failed');
    } finally {
      setFetching(false);
    }
  };

  const handleDownloadDoc = async (docId: string) => {
    const recipientId = selectedApp?.slug || 'state-merit-scholarship';
    try {
      const res = await fetch(
        `${API_BASE_URL}/third-party/consents/${retrievalConsentId.trim()}/documents/${docId}`,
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

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Top Banner indicating simulated external client */}
      <div className="bg-indigo-600 px-4 py-2 text-center text-xs font-semibold text-white tracking-wide uppercase flex items-center justify-center gap-2">
        <ShieldAlert className="w-4 h-4" />
        <span>Independent Third-Party Verification Portal (Running on Port 5175)</span>
      </div>

      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-white text-lg leading-tight block">External Verifier Portal</span>
              <span className="text-xs text-slate-400">Isolated Client Context — Port 5175</span>
            </div>
          </div>

          <div>
            <a
              href="http://localhost:5174/app/dashboard"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-semibold rounded-lg transition-colors border border-emerald-500/30"
            >
              <span>Open Identity Vault (Port 5174)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 space-y-8">
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-block px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 text-[11px] font-semibold rounded-full border border-indigo-500/30 mb-2">
                External Client Architecture
              </span>
              <h1 className="text-xl font-bold text-white">Third-Party Verification & Scoped Data Retrieval</h1>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                This portal runs on a separate port (<strong>:5175</strong>) representing an external organization. It has zero direct database or storage access and retrieves applicant data strictly via authenticated Platform APIs governed by user consent.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Module 1: Initiate Data Request */}
          <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-md space-y-4">
            <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs uppercase tracking-wider border-b border-slate-700 pb-3">
              <Send className="w-4 h-4" />
              <span>Step 1: Request Data From Applicant's Vault</span>
            </div>

            <form onSubmit={handleInitiateRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Requesting Organization / Opportunity</label>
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
                <label className="block text-xs font-semibold text-slate-300 mb-1">Declared Verification Purpose</label>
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
                <span>Submit Consent Request to Identity Vault</span>
              </button>
            </form>

            {createdRequestId && (
              <div className="p-4 bg-indigo-950/60 border border-indigo-500/40 rounded-xl space-y-2 text-xs">
                <div className="text-indigo-300 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Request Created on Platform!</span>
                </div>
                <p className="text-slate-400 text-[11px]">
                  Request ID: <code className="text-white font-mono bg-slate-900 px-2 py-0.5 rounded">{createdRequestId}</code>
                </p>
                <a
                  href={`http://localhost:5174/app/consent-requests/${createdRequestId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-400 font-semibold hover:underline text-xs mt-1"
                >
                  <span>Open in Vault to Review & Grant Granular Consent &rarr;</span>
                </a>
              </div>
            )}
          </div>

          {/* Module 2: Data Retrieval & Revocation Test */}
          <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-md space-y-4">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider border-b border-slate-700 pb-3">
              <Download className="w-4 h-4" />
              <span>Step 2: Retrieve Authorized Data via Platform API</span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Enter Granted Consent ID
                </label>
                <input
                  type="text"
                  value={retrievalConsentId}
                  onChange={(e) => setRetrievalConsentId(e.target.value)}
                  placeholder="Paste Consent ID from Vault..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Copy this from the "Sharing & Consent" tab in your Identity Vault.
                </span>
              </div>

              <button
                type="button"
                disabled={fetching || !retrievalConsentId.trim()}
                onClick={handleFetchProfile}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} />
                <span>{fetching ? 'Authorizing with Platform API...' : 'Fetch Authorized Profile Attributes'}</span>
              </button>

              {/* Error / Revocation Denial Alert */}
              {retrievalError && (
                <div className="p-4 bg-rose-950/60 border border-rose-500/50 rounded-xl text-rose-300 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-rose-200">
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                    <span>HTTP 403 / Access Denied by Vault</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">{retrievalError}</p>
                  <div className="mt-2 text-[10px] bg-rose-900/40 p-2 rounded text-rose-300 border border-rose-800">
                    Proof verified: When consent is revoked or out-of-scope, the platform immediately blocks access!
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
                  Only the attributes approved by the applicant are delivered to this third party.
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-emerald-900/80 text-emerald-300 border border-emerald-500/40 rounded flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Consent Verified</span>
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
          </div>
        )}
      </main>
    </div>
  );
};
