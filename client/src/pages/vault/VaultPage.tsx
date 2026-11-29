import React, { useState, useEffect } from 'react';
import { api } from '../../services/apiClient';
import { VaultDocument, DocumentCategory } from '@unified-vault/shared';
import { DOCUMENT_CATEGORIES } from '@unified-vault/shared';
import {
  FileLock2,
  Upload,
  Trash2,
  Eye,
  Download,
  AlertCircle,
  CheckCircle2,
  FileText,
  FileCheck,
  Sparkles,
  X,
} from 'lucide-react';

export const VaultPage: React.FC = () => {
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);

  // Upload Form state
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory>('transcript');
  const [displayName, setDisplayName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const isSubmittingRef = React.useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchDocuments = async () => {
    try {
      const res = await api.listDocuments();
      // Ensure unique documents by ID
      const seen = new Set<string>();
      const uniqueDocs = (res.documents || []).filter((doc) => {
        if (!doc || !doc.id || seen.has(doc.id)) return false;
        seen.add(doc.id);
        return true;
      });
      setDocuments(uniqueDocs);
    } catch (err: any) {
      setErrorMsg('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleGenerateSyntheticFile = (category: DocumentCategory) => {
    const categoryInfo = DOCUMENT_CATEGORIES.find((c) => c.key === category);
    const label = categoryInfo ? categoryInfo.label : category;
    const content = `%PDF-1.4\n% Synthetic Demonstration Document for FS-PS04\n% Category: ${label}\n% Persona: Aarav Sharma (State Institute of Tech)\n% Verified by Sovereign Identity Vault\n%%EOF`;
    const blob = new Blob([content], { type: 'application/pdf' });
    const syntheticFile = new File([blob], `${category}_demo_doc.pdf`, { type: 'application/pdf' });
    setFile(syntheticFile);
    setDisplayName(`Sample ${label}`);
    setSelectedCategory(category);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg('Please select or generate a file to upload');
      return;
    }

    if (isSubmittingRef.current || uploading) {
      return;
    }
    isSubmittingRef.current = true;
    setUploading(true);
    setErrorMsg(null);
    try {
      await api.uploadDocument(file, selectedCategory, displayName);
      setSuccessMsg(`Document '${displayName || file.name}' securely stored in private vault.`);
      setUploadModalOpen(false);
      setFile(null);
      setDisplayName('');
      await fetchDocuments();
    } catch (err: any) {
      setErrorMsg(err.message || 'Upload failed');
    } finally {
      isSubmittingRef.current = false;
      setUploading(false);
    }
  };

  const handleDelete = async (doc: VaultDocument) => {
    if (!confirm(`Are you sure you want to delete '${doc.display_name}' from your vault?`)) {
      return;
    }

    try {
      await api.deleteDocument(doc.id);
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      setSuccessMsg(`Document '${doc.display_name}' deleted.`);
    } catch (err: any) {
      setErrorMsg('Failed to delete document');
    }
  };

  const handleDownload = async (doc: VaultDocument) => {
    try {
      const token = localStorage.getItem('vault_token');
      const response = await fetch(api.getDocumentDownloadUrl(doc.id), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.original_filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      alert(err.message || 'Could not download document');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <FileLock2 className="w-4 h-4" />
            <span>Private Sovereign Storage</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Document Vault</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Store identity documents, transcripts, and credentials. Files remain private until explicitly shared.
          </p>
        </div>

        <button
          onClick={() => {
            setErrorMsg(null);
            setUploadModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition-all shadow-md shrink-0"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Document</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Documents Grid / Table */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[250px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        </div>
      ) : documents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <FileLock2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Your Document Vault is Empty</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Upload your marks card, student ID, resume, or certificates to reuse across applications.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <button
              onClick={() => {
                handleGenerateSyntheticFile('transcript');
                setUploadModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-xl transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Quick Upload Sample Marks Card</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="px-5 py-3.5">Document Name</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Type & Size</th>
                  <th className="px-5 py-3.5">Upload Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => {
                  const cat = DOCUMENT_CATEGORIES.find((c) => c.key === doc.category);
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{doc.display_name}</div>
                            <div className="text-[11px] text-slate-400">{doc.original_filename}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-block px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-700 font-medium rounded-md text-[11px]">
                          {cat ? cat.label : doc.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        <span className="font-mono uppercase text-[10px] bg-slate-100 px-1.5 py-0.5 rounded mr-1.5">
                          {doc.mime_type.split('/')[1] || 'FILE'}
                        </span>
                        {formatFileSize(doc.file_size)}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {new Date(doc.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleDownload(doc)}
                            title="Download Document"
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(doc)}
                            title="Delete Document"
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>Upload to Private Vault</span>
              </h3>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Synthetic Presets Helper */}
            <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[11px] font-semibold text-slate-700 block mb-1.5 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>One-Click Synthetic Demo Documents:</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleGenerateSyntheticFile('transcript')}
                  className="px-2 py-1 bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-400 text-slate-700 text-[11px] font-medium rounded-lg transition-colors"
                >
                  Marks Card (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateSyntheticFile('student_id')}
                  className="px-2 py-1 bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-400 text-slate-700 text-[11px] font-medium rounded-lg transition-colors"
                >
                  Student ID (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateSyntheticFile('resume')}
                  className="px-2 py-1 bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-400 text-slate-700 text-[11px] font-medium rounded-lg transition-colors"
                >
                  Resume (PDF)
                </button>
              </div>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Document Category *</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as DocumentCategory)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Display Label</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="e.g. Semester 5 Transcript"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select File (PDF, PNG, JPG &lt; 10MB) *</label>
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/jpg"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setFile(e.target.files[0]);
                      if (!displayName) {
                        setDisplayName(e.target.files[0].name.replace(/\.[^/.]+$/, ''));
                      }
                    }
                  }}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                />
                {file && (
                  <p className="mt-1 text-[11px] text-emerald-600 font-medium">
                    Selected: {file.name} ({formatFileSize(file.size)})
                  </p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !file}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-md disabled:opacity-50"
                >
                  {uploading ? 'Storing...' : 'Encrypt & Store File'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
