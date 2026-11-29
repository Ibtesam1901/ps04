import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { ConsentRecord } from '@unified-vault/shared';
import {
  KeyRound,
  Building2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Ban,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { EmptyState, LoadingState } from '../../components/ui/StateViews';

type ConsentTab = 'active' | 'revoked' | 'expired';

export const ConsentsPage: React.FC = () => {
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ConsentTab>('active');
  const [consentToRevoke, setConsentToRevoke] = useState<ConsentRecord | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchConsents = async () => {
    try {
      const res = await api.listConsents();
      setConsents(res.consents || []);
    } catch {
      setErrorMsg('Failed to load consents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConsents();
  }, []);

  const counts = useMemo(
    () => ({
      active: consents.filter((c) => c.status === 'active').length,
      revoked: consents.filter((c) => c.status === 'revoked').length,
      expired: consents.filter((c) => c.status === 'expired').length,
    }),
    [consents]
  );

  const filteredConsents = useMemo(
    () => consents.filter((c) => c.status === activeTab),
    [consents, activeTab]
  );

  const confirmRevoke = async () => {
    if (!consentToRevoke) return;
    setRevokingId(consentToRevoke.id);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await api.revokeConsent(consentToRevoke.id);
      if (res.consent?.recipient_deletion_status === 'confirmed') {
        setSuccessMsg(
          'Consent revoked and recipient acknowledged complete deletion of stored identity data and documents.'
        );
      } else {
        setSuccessMsg(
          'Consent revoked. Subsequent platform-mediated data retrieval attempts are blocked immediately.'
        );
      }
      setConsentToRevoke(null);
      setActiveTab('revoked');
      await fetchConsents();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to revoke consent');
    } finally {
      setRevokingId(null);
    }
  };

  const handleRetryDeletion = async (consentId: string) => {
    setRetryingId(consentId);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await api.retryConsentDeletion(consentId);
      if (res.consent?.recipient_deletion_status === 'confirmed') {
        setSuccessMsg(
          'Recipient acknowledged successful deletion of all identity data and documents.'
        );
      } else {
        setErrorMsg('Recipient deletion notification could not be confirmed. You may retry again.');
      }
      await fetchConsents();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to retry deletion notification');
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#252823] tracking-tight">
          Consents
        </h1>
        <p className="text-xs sm:text-sm text-[#5A5E55] mt-1">
          Manage which organizations can access your data. Revoking access takes effect immediately.
        </p>
      </div>

      {successMsg && (
        <FeedbackBanner type="success" message={successMsg} onDismiss={() => setSuccessMsg(null)} />
      )}
      {errorMsg && (
        <FeedbackBanner type="error" message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      {/* Filter Tabs */}
      <div className="border-b border-[#E2DDD0] flex items-center gap-6">
        {(['active', 'revoked', 'expired'] as ConsentTab[]).map((tab) => {
          const isCurrent = activeTab === tab;
          const label = tab.charAt(0).toUpperCase() + tab.slice(1);
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`pb-3 text-xs sm:text-[13px] font-medium border-b-2 transition-colors cursor-pointer ${
                isCurrent
                  ? 'border-[#1E3A2E] text-[#252823] font-semibold'
                  : 'border-transparent text-[#5A5E55] hover:text-[#252823]'
              }`}
            >
              {label} ({counts[tab]})
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingState label="Loading consent records..." />
      ) : consents.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="w-5 h-5" />}
          title="No Consent Grants Issued Yet"
          description="When a third-party organization requests verification data and you approve it, active permissions appear here."
          action={
            <Link
              to="/app/applications"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E3A2E] hover:bg-[#162C22] text-[#FFFDF7] text-xs font-medium"
            >
              <span>Browse Application Catalogue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />
      ) : filteredConsents.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="w-5 h-5" />}
          title={`No ${activeTab} consents`}
          description={`You do not have any ${activeTab} consent grants at the moment.`}
        />
      ) : (
        <div className="space-y-4">
          {filteredConsents.map((c) => {
            const isActive = c.status === 'active';
            const isRevoked = c.status === 'revoked';

            return (
              <div
                key={c.id}
                className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-5 sm:p-6 shadow-card transition-all"
              >
                {/* Top Summary Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#F3EEDB] border border-[#E2DDD0] text-[#1E3A2E] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 stroke-[1.75]" />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-[15px] font-semibold text-[#252823]">
                        {c.application?.recipient_label || c.recipient_id}
                      </h2>
                      <p className="text-xs text-[#5A5E55] mt-0.5">
                        Access to: Profile ({c.granted_fields.length} fields) · Documents (
                        {c.granted_document_ids.length})
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <StatusBadge
                        tone={isActive ? 'forest' : isRevoked ? 'rose' : 'amber'}
                      >
                        {isActive && <CheckCircle2 className="w-3 h-3" />}
                        {isRevoked && <Ban className="w-3 h-3" />}
                        <span className="capitalize">{c.status}</span>
                      </StatusBadge>
                      <div className="text-[11px] text-[#868A80] mt-1">
                        Granted on{' '}
                        {new Date(c.granted_at).toLocaleDateString(undefined, {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>

                    {isActive && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => setConsentToRevoke(c)}
                        disabled={revokingId === c.id}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>{revokingId === c.id ? 'Revoking...' : 'Revoke'}</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Purpose */}
                <div className="mt-3 pt-3 border-t border-[#ECE7DA] text-xs text-[#5A5E55]">
                  <span className="font-semibold text-[#252823]">Purpose:</span> {c.purpose}
                </div>

                {/* Recipient Sovereign Deletion Status Banner (when revoked) */}
                {isRevoked && (
                  <div className="mt-3.5 p-3.5 rounded-xl border border-[#E2DDD0] bg-[#FAF5E4]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2.5">
                      {c.recipient_deletion_status === 'confirmed' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#1E3A2E] shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold text-[#1E3A2E] flex items-center gap-2">
                              <span>Recipient Confirmed Data Deletion</span>
                              <StatusBadge tone="forest">Verified</StatusBadge>
                            </div>
                            <span className="text-[#5A5E55] text-[11px] block mt-0.5">
                              All imported identity attributes and storage documents purged by
                              recipient backend
                              {c.deletion_confirmed_at &&
                                ` on ${new Date(c.deletion_confirmed_at).toLocaleTimeString()}`}
                              .
                            </span>
                          </div>
                        </>
                      ) : c.recipient_deletion_status === 'pending' ? (
                        <>
                          <Clock className="w-4 h-4 text-[#8A5A12] shrink-0 mt-0.5 animate-spin" />
                          <div>
                            <div className="font-semibold text-[#8A5A12]">
                              Recipient Deletion Notification In Progress...
                            </div>
                            <span className="text-[#5A5E55] text-[11px] block mt-0.5">
                              Vault access blocked immediately. HMAC revocation webhook dispatch
                              pending (Attempt {c.deletion_attempts || 1}).
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-4 h-4 text-[#9B2C2C] shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold text-[#9B2C2C] flex items-center gap-2">
                              <span>Recipient Deletion Unconfirmed</span>
                              <StatusBadge tone="rose">Attention</StatusBadge>
                            </div>
                            <span className="text-[#5A5E55] text-[11px] block mt-0.5">
                              {c.deletion_last_error ||
                                'Recipient webhook did not acknowledge deletion.'}{' '}
                              Vault access remains blocked.
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    {c.recipient_deletion_status !== 'confirmed' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleRetryDeletion(c.id)}
                        disabled={retryingId === c.id}
                        className="shrink-0"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${retryingId === c.id ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {retryingId === c.id ? 'Retrying...' : 'Retry Deletion Notification'}
                        </span>
                      </Button>
                    )}
                  </div>
                )}

                {/* Scopes & Metadata */}
                <div className="mt-3.5 pt-3.5 border-t border-[#ECE7DA] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold text-[#5A5E55] uppercase tracking-wider block mb-1.5">
                      Granted Attributes ({c.granted_fields.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {c.granted_fields.map((f) => (
                        <span
                          key={f}
                          className="px-2 py-0.5 bg-[#F3EEDB] text-[#252823] rounded-md text-[11px] font-medium"
                        >
                          {f.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-semibold text-[#5A5E55] uppercase tracking-wider block mb-1.5">
                      Granted Documents ({c.granted_document_ids.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {c.granted_document_ids.length === 0 ? (
                        <span className="text-[11px] text-[#868A80]">None</span>
                      ) : (
                        c.granted_document_ids.map((docId) => (
                          <span
                            key={docId}
                            className="px-2 py-0.5 bg-[#EAF0EC] text-[#1E3A2E] rounded-md text-[11px] font-medium font-mono"
                          >
                            Doc {docId.slice(0, 8)}...
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Timestamps */}
                <div className="mt-3.5 pt-3 border-t border-[#ECE7DA] flex flex-wrap items-center justify-between text-[11px] text-[#868A80] gap-2">
                  <div className="flex flex-wrap items-center gap-4">
                    {c.expires_at && (
                      <span>Expires: {new Date(c.expires_at).toLocaleString()}</span>
                    )}
                    {c.revoked_at && (
                      <span className="text-[#9B2C2C]">
                        Revoked: {new Date(c.revoked_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px]">Consent ID: {c.id}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Revoke Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(consentToRevoke)}
        onClose={() => setConsentToRevoke(null)}
        onConfirm={confirmRevoke}
        loading={Boolean(revokingId)}
        title="Revoke Organization Access"
        description={`Are you sure you want to revoke consent for '${
          consentToRevoke?.application?.recipient_label || consentToRevoke?.recipient_id
        }'? This will immediately block future API access and trigger a signed deletion request to the recipient.`}
        confirmLabel="Revoke Access"
      />
    </div>
  );
};
