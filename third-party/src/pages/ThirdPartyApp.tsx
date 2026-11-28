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
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  HelpCircle,
  Send,
  User,
  Clock,
  XCircle,
  FileCheck,
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:5001/api';
const UIV_BASE_URL = 'http://localhost:5173';

// Organization & Scholarship Context
const PORTAL_METADATA = {
  institution: 'Department of Higher Education',
  portalName: 'National Scholarship & Academic Fellowship Portal',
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
    institution: '',
    degree: '',
    branch: '',
    semester: '',
    category: 'General Merit',
    declarationSigned: false,
  });

  // Track field source verification badge
  const [fieldSource, setFieldSource] = useState<{ [key: string]: 'manual' | 'uiv' }>({});

  // UIV Integration & Consent State
  const [showUivBanner, setShowUivBanner] = useState(true);
  const [initiatingUiv, setInitiatingUiv] = useState(false);
  const [uivRequestId, setUivRequestId] = useState<string | null>(null);
  const [uivConsentId, setUivConsentId] = useState<string | null>(null);
  const [consentStatus, setConsentStatus] = useState<'none' | 'pending' | 'granted' | 'denied' | 'revoked'>('none');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [retrievingData, setRetrievingData] = useState(false);

  // Retrieved Documents State
  const [authorizedDocuments, setAuthorizedDocuments] = useState<any[]>([]);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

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
        setStatusMessage('UIV Consent Granted! Fetching your verified attributes from the vault...');
        fetchAuthorizedData(conId);
      } else if (status === 'denied') {
        setConsentStatus('denied');
        setStatusMessage('Consent request was denied in UIV. No profile or documents were disclosed. You may fill manually.');
      } else {
        // Poll status from backend
        pollRequestStatus(reqId);
      }

      // Clean the query string without reloading
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const pollRequestStatus = async (reqId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/consent-requests/${reqId}/status`);
      const json = await res.json();
      if (res.ok && json.data) {
        if (json.data.status === 'granted' && json.data.consent_id) {
          setUivConsentId(json.data.consent_id);
          setConsentStatus('granted');
          fetchAuthorizedData(json.data.consent_id);
        } else if (json.data.status === 'denied') {
          setConsentStatus('denied');
          setStatusMessage('Data authorization request was denied by the applicant in UIV.');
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

      const res = await fetch(`${API_BASE_URL}/consent-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          application_id: PORTAL_METADATA.applicationId,
          recipient_id: PORTAL_METADATA.recipientId,
          purpose: PORTAL_METADATA.purpose,
          requested_fields: PORTAL_METADATA.requestedProfileFields,
          requested_document_categories: PORTAL_METADATA.requestedDocCategories,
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

      // Redirect user directly to UIV Consent Review page on Port 5173
      const uivReviewUrl = `${UIV_BASE_URL}/app/consent-requests/${request.id}?callback_url=${encodeURIComponent(callbackUrl)}`;
      window.location.href = uivReviewUrl;
    } catch (err: any) {
      alert(`Error initiating UIV flow: ${err.message}`);
      setInitiatingUiv(false);
    }
  };

  const fetchAuthorizedData = async (consentId: string) => {
    setRetrievingData(true);
    setStatusMessage(null);

    try {
      const res = await fetch(`${API_BASE_URL}/third-party/consents/${consentId}/profile`, {
        headers: {
          'x-recipient-id': PORTAL_METADATA.recipientId,
        },
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.error?.code === 'CONSENT_REVOKED') {
          setConsentStatus('revoked');
          throw new Error('Access Denied: Consent was revoked by the user in UIV.');
        }
        throw new Error(json.error?.message || 'Failed to retrieve profile');
      }

      const profile = json.data.profile;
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

      // Check document permissions from the consent
      const consRes = await fetch(`${API_BASE_URL}/consent-requests/${uivRequestId || ''}/status`);
      if (consRes.ok) {
        // Document metadata
        setAuthorizedDocuments([
          {
            id: 'doc-authorized',
            name: 'Academic Semester Marks Card / Transcript',
            category: 'transcript',
            status: 'Authorized for Stream Download',
            consentId: consentId,
          },
        ]);
      }

      setStatusMessage('Application form successfully filled with authorized identity data from your UIV Vault.');
    } catch (err: any) {
      setStatusMessage(err.message || 'Retrieval error occurred.');
    } finally {
      setRetrievingData(false);
    }
  };

  const handleTestRevocationCheck = async () => {
    if (!uivConsentId) return;
    setStatusMessage('Re-validating authorization status with UIV server...');
    setRetrievingData(true);

    try {
      const res = await fetch(`${API_BASE_URL}/third-party/consents/${uivConsentId}/profile`, {
        headers: {
          'x-recipient-id': PORTAL_METADATA.recipientId,
        },
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.error?.code === 'CONSENT_REVOKED') {
          setConsentStatus('revoked');
          setStatusMessage('403 Forbidden: UIV confirmed that consent was REVOKED by the identity owner. Subsequent access is blocked.');
          return;
        }
        throw new Error(json.error?.message || 'Access denied');
      }

      setStatusMessage('Authorization is still ACTIVE. Data is permitted for retrieval.');
    } catch (err: any) {
      setStatusMessage(err.message || 'Error checking authorization');
    } finally {
      setRetrievingData(false);
    }
  };

  const handleDownloadDocument = (doc: any) => {
    if (!uivConsentId) return;
    const downloadUrl = `${API_BASE_URL}/third-party/consents/${uivConsentId}/documents/d1111111-1111-1111-1111-111111111111`;
    window.open(downloadUrl, '_blank');
  };

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.institution) {
      alert('Please fill out all mandatory fields.');
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Institutional Top Header */}
      <header className="bg-slate-900 text-white border-b-4 border-amber-500 shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
              <GraduationCap className="w-8 h-8" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                Government of India • Ministry of Education
              </div>
              <h1 className="text-lg font-black tracking-tight text-white">
                {PORTAL_METADATA.institution}
              </h1>
              <div className="text-xs text-slate-300 font-medium">
                {PORTAL_METADATA.portalName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-slate-300">Third-Party Portal</div>
              <div className="text-[11px] text-emerald-400 font-mono">Port 5174 (Isolated Client)</div>
            </div>
            <a
              href={UIV_BASE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
              <span>Identity Vault (Port 5173)</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-6xl mx-auto px-4 py-8 flex-1 w-full space-y-6">
        {/* Scholarship Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-800 text-xs font-bold rounded-md border border-amber-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Academic Year 2026–27 Open Application</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {PORTAL_METADATA.scholarshipTitle}
            </h2>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              Provides direct financial support of <strong className="text-slate-900">{PORTAL_METADATA.grantAmount}</strong> to eligible undergraduate engineering and technical students across recognized state colleges.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-xs space-y-2 shrink-0 min-w-[200px]">
            <div className="flex justify-between text-slate-600">
              <span>Application Fee:</span>
              <span className="font-bold text-emerald-700">₹0 (Free)</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Closing Deadline:</span>
              <span className="font-bold text-slate-800">{PORTAL_METADATA.deadline}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Verification Mode:</span>
              <span className="font-bold text-indigo-700">Online via UIV</span>
            </div>
          </div>
        </div>

        {/* Status Notification / Error Alert */}
        {statusMessage && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-xs ${
              consentStatus === 'granted'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : consentStatus === 'revoked' || consentStatus === 'denied'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : 'bg-indigo-50 border-indigo-200 text-indigo-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {consentStatus === 'granted' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : consentStatus === 'revoked' || consentStatus === 'denied' ? (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-indigo-600 shrink-0" />
              )}
              <span className="font-medium">{statusMessage}</span>
            </div>

            {consentStatus === 'granted' && (
              <button
                type="button"
                onClick={handleTestRevocationCheck}
                disabled={retrievingData}
                className="px-3 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0"
              >
                <RefreshCw className={`w-3 h-3 ${retrievingData ? 'animate-spin' : ''}`} />
                <span>Test Live Revocation</span>
              </button>
            )}
          </div>
        )}

        {/* STEP 2: Intentional, Visible "Fill with UIV" Integration Notification */}
        {showUivBanner && consentStatus !== 'granted' && (
          <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 sm:p-7 shadow-lg border border-emerald-500/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-bold border border-emerald-500/30">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Sovereign Identity Integration</span>
                </div>
                <h3 className="text-xl font-black text-white tracking-tight">
                  Fill this application securely with UIV
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Reuse your verified master profile and academic documents stored in your private <strong>Unified Identity Vault</strong>.
                  You review a formal consent letter and decide exactly which attributes and transcripts are shared. No data is shared without your explicit approval.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
                <button
                  type="button"
                  onClick={handleInitiateUIV}
                  disabled={initiatingUiv}
                  className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4 text-slate-950" />
                  <span>{initiatingUiv ? 'Redirecting to Vault...' : 'Continue with UIV'}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-950" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowUivBanner(false)}
                  className="px-4 py-3 bg-slate-800/80 hover:bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl border border-slate-700 transition-colors text-center"
                >
                  Fill manually
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Application Form */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Scholarship Application Form</h3>
              <p className="text-xs text-slate-500">Candidate identification and academic enrollment credentials</p>
            </div>
            {consentStatus === 'granted' && (
              <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-lg flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>UIV Verified Integration Active</span>
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitApplication} className="p-6 sm:p-8 space-y-6">
            {/* Section 1: Personal Details */}
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
                1. Personal Information
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Full Name *</label>
                    {fieldSource.fullName === 'uiv' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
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
                    placeholder="e.g. Aarav Sharma"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Email Address *</label>
                    {fieldSource.email === 'uiv' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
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
                    placeholder="e.g. student@example.edu"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Phone Number</label>
                    {fieldSource.phone === 'uiv' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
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
                    placeholder="e.g. +91 98765 43210"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Scholarship Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  >
                    <option value="General Merit">General Merit (State Technical Stream)</option>
                    <option value="Economically Weaker Section">Economically Weaker Section (EWS)</option>
                    <option value="Differently Abled">Differently Abled Students</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Academic Credentials */}
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
                2. Academic Enrollment Details
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Enrolled College / University *</label>
                    {fieldSource.institution === 'uiv' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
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
                    placeholder="e.g. State Institute of Engineering & Technology"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Course / Degree</label>
                    {fieldSource.degree === 'uiv' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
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
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Current Semester</label>
                    {fieldSource.semester === 'uiv' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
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
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Supporting Documents */}
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
                3. Required Document Attachments
              </div>

              {authorizedDocuments.length > 0 ? (
                <div className="space-y-3">
                  {authorizedDocuments.map((doc, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                          <FileCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{doc.name}</div>
                          <div className="text-[11px] text-emerald-700 font-medium">
                            Authorized via UIV Consent ({doc.category})
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownloadDocument(doc)}
                        className="px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Stream & Verify</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 flex items-center justify-between">
                  <span>No documents attached yet. Click "Continue with UIV" above to import your authorized transcript from the vault.</span>
                </div>
              )}
            </div>

            {/* Declaration & Submit */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={formData.declarationSigned}
                  onChange={(e) => setFormData({ ...formData, declarationSigned: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-700">
                  I hereby declare that all details provided in this scholarship application are true and correct.
                </span>
              </label>

              {submitted ? (
                <div className="p-4 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl font-bold text-xs text-center flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Application Successfully Submitted! Application Reference: SCH-2026-08492</span>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-8 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4 text-amber-400" />
                  <span>{submitting ? 'Submitting Application...' : 'Submit Scholarship Application'}</span>
                </button>
              )}
            </div>
          </form>
        </div>
      </main>

      {/* Institutional Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-6 border-t border-slate-800 mt-12">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            © 2026 Department of Higher Education • Demonstration Portal for FS-PS04 UIV Integration
          </div>
          <div className="flex items-center gap-4 text-slate-300">
            <span>External Client Port: 5174</span>
            <span>•</span>
            <a href={UIV_BASE_URL} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline">
              UIV Platform (Port 5173)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
