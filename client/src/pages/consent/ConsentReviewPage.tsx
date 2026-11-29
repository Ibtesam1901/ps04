import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { ConsentRequest, VaultDocument } from '@unified-vault/shared';
import { PROFILE_FIELD_LABELS } from '@unified-vault/shared';
import {
  KeyRound,
  ShieldCheck,
  Building2,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowLeft,
  XCircle,
  FileCheck2,
  Lock,
  ExternalLink,
  Info,
  Calendar,
  FileText,
} from 'lucide-react';

export const ConsentReviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState<ConsentRequest | null>(null);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [expiryHours, setExpiryHours] = useState<string>('24'); // default 24h
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [declarationAccepted, setDeclarationAccepted] = useState(true);

  // Return URL can come from query param or request.callback_url
  const queryCallbackUrl = searchParams.get('callback_url');

  useEffect(() => {
    const loadRequest = async () => {
      if (!id) return;
      try {
        const [reqRes, docsRes] = await Promise.all([
          api.getConsentRequest(id),
          api.listDocuments(),
        ]);
        setRequest(reqRes.request);
        setDocuments(docsRes.documents);

        // Pre-select requested fields
        setSelectedFields(new Set(reqRes.request.requested_fields));

        // Pre-select matching documents from vault
        const matchingDocIds = new Set<string>();
        reqRes.request.requested_document_categories.forEach((cat) => {
          const match = docsRes.documents.find((d) => d.category === cat);
          if (match) matchingDocIds.add(match.id);
        });
        setSelectedDocIds(matchingDocIds);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load consent request');
      } finally {
        setLoading(false);
      }
    };
    loadRequest();
  }, [id]);

  const toggleField = (field: string) => {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return next;
    });
  };

  const toggleDocument = (docId: string) => {
    setSelectedDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(docId)) next.delete(docId);
      else next.add(docId);
      return next;
    });
  };

  const getEffectiveCallbackUrl = () => {
    return queryCallbackUrl || request?.callback_url || null;
  };

  const handleGrant = async () => {
    if (!id || !request) return;
    if (!declarationAccepted) {
      setErrorMsg('Please read and acknowledge the formal consent declaration below.');
      return;
    }

    setProcessing(true);
    setErrorMsg(null);

    let expiresAt: string | null = null;
    if (expiryHours !== 'never') {
      const d = new Date();
      d.setHours(d.getHours() + parseInt(expiryHours, 10));
      expiresAt = d.toISOString();
    }

    try {
      const res = await api.grantConsent(
        id,
        Array.from(selectedFields),
        Array.from(selectedDocIds),
        expiresAt
      );

      const callback = getEffectiveCallbackUrl();
      if (callback) {
        // Build return URL with authorized request_id and consent_id
        const redirectUrl = new URL(callback);
        redirectUrl.searchParams.set('request_id', id);
        redirectUrl.searchParams.set('consent_id', res.consent.id);
        redirectUrl.searchParams.set('status', 'granted');
        window.location.href = redirectUrl.toString();
        return;
      }

      navigate('/app/consents');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to grant consent');
      setProcessing(false);
    }
  };

  const handleDeny = async () => {
    if (!id || !request) return;
    if (!confirm('Are you sure you want to deny this data request? No information or documents will be released.')) return;
    setProcessing(true);
    try {
      await api.denyConsent(id);

      const callback = getEffectiveCallbackUrl();
      if (callback) {
        const redirectUrl = new URL(callback);
        redirectUrl.searchParams.set('request_id', id);
        redirectUrl.searchParams.set('status', 'denied');
        window.location.href = redirectUrl.toString();
        return;
      }

      navigate('/app/consents');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to deny consent');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-300 border-b-emerald-600 mx-auto"></div>
          <p className="text-xs text-slate-500 font-medium">Loading formal consent letter...</p>
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 max-w-lg mx-auto mt-12 space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-base font-bold text-slate-800">Consent Request Not Found</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          The requested authorization record does not exist or has already been completed.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          {queryCallbackUrl && (
            <a
              href={queryCallbackUrl}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              <span>Return to Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <Link
            to="/app/consents"
            className="inline-block px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            Return to Consents
          </Link>
        </div>
      </div>
    );
  }

  const callbackUrl = getEffectiveCallbackUrl();

  if (request.status !== 'pending') {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 max-w-lg mx-auto mt-12 space-y-4">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <h2 className="text-base font-bold text-slate-800">
          Authorization Already {request.status === 'granted' ? 'Approved' : 'Completed'}
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          This consent request has already been {request.status}. You can review active permissions or revoke access at any time from your Consent Dashboard.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          {callbackUrl && (
            <a
              href={callbackUrl}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              <span>Return to Requesting Service</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <Link
            to="/app/consents"
            className="inline-block px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            Manage Consents
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12">
      <div className="flex items-center justify-between">
        <Link
          to="/app/consents"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Consents</span>
        </Link>
        {callbackUrl && (
          <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Third-Party Verification Request</span>
          </span>
        )}
      </div>

      {/* Formal Header: Letter of Consent */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full pointer-events-none opacity-50" />
        
        <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs uppercase tracking-widest">
          <ShieldCheck className="w-4 h-4" />
          <span>Unified Identity Vault — Granular Authorization Protocol</span>
        </div>
        
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Formal Consent Letter & Scope Review</h1>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            An external requesting organization has requested platform-mediated access to your identity attributes and vault documents.
            Review the declaration, deselect any unwanted attributes, and confirm your authorization.
          </p>
        </div>

        {/* Legal summary metadata bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Request ID</span>
            <span className="font-mono font-semibold text-slate-800 text-[11px] truncate block">{request.id}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Requested On</span>
            <span className="font-semibold text-slate-800 text-[11px] flex items-center gap-1 mt-0.5">
              <Calendar className="w-3 h-3 text-slate-400" />
              {new Date(request.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Origin Institution</span>
            <span className="font-semibold text-emerald-700 text-[11px] truncate block mt-0.5">
              {request.application?.recipient_label || request.recipient_id}
            </span>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Requesting Organization & Purpose Box */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-2xl border border-indigo-100 shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="flex-1 space-y-2">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Authorized Recipient Entity</div>
              <h2 className="text-base font-bold text-slate-900 mt-0.5">
                {request.application?.recipient_label || request.recipient_id}
              </h2>
              <div className="text-xs text-indigo-700 font-semibold mt-0.5">
                Application: {request.application?.name || 'Academic Credential Evaluation'}
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1">
              <span className="font-bold text-slate-700 block text-[11px] uppercase tracking-wider">
                Stated Purpose of Data Collection:
              </span>
              <p className="text-slate-600 leading-relaxed italic">
                "{request.purpose}"
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Granular Profile Attributes Scoping */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">1</span>
              <span>Requested Identity Profile Attributes</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Check the boxes next to the fields you consent to disclose. Deselected fields will remain strictly private.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              {selectedFields.size} of {request.requested_fields.length} selected
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {request.requested_fields.map((field) => {
            const isChecked = selectedFields.has(field);
            const label = PROFILE_FIELD_LABELS[field] || field.replace(/_/g, ' ');

            return (
              <label
                key={field}
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                  isChecked
                    ? 'bg-emerald-50/50 border-emerald-300 text-slate-900 shadow-xs'
                    : 'bg-slate-50/40 border-slate-200 text-slate-400 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleField(field)}
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold block">{label}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{field}</span>
                  </div>
                </div>
                {isChecked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <span className="text-[10px] text-slate-400 font-medium">Excluded</span>
                )}
              </label>
            );
          })}
        </div>
      </div>

      {/* Granular Document Scoping */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">2</span>
              <span>Requested Vault Documents</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Select which verified documents stored in your private vault may be streamed by the applicant organization.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              {selectedDocIds.size} selected
            </span>
          </div>
        </div>

        {request.requested_document_categories.length === 0 ? (
          <p className="text-xs text-slate-400 italic p-3 bg-slate-50 rounded-xl">No documents requested for this application.</p>
        ) : (
          <div className="space-y-3">
            {request.requested_document_categories.map((cat) => {
              const matchingDocs = documents.filter((d) => d.category === cat);
              return (
                <div key={cat} className="p-4 bg-slate-50/70 border border-slate-200 rounded-xl space-y-2.5">
                  <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      Required Category: {cat.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {matchingDocs.length === 0 ? (
                    <div className="text-xs text-amber-700 font-medium p-3 bg-amber-50/80 border border-amber-200 rounded-lg flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>No document matching '{cat}' exists in your Vault yet. The third party will not receive this attachment.</span>
                    </div>
                  ) : (
                    matchingDocs.map((doc) => {
                      const isChecked = selectedDocIds.has(doc.id);
                      return (
                        <label
                          key={doc.id}
                          className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer bg-white transition-all ${
                            isChecked
                              ? 'border-emerald-400 ring-2 ring-emerald-500/20 shadow-xs'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleDocument(doc.id)}
                              className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                            />
                            <div>
                              <div className="text-xs font-bold text-slate-900">{doc.display_name}</div>
                              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                                {doc.original_filename} • {(doc.file_size / 1024).toFixed(1)} KB
                              </div>
                            </div>
                          </div>
                          {isChecked ? (
                            <div className="flex items-center gap-1 text-emerald-600 text-xs font-semibold">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Granted</span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium">Withheld</span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Access Validity Duration */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">3</span>
          <Clock className="w-4 h-4 text-slate-500" />
          <span>Access Validity Period</span>
        </h3>
        <p className="text-[11px] text-slate-500">
          UIV enforces time-bounded cryptographic authorization. After this duration elapses, third-party retrieval requests are blocked.
        </p>

        <select
          value={expiryHours}
          onChange={(e) => setExpiryHours(e.target.value)}
          className="w-full sm:w-64 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="1">Expire in 1 Hour (Single evaluation)</option>
          <option value="24">Expire in 24 Hours (Recommended)</option>
          <option value="168">Expire in 7 Days (Extended review)</option>
          <option value="never">No Automatic Expiry (Revoke manually)</option>
        </select>
      </div>

      {/* Formal Consent Declaration */}
      <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
          <Info className="w-4 h-4 text-amber-700" />
          <span>Statutory Consent & Privacy Declaration</span>
        </div>
        <p className="text-xs text-amber-900/90 leading-relaxed">
          "I authorize <strong className="font-semibold text-slate-900">{request.application?.recipient_label || request.recipient_id}</strong> to
          access only the identity attributes and vault documents selected above for the stated application purpose (<em>{request.purpose}</em>).
          Access is strictly subject to the selected permissions and validity period. I understand that I may revoke future platform-mediated access
          at any time via Unified Identity Vault. Revocation cannot remove information the recipient has already lawfully retrieved and stored locally."
        </p>
        <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
          <input
            type="checkbox"
            checked={declarationAccepted}
            onChange={(e) => setDeclarationAccepted(e.target.checked)}
            className="w-4 h-4 text-emerald-600 rounded border-amber-300 focus:ring-emerald-500 cursor-pointer"
          />
          <span className="text-xs font-bold text-amber-950">
            I confirm that I have reviewed the scope above and voluntarily grant this consent.
          </span>
        </label>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={processing}
          onClick={handleDeny}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 font-semibold text-xs rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
        >
          <XCircle className="w-4 h-4" />
          <span>Deny Access Request</span>
        </button>

        <button
          type="button"
          disabled={processing || (!declarationAccepted) || (selectedFields.size === 0 && selectedDocIds.size === 0)}
          onClick={handleGrant}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{processing ? 'Processing Authorization...' : `Grant Selective Consent (${selectedFields.size} fields, ${selectedDocIds.size} docs)`}</span>
        </button>
      </div>
    </div>
  );
};
