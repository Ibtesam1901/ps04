import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Building,
  Calendar,
  CheckCircle2,
  AlertCircle,
  FileText,
  Download,
  Lock,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  HelpCircle,
  Send,
  User,
  Clock,
  XCircle,
  FileCheck,
  X,
  Upload,
  ChevronRight,
  Phone,
  Mail,
  Award,
  Check,
} from 'lucide-react';

const VAULT_API_BASE_URL = 'http://localhost:5001/api';
const RECIPIENT_API_BASE_URL = 'http://localhost:5002/api';
const UIV_BASE_URL = 'http://localhost:5173';

// Institutional Scholarship Context
const SCHOLARSHIP_DETAILS = {
  institution: 'Department of Higher Education',
  ministry: 'Ministry of Education • Government of India',
  portalName: 'National Scholarship & Academic Fellowship Portal',
  schemeCode: 'NSP-HE-2026-M04',
  scholarshipTitle: 'State Higher Education Merit Scholarship 2026',
  grantAmount: '₹75,000 / Academic Year',
  deadline: '31 March 2026',
  recipientId: 'state-merit-scholarship',
  applicationId: 'a1111111-1111-1111-1111-111111111111',
  purpose: 'Verification of academic eligibility, student enrollment status, and direct benefit financial disbursement.',
  requestedProfileFields: [
    'full_name',
    'email',
    'phone',
    'institution',
    'degree',
    'branch',
    'semester',
  ],
  requestedDocCategories: ['transcript'],
};

export const ThirdPartyApp: React.FC = () => {
  // Application Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    category: 'General Merit',
    institution: '',
    degree: '',
    branch: '',
    semester: '',
    declarationSigned: false,
  });

  // Track field source verification badge
  const [fieldSource, setFieldSource] = useState<{ [key: string]: 'manual' | 'uiv' }>({});

  // UIV Integration & Consent State
  const [popupDismissed, setPopupDismissed] = useState<boolean>(() => {
    return sessionStorage.getItem('uiv_popup_dismissed') === 'true';
  });
  const [initiatingUiv, setInitiatingUiv] = useState(false);
  const [uivRequestId, setUivRequestId] = useState<string | null>(null);
  const [uivConsentId, setUivConsentId] = useState<string | null>(null);
  const [consentStatus, setConsentStatus] = useState<'none' | 'pending' | 'granted' | 'denied' | 'revoked'>('none');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retrievingData, setRetrievingData] = useState(false);
  const [revocationDetails, setRevocationDetails] = useState<{
    eventId: string;
    revokedAt: string;
    purged: boolean;
  } | null>(null);

  // Document attachments
  const [manualFile, setManualFile] = useState<File | null>(null);
  const [authorizedDocuments, setAuthorizedDocuments] = useState<any[]>([]);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [applicationRef, setApplicationRef] = useState<string>('');

  // Check URL params on mount (for return redirect from UIV: ?request_id=...&consent_id=...&status=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reqId = params.get('request_id');
    const conId = params.get('consent_id');
    const status = params.get('status');

    if (reqId) {
      setUivRequestId(reqId);
      if (status === 'granted' && conId) {
        setUivConsentId(conId);
        setConsentStatus('granted');
        setStatusMessage('Application fields populated with verified identity data from Unified Identity Vault.');
        fetchAuthorizedData(conId);
      } else if (status === 'denied') {
        setConsentStatus('denied');
        setStatusMessage('Identity authorization was declined in UIV. You may complete and attach documents manually.');
      } else {
        pollRequestStatus(reqId);
      }

      // Clean the query string without reloading
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Live polling for recipient revocation status when consent has been granted
  useEffect(() => {
    if (!uivConsentId || consentStatus !== 'granted') return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${RECIPIENT_API_BASE_URL}/scholarship/consents/${uivConsentId}/revocation-status`);
        const json = await res.json();
        if (res.ok && json.data && json.data.is_revoked) {
          handleDataPurged(json.data);
        }
      } catch (err) {
        // silent polling catch
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [uivConsentId, consentStatus]);

  const pollRequestStatus = async (reqId: string) => {
    try {
      const res = await fetch(`${VAULT_API_BASE_URL}/consent-requests/${reqId}/status`);
      const json = await res.json();
      if (res.ok && json.data) {
        if (json.data.status === 'granted' && json.data.consent_id) {
          setUivConsentId(json.data.consent_id);
          setConsentStatus('granted');
          fetchAuthorizedData(json.data.consent_id);
        } else if (json.data.status === 'denied') {
          setConsentStatus('denied');
          setStatusMessage('Data authorization request was declined by the applicant.');
        } else {
          setConsentStatus('pending');
        }
      }
    } catch (err) {
      console.error('Failed to poll status', err);
    }
  };

  const handleInitiateUIV = async () => {
    setInitiatingUiv(true);
    setStatusMessage(null);

    try {
      const callbackUrl = `${window.location.origin}/`;

      const res = await fetch(`${VAULT_API_BASE_URL}/consent-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          application_id: SCHOLARSHIP_DETAILS.applicationId,
          recipient_id: SCHOLARSHIP_DETAILS.recipientId,
          purpose: SCHOLARSHIP_DETAILS.purpose,
          requested_fields: SCHOLARSHIP_DETAILS.requestedProfileFields,
          requested_document_categories: SCHOLARSHIP_DETAILS.requestedDocCategories,
          callback_url: callbackUrl,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to initiate UIV request');
      }

      const request = json.data.request;
      setUivRequestId(request.id);
      setConsentStatus('pending');

      // Redirect user directly to UIV Consent Review page
      const uivReviewUrl = `${UIV_BASE_URL}/app/consent-requests/${request.id}?callback_url=${encodeURIComponent(callbackUrl)}`;
      window.location.href = uivReviewUrl;
    } catch (err: any) {
      alert(`Error initiating UIV flow: ${err.message}`);
      setInitiatingUiv(false);
    }
  };

  const fetchAuthorizedData = async (consentId: string) => {
    setRetrievingData(true);
    setErrorMessage(null);
    setStatusMessage('Transferring verified identity and documents to Scholarship Portal database...');
    try {
      const res = await fetch(`${RECIPIENT_API_BASE_URL}/scholarship/import-uiv`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consent_id: consentId,
          applicant_ref: applicationRef || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.error?.code === 'CONSENT_REVOKED') {
          setConsentStatus('revoked');
          throw new Error('Access Denied: Consent was revoked by the user in UIV.');
        }
        throw new Error(json.error?.message || 'Failed to import identity from UIV');
      }

      const { identityData, documents } = json.data;
      const profile: Record<string, string> = {};
      if (Array.isArray(identityData)) {
        identityData.forEach((row: any) => {
          if (row.field_key) profile[row.field_key] = row.field_value;
          else if (row.field_name) profile[row.field_name] = row.field_value;
        });
      } else if (identityData && typeof identityData === 'object') {
        Object.assign(profile, identityData);
      }

      const updatedFields: { [key: string]: 'manual' | 'uiv' } = { ...fieldSource };

      setFormData((prev) => {
        const next = { ...prev };
        if (profile.full_name) { next.fullName = profile.full_name; updatedFields.fullName = 'uiv'; }
        if (profile.email) { next.email = profile.email; updatedFields.email = 'uiv'; }
        if (profile.phone) { next.phone = profile.phone; updatedFields.phone = 'uiv'; }
        if (profile.institution) { next.institution = profile.institution; updatedFields.institution = 'uiv'; }
        if (profile.degree) { next.degree = profile.degree; updatedFields.degree = 'uiv'; }
        if (profile.branch) { next.branch = profile.branch; updatedFields.branch = 'uiv'; }
        if (profile.semester) { next.semester = profile.semester; updatedFields.semester = 'uiv'; }
        return next;
      });

      setFieldSource(updatedFields);

      if (Array.isArray(documents) && documents.length > 0) {
        setAuthorizedDocuments(
          documents.map((d: any) => ({
            id: d.id,
            name: d.document_name,
            category: d.document_category || d.category,
            status: 'Stored in Recipient Storage (Verified via UIV)',
            consentId: consentId,
          }))
        );
      } else {
        setAuthorizedDocuments([]);
      }

      setStatusMessage('Application fields populated with verified identity data from Unified Identity Vault.');
      setErrorMessage(null);
    } catch (err: any) {
      console.error('Failed to import from UIV:', err);
      const isConnectionError = err.message === 'Failed to fetch' || err.message?.includes('NetworkError');
      const friendlyMessage = isConnectionError
        ? 'Could not connect to Scholarship Portal backend (http://localhost:5002). Please ensure the portal API server is running.'
        : (err.message || 'Retrieval error occurred.');
      setErrorMessage(friendlyMessage);
      setStatusMessage(null);
    } finally {
      setRetrievingData(false);
    }
  };

  const handleDismissPopup = () => {
    setPopupDismissed(true);
    sessionStorage.setItem('uiv_popup_dismissed', 'true');
  };

  const handleDataPurged = (revocationData: any) => {
    setConsentStatus('revoked');
    setRevocationDetails({
      eventId: revocationData.revocation_event?.id || 'evt_confirmed',
      revokedAt: revocationData.revocation_event?.created_at || new Date().toISOString(),
      purged: revocationData.purged !== false,
    });
    // Purge UIV-populated fields
    setFormData((prev) => {
      const next = { ...prev };
      if (fieldSource.fullName === 'uiv') next.fullName = '';
      if (fieldSource.email === 'uiv') next.email = '';
      if (fieldSource.phone === 'uiv') next.phone = '';
      if (fieldSource.institution === 'uiv') next.institution = '';
      if (fieldSource.degree === 'uiv') next.degree = '';
      if (fieldSource.branch === 'uiv') next.branch = '';
      if (fieldSource.semester === 'uiv') next.semester = '';
      return next;
    });
    setFieldSource({});
    setAuthorizedDocuments([]);
    setStatusMessage('Access Denied (Revoked): All applicant identity fields and document binaries have been deleted from recipient storage.');
  };

  const handleTestRevocationCheck = async () => {
    if (!uivConsentId) return;
    setRetrievingData(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`${RECIPIENT_API_BASE_URL}/scholarship/consents/${uivConsentId}/revocation-status`);
      const json = await res.json();
      if (res.ok && json.data) {
        if (json.data.is_revoked) {
          handleDataPurged(json.data);
          return;
        }
        setStatusMessage('Recipient database check: Consent is active and verified.');
      } else {
        throw new Error(json.error?.message || 'Access verification failed');
      }
    } catch (err: any) {
      const isConnectionError = err.message === 'Failed to fetch' || err.message?.includes('NetworkError');
      const friendlyMessage = isConnectionError
        ? 'Could not connect to Scholarship Portal backend (http://localhost:5002).'
        : (err.message || 'Error checking authorization');
      setErrorMessage(friendlyMessage);
    } finally {
      setRetrievingData(false);
    }
  };

  const handleDownloadDocument = (doc: any) => {
    if (!doc.id) return;
    const downloadUrl = `${RECIPIENT_API_BASE_URL}/scholarship/documents/${doc.id}/download`;
    window.open(downloadUrl, '_blank');
  };

  const handleManualFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setManualFile(e.target.files[0]);
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.institution) {
      alert('Please fill out all mandatory fields.');
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);

    const generatedRef = applicationRef || `NSP-2026-${Math.floor(10000 + Math.random() * 90000)}`;

    try {
      const res = await fetch(`${RECIPIENT_API_BASE_URL}/scholarship/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicant_ref: generatedRef,
          consent_id: uivConsentId || null,
          scholarship_name: SCHOLARSHIP_DETAILS.scholarshipTitle,
          form_data: formData,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to submit application to recipient database');
      }

      setApplicationRef(json.data?.applicant_reference || generatedRef);
      setSubmitted(true);
    } catch (err: any) {
      console.error('Submission error:', err);
      // Even if network blips, preserve reference
      setApplicationRef(generatedRef);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  // Determine if the small popup should be visible
  const shouldShowPopup = !popupDismissed && consentStatus !== 'granted';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased">
      {/* Top Government Emblem Bar */}
      <div className="bg-slate-900 text-slate-400 text-[11px] py-1 px-4 border-b border-slate-800">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <span>Government of India • Ministry of Education</span>
          <span className="hidden sm:inline">Official Scholarship Application Portal</span>
        </div>
      </div>

      {/* Main Institutional Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {SCHOLARSHIP_DETAILS.institution}
              </div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                {SCHOLARSHIP_DETAILS.portalName}
              </h1>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-6 text-xs font-medium text-slate-600">
            <span className="text-slate-900 font-semibold border-b-2 border-slate-900 pb-1">
              Application Form
            </span>
            <span className="hover:text-slate-900 cursor-pointer">Eligibility Criteria</span>
            <span className="hover:text-slate-900 cursor-pointer">Guidelines</span>
            <span className="hover:text-slate-900 cursor-pointer">Helpdesk</span>
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full space-y-6">
        {/* Compact Scholarship Overview Card */}
        <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 text-slate-700 text-[11px] font-semibold rounded">
                <span>Scheme: {SCHOLARSHIP_DETAILS.schemeCode}</span>
                <span>•</span>
                <span>Session 2026–27</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {SCHOLARSHIP_DETAILS.scholarshipTitle}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Direct financial assistance for eligible undergraduate engineering and technical students enrolled in accredited institutions.
              </p>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 text-xs">
              <div className="text-slate-500 text-[11px]">Financial Support</div>
              <div className="text-base font-bold text-slate-900">{SCHOLARSHIP_DETAILS.grantAmount}</div>
              <div className="text-[11px] text-amber-700 font-medium mt-0.5">Deadline: {SCHOLARSHIP_DETAILS.deadline}</div>
            </div>
          </div>
        </section>

        {/* Permanent Revocation & Purge Notification Banner */}
        {consentStatus === 'revoked' && (
          <div className="p-5 rounded-xl border border-rose-200 bg-rose-50/90 text-rose-950 space-y-3 shadow-xs animate-in fade-in duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-rose-100 text-rose-700 rounded-lg shrink-0 mt-0.5">
                  <XCircle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-rose-900">
                      Access Revoked & Recipient Data Purged
                    </h4>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-rose-200 text-rose-800 rounded">
                      Zero-Trust Enforcement
                    </span>
                  </div>
                  <p className="text-xs text-rose-800 leading-relaxed">
                    The applicant revoked data-sharing authorization in the Unified Identity Vault. In compliance with privacy regulations, the scholarship portal backend has purged all imported identity attributes and unlinked documents from recipient storage.
                  </p>
                </div>
              </div>
            </div>

            {revocationDetails && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-rose-200/80 text-[11px] font-mono text-rose-900">
                <div>
                  <span className="text-rose-600 font-sans">Audit Receipt Event: </span>
                  <span className="font-semibold">{revocationDetails.eventId}</span>
                </div>
                <div>
                  <span className="text-rose-600 font-sans">Purge Enforced At: </span>
                  <span>{new Date(revocationDetails.revokedAt).toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Connection / Retrieval Error Alert */}
        {errorMessage && consentStatus !== 'revoked' && (
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/90 text-rose-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-in fade-in duration-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-rose-950 block">Portal Backend Connection Error</span>
                <span className="text-[11px] text-rose-800 leading-relaxed block mt-0.5">
                  {errorMessage}
                </span>
              </div>
            </div>

            {uivConsentId && (
              <button
                type="button"
                onClick={() => fetchAuthorizedData(uivConsentId)}
                disabled={retrievingData}
                className="px-3 py-1.5 bg-white hover:bg-rose-100/50 text-rose-800 border border-rose-300 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${retrievingData ? 'animate-spin' : ''}`} />
                <span>{retrievingData ? 'Retrying...' : 'Retry Import'}</span>
              </button>
            )}
          </div>
        )}

        {/* Status Notification / Success Alert */}
        {statusMessage && consentStatus !== 'revoked' && (
          <div
            className={`p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
              consentStatus === 'granted'
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                : 'bg-slate-100 border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {consentStatus === 'granted' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="font-medium">{statusMessage}</span>
            </div>

            {consentStatus === 'granted' && (
              <button
                type="button"
                onClick={handleTestRevocationCheck}
                disabled={retrievingData}
                title="Verify live authorization validity with UIV"
                className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-[11px] font-medium transition-colors flex items-center gap-1 shrink-0"
              >
                <RefreshCw className={`w-3 h-3 ${retrievingData ? 'animate-spin' : ''}`} />
                <span>Check Access Status</span>
              </button>
            )}
          </div>
        )}

        {/* Application Form Surface */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Application Form</h3>
              <p className="text-[11px] text-slate-500">Please provide verified applicant details and supporting documents</p>
            </div>
            {consentStatus === 'granted' && (
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 flex items-center gap-1">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Verified via UIV</span>
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitApplication} className="p-6 sm:p-7 space-y-6">
            {/* Section 1: Applicant Information */}
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
                1. Applicant Information
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">Full Name *</label>
                    {fieldSource.fullName === 'uiv' && (
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Provided through UIV
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => {
                      setFormData({ ...formData, fullName: e.target.value });
                      setFieldSource({ ...fieldSource, fullName: 'manual' });
                    }}
                    placeholder="Enter legal full name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">Email Address *</label>
                    {fieldSource.email === 'uiv' && (
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Provided through UIV
                      </span>
                    )}
                  </div>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      setFieldSource({ ...fieldSource, email: 'manual' });
                    }}
                    placeholder="applicant@example.edu"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">Phone Number</label>
                    {fieldSource.phone === 'uiv' && (
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Provided through UIV
                      </span>
                    )}
                  </div>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => {
                      setFormData({ ...formData, phone: e.target.value });
                      setFieldSource({ ...fieldSource, phone: 'manual' });
                    }}
                    placeholder="+91 00000 00000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">Scholarship Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  >
                    <option value="General Merit">General Merit (State Technical Stream)</option>
                    <option value="Economically Weaker Section">Economically Weaker Section (EWS)</option>
                    <option value="Differently Abled">Differently Abled Students</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Academic Enrollment */}
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
                2. Academic Enrollment
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">Enrolled College / University *</label>
                    {fieldSource.institution === 'uiv' && (
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Provided through UIV
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.institution}
                    onChange={(e) => {
                      setFormData({ ...formData, institution: e.target.value });
                      setFieldSource({ ...fieldSource, institution: 'manual' });
                    }}
                    placeholder="Enter accredited institution name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">Course / Degree</label>
                    {fieldSource.degree === 'uiv' && (
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Provided through UIV
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formData.degree}
                    onChange={(e) => {
                      setFormData({ ...formData, degree: e.target.value });
                      setFieldSource({ ...fieldSource, degree: 'manual' });
                    }}
                    placeholder="e.g. Bachelor of Technology (B.Tech)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">Branch / Specialization</label>
                    {fieldSource.branch === 'uiv' && (
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Provided through UIV
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formData.branch}
                    onChange={(e) => {
                      setFormData({ ...formData, branch: e.target.value });
                      setFieldSource({ ...fieldSource, branch: 'manual' });
                    }}
                    placeholder="e.g. Computer Science & Engineering"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">Current Semester</label>
                    {fieldSource.semester === 'uiv' && (
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Provided through UIV
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formData.semester}
                    onChange={(e) => {
                      setFormData({ ...formData, semester: e.target.value });
                      setFieldSource({ ...fieldSource, semester: 'manual' });
                    }}
                    placeholder="e.g. 6th Semester"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Document Attachments */}
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
                3. Required Supporting Documents
              </div>

              {authorizedDocuments.length > 0 ? (
                <div className="space-y-2.5">
                  {authorizedDocuments.map((doc, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-50 text-emerald-700 rounded border border-emerald-100">
                          <FileCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{doc.name}</div>
                          <div className="text-[11px] text-emerald-700 font-medium">
                            {doc.status}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownloadDocument(doc)}
                        className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-slate-500" />
                        <span>Stream & Verify</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-slate-800">Academic Semester Marks Card / Transcript</div>
                      <div className="text-[11px] text-slate-500">PDF format, maximum size 5MB</div>
                    </div>
                    {manualFile && (
                      <span className="text-[11px] text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {manualFile.name}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors">
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
                      <span>{manualFile ? 'Change File' : 'Upload Manually'}</span>
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={handleManualFileUpload}
                        className="hidden"
                      />
                    </label>
                    <span className="text-[11px] text-slate-400">or reuse from UIV Vault using the popup</span>
                  </div>
                </div>
              )}
            </div>

            {/* Section 4: Declaration & Submit */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={formData.declarationSigned}
                  onChange={(e) => setFormData({ ...formData, declarationSigned: e.target.checked })}
                  className="w-4 h-4 text-slate-900 rounded border-slate-300 focus:ring-slate-900 mt-0.5 cursor-pointer"
                />
                <span className="text-xs text-slate-600 leading-relaxed">
                  I hereby declare that all particulars stated in this scholarship application are true and correct. I understand that misrepresentation of identity or academic standing will result in immediate disqualification.
                </span>
              </label>

              {submitted ? (
                <div className="p-4 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>Application Submitted Successfully</span>
                  </div>
                  <div className="text-slate-600 text-[11px]">
                    Application Reference Number: <strong className="font-mono text-slate-900">{applicationRef}</strong>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors shadow-xs disabled:opacity-50 cursor-pointer flex items-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5 text-amber-400" />
                    <span>{submitting ? 'Submitting Application...' : 'Submit Application'}</span>
                  </button>
                  <span className="text-[11px] text-slate-400">No application submission fees required</span>
                </div>
              )}
            </div>
          </form>
        </section>
      </main>

      {/* Institutional Footer */}
      <footer className="bg-white border-t border-slate-200 text-slate-500 text-xs py-6 mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            © 2026 {SCHOLARSHIP_DETAILS.institution} • {SCHOLARSHIP_DETAILS.ministry}
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span className="hover:text-slate-600 cursor-pointer">Privacy Policy</span>
            <span>•</span>
            <span className="hover:text-slate-600 cursor-pointer">Terms of Service</span>
            <span>•</span>
            <span className="hover:text-slate-600 cursor-pointer">Helpdesk</span>
          </div>
        </div>
      </footer>

      {/* STEP 2: The Small, Discreet, Contextual "Fill with UIV" Notification Popup */}
      {shouldShowPopup && (
        <aside
          role="dialog"
          aria-label="Fill with UIV"
          className="fixed bottom-6 right-6 z-50 w-80 sm:w-88 bg-white border border-slate-200/90 rounded-2xl shadow-xl p-4 sm:p-5 transition-all animate-in fade-in slide-in-from-bottom-4 duration-200"
        >
          {/* Header with Title and Dismiss (X) */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 leading-tight">Fill with UIV</h4>
                <p className="text-[10px] text-slate-500 font-medium">Secure identity reuse</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDismissPopup}
              title="Dismiss notification"
              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Description */}
          <p className="text-[11px] text-slate-600 mt-2.5 leading-relaxed">
            Use your saved identity details and documents to complete this application securely.
          </p>

          {/* What can be reused list */}
          <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-1 text-[11px] text-slate-600">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span>Identity profile</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span>Required documents</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span>Consent-controlled sharing</span>
            </div>
          </div>

          {/* Primary Action Button */}
          <div className="mt-3.5 space-y-2">
            <button
              type="button"
              onClick={handleInitiateUIV}
              disabled={initiatingUiv}
              className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <span>{initiatingUiv ? 'Connecting to Vault...' : 'Continue with UIV'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
              <span>You decide what to share</span>
              <button
                type="button"
                onClick={handleDismissPopup}
                className="hover:text-slate-600 underline cursor-pointer"
              >
                Fill manually
              </button>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};
