import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { ConsentRequest, VaultDocument, PROFILE_FIELD_LABELS } from '@unified-vault/shared';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowLeft,
  XCircle,
  ExternalLink,
  Info,
  Calendar,
  FileText,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { LoadingState } from '../../components/ui/StateViews';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export const ConsentReviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState<ConsentRequest | null>(null);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [expiryHours, setExpiryHours] = useState<string>('24');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [denyConfirmOpen, setDenyConfirmOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [declarationAccepted, setDeclarationAccepted] = useState(true);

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
        setDocuments(docsRes.documents || []);
        setSelectedFields(new Set(reqRes.request.requested_fields));

        const matchingDocIds = new Set<string>();
        reqRes.request.requested_document_categories.forEach((cat) => {
          const match = (docsRes.documents || []).find((d) => d.category === cat);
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

  const getEffectiveCallbackUrl = () => queryCallbackUrl || request?.callback_url || null;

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

  const confirmDeny = async () => {
    if (!id || !request) return;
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
      setDenyConfirmOpen(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading formal consent letter..." />;
  }

  if (!request) {
    return (
      <Card padding="lg" className="max-w-lg mx-auto mt-10 text-center space-y-4">
        <AlertCircle className="w-9 h-9 text-[#9B2C2C] mx-auto" />
        <h2 className="font-serif text-lg font-medium text-[#252823]">
          Consent Request Not Found
        </h2>
        <p className="text-xs text-[#5A5E55] leading-relaxed">
          The requested authorization record does not exist or has already been completed.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          {queryCallbackUrl && (
            <a
              href={queryCallbackUrl}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1E3A2E] text-[#FFFDF7] rounded-full text-xs font-medium"
            >
              <span>Return to Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <Link
            to="/app/consents"
            className="px-4 py-2 bg-[#E8E4D8] text-[#252823] rounded-full text-xs font-medium"
          >
            Return to Consents
          </Link>
        </div>
      </Card>
    );
  }

  const callbackUrl = getEffectiveCallbackUrl();

  if (request.status !== 'pending') {
    return (
      <Card padding="lg" className="max-w-lg mx-auto mt-10 text-center space-y-4">
        <CheckCircle2 className="w-9 h-9 text-[#1E3A2E] mx-auto" />
        <h2 className="font-serif text-lg font-medium text-[#252823]">
          Authorization Already {request.status === 'granted' ? 'Approved' : 'Completed'}
        </h2>
        <p className="text-xs text-[#5A5E55] leading-relaxed">
          This consent request has already been {request.status}. You can review active permissions
          or revoke access at any time from your Consents page.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          {callbackUrl && (
            <a
              href={callbackUrl}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1E3A2E] text-[#FFFDF7] rounded-full text-xs font-medium"
            >
              <span>Return to Requesting Service</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <Link
            to="/app/consents"
            className="px-4 py-2 bg-[#E8E4D8] text-[#252823] rounded-full text-xs font-medium"
          >
            Manage Consents
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <Link
          to="/app/consents"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5E55] hover:text-[#252823] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Consents</span>
        </Link>
        {callbackUrl && (
          <StatusBadge tone="stone">
            <Building2 className="w-3 h-3" />
            <span>Third-Party Verification Request</span>
          </StatusBadge>
        )}
      </div>

      {/* Formal Header */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center gap-2 text-[#1E3A2E] font-semibold text-[11px] uppercase tracking-[0.18em]">
          <ShieldCheck className="w-4 h-4" />
          <span>Granular Authorization Protocol</span>
        </div>

        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#252823]">
            Formal Consent &amp; Scope Review
          </h1>
          <p className="text-xs sm:text-sm text-[#5A5E55] mt-1.5 leading-relaxed">
            An external requesting organization has requested platform-mediated access to your
            identity attributes and vault documents. Deselect any attributes you wish to withhold.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#ECE7DA] text-xs">
          <div className="p-3 bg-[#FAF5E4] rounded-xl border border-[#E2DDD0]">
            <span className="text-[10px] uppercase font-semibold text-[#868A80] block tracking-wider">
              Request ID
            </span>
            <span className="font-mono font-medium text-[#252823] text-[11px] truncate block mt-0.5">
              {request.id}
            </span>
          </div>
          <div className="p-3 bg-[#FAF5E4] rounded-xl border border-[#E2DDD0]">
            <span className="text-[10px] uppercase font-semibold text-[#868A80] block tracking-wider">
              Requested On
            </span>
            <span className="font-medium text-[#252823] text-[11px] flex items-center gap-1 mt-0.5">
              <Calendar className="w-3 h-3 text-[#5A5E55]" />
              {new Date(request.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
            </span>
          </div>
          <div className="p-3 bg-[#FAF5E4] rounded-xl border border-[#E2DDD0]">
            <span className="text-[10px] uppercase font-semibold text-[#868A80] block tracking-wider">
              Origin Institution
            </span>
            <span className="font-semibold text-[#1E3A2E] text-[11px] truncate block mt-0.5">
              {request.application?.recipient_label || request.recipient_id}
            </span>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <FeedbackBanner type="error" message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      {/* Requesting Organization */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-[#EAF0EC] text-[#1E3A2E] rounded-xl shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="flex-1 space-y-2">
            <div>
              <div className="text-[10px] font-semibold text-[#868A80] uppercase tracking-widest">
                Authorized Recipient Entity
              </div>
              <h2 className="text-base font-semibold text-[#252823] mt-0.5">
                {request.application?.recipient_label || request.recipient_id}
              </h2>
              <div className="text-xs text-[#1E3A2E] font-medium mt-0.5">
                Application: {request.application?.name || 'Academic Credential Evaluation'}
              </div>
            </div>

            <div className="p-3.5 bg-[#FAF5E4] rounded-xl border border-[#E2DDD0] text-xs space-y-1">
              <span className="font-semibold text-[#252823] block text-[11px] uppercase tracking-wider">
                Stated Purpose:
              </span>
              <p className="text-[#5A5E55] leading-relaxed italic">&ldquo;{request.purpose}&rdquo;</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Requested Profile Attributes */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#ECE7DA] pb-3">
          <div>
            <h3 className="text-sm font-semibold text-[#252823]">
              1. Requested Identity Attributes
            </h3>
            <p className="text-[11px] text-[#5A5E55] mt-0.5">
              Unchecked fields remain strictly private.
            </p>
          </div>
          <StatusBadge tone="forest">
            {selectedFields.size} of {request.requested_fields.length} selected
          </StatusBadge>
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
                    ? 'bg-[#EAF0EC]/60 border-[#1E3A2E]/40 text-[#252823]'
                    : 'bg-[#FAF5E4]/50 border-[#E2DDD0] text-[#868A80]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleField(field)}
                    className="w-4 h-4 accent-[#1E3A2E] rounded cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-semibold block">{label}</span>
                    <span className="text-[10px] text-[#868A80] font-mono">{field}</span>
                  </div>
                </div>
                {isChecked ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1E3A2E] shrink-0" />
                ) : (
                  <span className="text-[10px] font-medium">Excluded</span>
                )}
              </label>
            );
          })}
        </div>
      </Card>

      {/* Requested Vault Documents */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#ECE7DA] pb-3">
          <div>
            <h3 className="text-sm font-semibold text-[#252823]">
              2. Requested Vault Documents
            </h3>
            <p className="text-[11px] text-[#5A5E55] mt-0.5">
              Select which verified documents may be streamed by the organization.
            </p>
          </div>
          <StatusBadge tone="forest">{selectedDocIds.size} selected</StatusBadge>
        </div>

        {request.requested_document_categories.length === 0 ? (
          <p className="text-xs text-[#868A80] italic p-3 bg-[#FAF5E4] rounded-xl">
            No documents requested for this application.
          </p>
        ) : (
          <div className="space-y-3">
            {request.requested_document_categories.map((cat) => {
              const matchingDocs = documents.filter((d) => d.category === cat);
              return (
                <div
                  key={cat}
                  className="p-4 bg-[#FAF5E4]/70 border border-[#E2DDD0] rounded-xl space-y-2.5"
                >
                  <div className="text-xs font-semibold text-[#252823] uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#5A5E55]" />
                    <span>Required Category: {cat.replace(/_/g, ' ')}</span>
                  </div>

                  {matchingDocs.length === 0 ? (
                    <div className="text-xs text-[#8A5A12] font-medium p-3 bg-[#FDF6E2] border border-[#EED9A7] rounded-lg flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>
                        No document matching &lsquo;{cat}&rsquo; exists in your Vault yet.
                      </span>
                    </div>
                  ) : (
                    matchingDocs.map((doc) => {
                      const isChecked = selectedDocIds.has(doc.id);
                      return (
                        <label
                          key={doc.id}
                          className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer bg-[#FFFDF7] transition-all ${
                            isChecked
                              ? 'border-[#1E3A2E] ring-1 ring-[#1E3A2E]/20'
                              : 'border-[#E2DDD0]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleDocument(doc.id)}
                              className="w-4 h-4 accent-[#1E3A2E] rounded cursor-pointer"
                            />
                            <div>
                              <div className="text-xs font-semibold text-[#252823]">
                                {doc.display_name}
                              </div>
                              <div className="text-[11px] text-[#868A80] font-mono mt-0.5">
                                {doc.original_filename} · {(doc.file_size / 1024).toFixed(1)} KB
                              </div>
                            </div>
                          </div>
                          {isChecked ? (
                            <StatusBadge tone="forest">Granted</StatusBadge>
                          ) : (
                            <span className="text-[10px] text-[#868A80] font-medium">Withheld</span>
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
      </Card>

      {/* Access Validity Period */}
      <Card padding="md" className="space-y-3">
        <h3 className="text-sm font-semibold text-[#252823] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#1E3A2E]" />
          <span>3. Access Validity Period</span>
        </h3>
        <p className="text-[11px] text-[#5A5E55]">
          After this duration elapses, third-party retrieval requests are automatically blocked.
        </p>
        <select
          value={expiryHours}
          onChange={(e) => setExpiryHours(e.target.value)}
          className="editorial-input sm:w-72"
        >
          <option value="1">Expire in 1 Hour (Single evaluation)</option>
          <option value="24">Expire in 24 Hours (Recommended)</option>
          <option value="168">Expire in 7 Days (Extended review)</option>
          <option value="never">No Automatic Expiry (Revoke manually)</option>
        </select>
      </Card>

      {/* Declaration */}
      <div className="bg-[#FDF6E2]/80 border border-[#EED9A7] rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#8A5A12] font-semibold text-xs">
          <Info className="w-4 h-4" />
          <span>Statutory Consent &amp; Privacy Declaration</span>
        </div>
        <p className="text-xs text-[#5A5E55] leading-relaxed">
          &ldquo;I authorize{' '}
          <strong className="font-semibold text-[#252823]">
            {request.application?.recipient_label || request.recipient_id}
          </strong>{' '}
          to access only the identity attributes and vault documents selected above for the stated
          application purpose (<em>{request.purpose}</em>). I understand that I may revoke access at
          any time via Identity Vault.&rdquo;
        </p>
        <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
          <input
            type="checkbox"
            checked={declarationAccepted}
            onChange={(e) => setDeclarationAccepted(e.target.checked)}
            className="w-4 h-4 accent-[#1E3A2E] rounded cursor-pointer"
          />
          <span className="text-xs font-semibold text-[#252823]">
            I confirm that I have reviewed the scope above and voluntarily grant this consent.
          </span>
        </label>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="danger"
          disabled={processing}
          onClick={() => setDenyConfirmOpen(true)}
        >
          <XCircle className="w-4 h-4" />
          <span>Deny Access Request</span>
        </Button>

        <Button
          type="button"
          pill
          size="lg"
          disabled={
            processing ||
            !declarationAccepted ||
            (selectedFields.size === 0 && selectedDocIds.size === 0)
          }
          onClick={handleGrant}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>
            {processing
              ? 'Processing Authorization...'
              : `Grant Selective Consent (${selectedFields.size} fields, ${selectedDocIds.size} docs)`}
          </span>
        </Button>
      </div>

      <ConfirmDialog
        open={denyConfirmOpen}
        onClose={() => setDenyConfirmOpen(false)}
        onConfirm={confirmDeny}
        loading={processing}
        title="Deny Access Request"
        description="Are you sure you want to deny this data request? No identity attributes or documents will be released."
        confirmLabel="Deny Request"
      />
    </div>
  );
};
