import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { ConsentRecord } from '@unified-vault/shared';
import {
  KeyRound,
  ShieldCheck,
  Building2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Ban,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

export const ConsentsPage: React.FC = () => {
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchConsents = async () => {
    try {
      const res = await api.listConsents();
      setConsents(res.consents);
    } catch (err: any) {
      setErrorMsg('Failed to load consents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConsents();
  }, []);

  const handleRevoke = async (consent: ConsentRecord) => {
    if (
      !confirm(
        `Are you sure you want to revoke consent for '${consent.application?.recipient_label || consent.recipient_id}'? This will immediately block future platform data retrieval.`
      )
    ) {
      return;
    }

    setRevokingId(consent.id);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await api.revokeConsent(consent.id);
      setSuccessMsg(`Consent revoked. Subsequent platform-mediated data retrieval attempts will now be denied (403).`);
      await fetchConsents();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to revoke consent');
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <KeyRound className="w-4 h-4" />
            <span>Active & Historic Permissions</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Sharing & Consent Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit which external parties have access to your data. Revoking access takes effect immediately on the API.
          </p>
        </div>

        <a
          href="http://localhost:5175"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold rounded-xl transition-colors shrink-0"
        >
          <span>Verify in 3rd-Party Portal (:5175)</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center min-h-[250px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        </div>
      ) : consents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No Consent Grants Issued Yet</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            When a third-party organization requests verification data and you approve it, active permissions appear here.
          </p>
          <div className="mt-5">
            <Link
              to="/demo-recipient"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-colors"
            >
              <span>Simulate a Third-Party Request</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {consents.map((c) => {
            const isActive = c.status === 'active';
            const isRevoked = c.status === 'revoked';
            const isExpired = c.status === 'expired';

            return (
              <div
                key={c.id}
                className={`bg-white border rounded-2xl p-5 shadow-sm transition-all ${
                  isActive ? 'border-emerald-200' : 'border-slate-200 opacity-90'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2.5 rounded-xl ${
                        isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          {c.application?.recipient_label || c.recipient_id}
                        </h3>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : isRevoked
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Application: {c.application?.name || 'General Opportunity'}
                      </div>
                    </div>
                  </div>

                  {isActive && (
                    <button
                      onClick={() => handleRevoke(c)}
                      disabled={revokingId === c.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold rounded-xl transition-colors disabled:opacity-50 shrink-0"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{revokingId === c.id ? 'Revoking...' : 'Revoke Access'}</span>
                    </button>
                  )}
                </div>

                <div className="mt-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Purpose:</span> {c.purpose}
                </div>

                {/* Scopes */}
                <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Granted Attributes ({c.granted_fields.length}):
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {c.granted_fields.map((f) => (
                        <span key={f} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium">
                          {f.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Granted Documents ({c.granted_document_ids.length}):
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {c.granted_document_ids.length === 0 ? (
                        <span className="text-[11px] text-slate-400">None</span>
                      ) : (
                        c.granted_document_ids.map((docId) => (
                          <span key={docId} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-medium">
                            Doc ID: {docId.slice(0, 8)}...
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Timestamps */}
                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-2">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Granted: {new Date(c.granted_at).toLocaleString()}
                  </span>
                  {c.expires_at && (
                    <span className="text-amber-600">
                      Expires: {new Date(c.expires_at).toLocaleString()}
                    </span>
                  )}
                  {c.revoked_at && (
                    <span className="text-rose-600">
                      Revoked: {new Date(c.revoked_at).toLocaleString()}
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-slate-400">
                    Consent ID: {c.id}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
