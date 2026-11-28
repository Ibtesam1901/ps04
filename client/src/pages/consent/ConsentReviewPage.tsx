import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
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
} from 'lucide-react';

export const ConsentReviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request, setRequest] = useState<ConsentRequest | null>(null);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [expiryHours, setExpiryHours] = useState<string>('24'); // default 24h
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const handleGrant = async () => {
    if (!id) return;
    setProcessing(true);
    setErrorMsg(null);

    let expiresAt: string | null = null;
    if (expiryHours !== 'never') {
      const d = new Date();
      d.setHours(d.getHours() + parseInt(expiryHours, 10));
      expiresAt = d.toISOString();
    }

    try {
      await api.grantConsent(
        id,
        Array.from(selectedFields),
        Array.from(selectedDocIds),
        expiresAt
      );
      navigate('/app/consents');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to grant consent');
      setProcessing(false);
    }
  };

  const handleDeny = async () => {
    if (!id) return;
    if (!confirm('Are you sure you want to deny this third-party data request?')) return;
    setProcessing(true);
    try {
      await api.denyConsent(id);
      navigate('/app/consents');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to deny consent');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[350px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!request) {
    return <div className="p-6 text-center text-slate-500">Consent request not found</div>;
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <Link
        to="/app/consents"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Consents</span>
      </Link>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 text-emerald-600 font-semibold text-xs uppercase tracking-wider mb-1">
          <KeyRound className="w-4 h-4" />
          <span>Granular Consent Review</span>
        </div>
        <h1 className="text-xl font-bold text-slate-900">Third-Party Data Access Request</h1>
        <p className="text-xs text-slate-500 mt-1">
          Review exactly what information is being requested. You control the scope of disclosure.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Recipient and Purpose Information */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100 shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Requesting Organization</div>
            <h2 className="text-base font-bold text-slate-900 mt-0.5">
              {request.application?.recipient_label || request.recipient_id}
            </h2>
            <p className="text-xs text-slate-600 mt-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="font-semibold text-slate-800">Declared Purpose:</span> {request.purpose}
            </p>
          </div>
        </div>
      </div>

      {/* Granular Profile Attributes Scoping */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">1. Requested Profile Attributes</h3>
            <p className="text-[11px] text-slate-500">Uncheck any attribute you do not wish to share with this recipient</p>
          </div>
          <span className="text-xs font-semibold text-emerald-700">
            {selectedFields.size} of {request.requested_fields.length} selected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {request.requested_fields.map((field) => {
            const isChecked = selectedFields.has(field);
            const label = PROFILE_FIELD_LABELS[field] || field.replace('_', ' ');

            return (
              <label
                key={field}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                  isChecked
                    ? 'bg-emerald-50/50 border-emerald-300 text-slate-900'
                    : 'bg-slate-50/50 border-slate-200 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleField(field)}
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                  />
                  <span className="text-xs font-medium">{label}</span>
                </div>
                {isChecked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              </label>
            );
          })}
        </div>
      </div>

      {/* Granular Document Scoping */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">2. Requested Documents</h3>
            <p className="text-[11px] text-slate-500">Select which private documents to grant retrieval access to</p>
          </div>
          <span className="text-xs font-semibold text-emerald-700">
            {selectedDocIds.size} selected
          </span>
        </div>

        {request.requested_document_categories.length === 0 ? (
          <p className="text-xs text-slate-400">No documents requested</p>
        ) : (
          <div className="space-y-3">
            {request.requested_document_categories.map((cat) => {
              const matchingDocs = documents.filter((d) => d.category === cat);
              return (
                <div key={cat} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                    <span>Category: {cat.replace('_', ' ')}</span>
                  </div>

                  {matchingDocs.length === 0 ? (
                    <div className="text-xs text-amber-600 font-medium p-2 bg-amber-50 rounded-lg">
                      No document matching '{cat}' exists in your Vault.
                    </div>
                  ) : (
                    matchingDocs.map((doc) => {
                      const isChecked = selectedDocIds.has(doc.id);
                      return (
                        <label
                          key={doc.id}
                          className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer bg-white transition-all ${
                            isChecked ? 'border-emerald-400 ring-1 ring-emerald-400' : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleDocument(doc.id)}
                              className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                            />
                            <div>
                              <div className="text-xs font-bold text-slate-900">{doc.display_name}</div>
                              <div className="text-[11px] text-slate-400">{doc.original_filename}</div>
                            </div>
                          </div>
                          {isChecked && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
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

      {/* Expiry Selector */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-500" />
          <span>3. Authorization Validity & Expiry</span>
        </h3>
        <p className="text-[11px] text-slate-500">
          The platform will automatically invalidate access when the timer elapses. You can also revoke manually anytime.
        </p>

        <select
          value={expiryHours}
          onChange={(e) => setExpiryHours(e.target.value)}
          className="w-full sm:w-64 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="1">Expire in 1 Hour</option>
          <option value="24">Expire in 24 Hours</option>
          <option value="168">Expire in 7 Days</option>
          <option value="never">No Automatic Expiry</option>
        </select>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={processing}
          onClick={handleDeny}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs rounded-xl transition-colors disabled:opacity-50"
        >
          <XCircle className="w-4 h-4" />
          <span>Deny Access Request</span>
        </button>

        <button
          type="button"
          disabled={processing || (selectedFields.size === 0 && selectedDocIds.size === 0)}
          onClick={handleGrant}
          className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-md transition-all disabled:opacity-50"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{processing ? 'Granting...' : 'Grant Selective Consent'}</span>
        </button>
      </div>
    </div>
  );
};
