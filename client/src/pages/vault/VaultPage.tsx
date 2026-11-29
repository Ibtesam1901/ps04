import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/apiClient';
import { VaultDocument, DocumentCategory, DOCUMENT_CATEGORIES } from '@unified-vault/shared';
import {
  FileLock2,
  Upload,
  Trash2,
  Download,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Search,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { EmptyState, LoadingState } from '../../components/ui/StateViews';

type SortOption = 'recent' | 'name' | 'size';

export const VaultPage: React.FC = () => {
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<VaultDocument | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toolbar state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Upload Form state
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory>('transcript');
  const [displayName, setDisplayName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const isSubmittingRef = React.useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchDocuments = async () => {
    try {
      const res = await api.listDocuments();
      const seen = new Set<string>();
      const uniqueDocs = (res.documents || []).filter((doc) => {
        if (!doc || !doc.id || seen.has(doc.id)) return false;
        seen.add(doc.id);
        return true;
      });
      setDocuments(uniqueDocs);
    } catch {
      setErrorMsg('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  // Close card dropdown on outside click
  useEffect(() => {
    if (!openMenuId) return;
    const close = () => setOpenMenuId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [openMenuId]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = documents.filter((doc) => {
      const matchesCat = categoryFilter === 'all' || doc.category === categoryFilter;
      const matchesQuery =
        !q ||
        doc.display_name.toLowerCase().includes(q) ||
        doc.original_filename.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.display_name.localeCompare(b.display_name);
      if (sortBy === 'size') return b.file_size - a.file_size;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [documents, searchQuery, categoryFilter, sortBy]);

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

  const handleFilePick = (picked: File) => {
    setFile(picked);
    if (!displayName) {
      setDisplayName(picked.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg('Please select or generate a file to upload');
      return;
    }

    if (isSubmittingRef.current || uploading) return;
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

  const confirmDelete = async () => {
    if (!docToDelete) return;
    setDeleting(true);
    try {
      await api.deleteDocument(docToDelete.id);
      setDocuments((prev) => prev.filter((d) => d.id !== docToDelete.id));
      setSuccessMsg(`Document '${docToDelete.display_name}' permanently removed.`);
      setDocToDelete(null);
    } catch {
      setErrorMsg('Failed to delete document');
    } finally {
      setDeleting(false);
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
      setErrorMsg(err.message || 'Could not download document');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileBadge = (mime: string) => {
    const isPdf = mime.toLowerCase().includes('pdf');
    const isImg = mime.toLowerCase().includes('image');
    if (isPdf) {
      return {
        ext: 'PDF',
        bg: 'bg-[#FBEBE8]',
        text: 'text-[#C65344]',
        icon: FileText,
      };
    }
    if (isImg) {
      return {
        ext: mime.split('/')[1]?.toUpperCase() || 'IMG',
        bg: 'bg-[#EAF0EC]',
        text: 'text-[#1E3A2E]',
        icon: ImageIcon,
      };
    }
    return {
      ext: mime.split('/')[1]?.toUpperCase() || 'FILE',
      bg: 'bg-[#F3EEDB]',
      text: 'text-[#5A5E55]',
      icon: FileText,
    };
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#252823] tracking-tight">
            Document Vault
          </h1>
          <p className="text-xs sm:text-sm text-[#5A5E55] mt-1">
            Securely store and manage your important documents.
          </p>
        </div>

        <Button
          onClick={() => {
            setErrorMsg(null);
            setUploadModalOpen(true);
          }}
          className="shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Document</span>
        </Button>
      </div>

      {successMsg && (
        <FeedbackBanner type="success" message={successMsg} onDismiss={() => setSuccessMsg(null)} />
      )}
      {errorMsg && (
        <FeedbackBanner type="error" message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#868A80] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents.."
            className="w-full pl-10 pr-4 py-2 bg-[#FFFDF7] border border-[#E2DDD0] rounded-xl text-xs sm:text-sm text-[#252823] placeholder-[#868A80] focus:outline-none focus:border-[#1E3A2E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 bg-[#FFFDF7] border border-[#E2DDD0] rounded-xl text-xs font-medium text-[#252823] focus:outline-none focus:border-[#1E3A2E] cursor-pointer"
          >
            <option value="all">All Categories</option>
            {DOCUMENT_CATEGORIES.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3.5 py-2 bg-[#FFFDF7] border border-[#E2DDD0] rounded-xl text-xs font-medium text-[#252823] focus:outline-none focus:border-[#1E3A2E] cursor-pointer"
          >
            <option value="recent">Recently Added</option>
            <option value="name">Name (A–Z)</option>
            <option value="size">File Size</option>
          </select>

          <div className="inline-flex items-center bg-[#FFFDF7] border border-[#E2DDD0] rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#E8E4D8] text-[#252823]'
                  : 'text-[#868A80] hover:text-[#252823]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#E8E4D8] text-[#252823]'
                  : 'text-[#868A80] hover:text-[#252823]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Document Display */}
      {loading ? (
        <LoadingState label="Loading private documents..." />
      ) : filteredDocuments.length === 0 ? (
        <EmptyState
          icon={<FileLock2 className="w-5 h-5" />}
          title={documents.length === 0 ? 'Your Document Vault is Empty' : 'No Matching Documents'}
          description={
            documents.length === 0
              ? 'Upload your marks card, student ID, resume, or certificates to reuse securely across applications.'
              : 'Try adjusting your search query or category filter.'
          }
          action={
            documents.length === 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  handleGenerateSyntheticFile('transcript');
                  setUploadModalOpen(true);
                }}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#1E3A2E]" />
                <span>Quick Upload Sample Marks Card</span>
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredDocuments.map((doc) => {
            const badge = getFileBadge(doc.mime_type);
            const FileIcon = badge.icon;
            const isMenuOpen = openMenuId === doc.id;

            return (
              <div
                key={doc.id}
                className="group bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-5 shadow-card hover:border-[#C7CBB8] hover:shadow-editorial transition-all relative flex flex-col justify-between min-h-[168px]"
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`w-10 h-10 rounded-xl ${badge.bg} ${badge.text} flex items-center justify-center`}
                  >
                    <FileIcon className="w-5 h-5 stroke-[1.75]" />
                  </div>

                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(isMenuOpen ? null : doc.id)}
                      aria-label="Document actions"
                      className="p-1.5 rounded-lg text-[#868A80] hover:text-[#252823] hover:bg-[#F3EEDB] transition-colors cursor-pointer"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isMenuOpen && (
                      <div className="absolute right-0 mt-1 w-36 bg-[#FFFDF7] border border-[#E2DDD0] rounded-xl shadow-editorial py-1 z-20 animate-fade-in-up">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleDownload(doc);
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#252823] hover:bg-[#F3EEDB] flex items-center gap-2 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#1E3A2E]" />
                          <span>Download</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setDocToDelete(doc);
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#9B2C2C] hover:bg-[#FDF2F2] flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className="text-sm font-semibold text-[#252823] line-clamp-2 leading-snug">
                    {doc.display_name}
                  </h3>
                  <p className="text-[11px] text-[#5A5E55] mt-1.5 font-medium">
                    {badge.ext} · {formatFileSize(doc.file_size)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F3EEDB]/70 border-b border-[#E2DDD0] text-[#5A5E55] font-semibold uppercase tracking-wider text-[11px]">
                  <th className="px-5 py-3.5">Document Name</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Type &amp; Size</th>
                  <th className="px-5 py-3.5">Upload Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DA]">
                {filteredDocuments.map((doc) => {
                  const cat = DOCUMENT_CATEGORIES.find((c) => c.key === doc.category);
                  const badge = getFileBadge(doc.mime_type);
                  const FileIcon = badge.icon;
                  return (
                    <tr key={doc.id} className="hover:bg-[#FAF5E4]/60 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg shrink-0 ${badge.bg} ${badge.text}`}>
                            <FileIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-[#252823]">{doc.display_name}</div>
                            <div className="text-[11px] text-[#868A80]">{doc.original_filename}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-block px-2.5 py-1 bg-[#F3EEDB] border border-[#E2DDD0] text-[#252823] font-medium rounded-full text-[11px]">
                          {cat ? cat.label : doc.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[#5A5E55]">
                        {badge.ext} · {formatFileSize(doc.file_size)}
                      </td>
                      <td className="px-5 py-4 text-[#5A5E55]">
                        {new Date(doc.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            title="Download Document"
                            className="p-1.5 text-[#5A5E55] hover:text-[#1E3A2E] hover:bg-[#EAF0EC] rounded-lg transition-colors cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDocToDelete(doc)}
                            title="Delete Document"
                            className="p-1.5 text-[#5A5E55] hover:text-[#9B2C2C] hover:bg-[#FDF2F2] rounded-lg transition-colors cursor-pointer"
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
      <Modal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Upload to Private Vault"
        subtitle="Files are encrypted and stored in your private bucket"
        icon={<Upload className="w-4 h-4" />}
      >
        <div className="mb-4 p-3 bg-[#F3EEDB]/70 border border-[#E2DDD0] rounded-xl">
          <span className="text-[11px] font-semibold text-[#252823] flex items-center gap-1.5 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#1E3A2E]" />
            <span>Quick Synthetic Demo Documents:</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleGenerateSyntheticFile('transcript')}
              className="px-2.5 py-1 bg-[#FFFDF7] hover:bg-[#EAF0EC] border border-[#E2DDD0] text-[#252823] text-[11px] font-medium rounded-lg transition-colors cursor-pointer"
            >
              Marks Card (PDF)
            </button>
            <button
              type="button"
              onClick={() => handleGenerateSyntheticFile('student_id')}
              className="px-2.5 py-1 bg-[#FFFDF7] hover:bg-[#EAF0EC] border border-[#E2DDD0] text-[#252823] text-[11px] font-medium rounded-lg transition-colors cursor-pointer"
            >
              Student ID (PDF)
            </button>
            <button
              type="button"
              onClick={() => handleGenerateSyntheticFile('resume')}
              className="px-2.5 py-1 bg-[#FFFDF7] hover:bg-[#EAF0EC] border border-[#E2DDD0] text-[#252823] text-[11px] font-medium rounded-lg transition-colors cursor-pointer"
            >
              Resume (PDF)
            </button>
          </div>
        </div>

        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#252823] mb-1.5">
              Document Category *
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as DocumentCategory)}
              className="editorial-input"
            >
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252823] mb-1.5">Display Label</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="editorial-input"
              placeholder="e.g. Semester 5 Transcript"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252823] mb-1.5">
              Select File (PDF, PNG, JPG &lt; 10MB) *
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFilePick(e.dataTransfer.files[0]);
                }
              }}
              className={`border-2 border-dashed rounded-xl p-4 text-center transition-colors ${
                isDragging
                  ? 'border-[#1E3A2E] bg-[#EAF0EC]/60'
                  : 'border-[#D8D2C2] bg-[#FAF5E4]/50'
              }`}
            >
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg,image/jpg"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFilePick(e.target.files[0]);
                  }
                }}
                className="w-full text-xs text-[#5A5E55] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[#1E3A2E] file:text-[#FFFDF7] hover:file:bg-[#162C22] cursor-pointer"
              />
              <p className="text-[11px] text-[#868A80] mt-2">
                or drag and drop a document here
              </p>
            </div>
            {file && (
              <p className="mt-1.5 text-[11px] text-[#1E3A2E] font-medium">
                Selected: {file.name} ({formatFileSize(file.size)})
              </p>
            )}
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <Button type="button" variant="outline" onClick={() => setUploadModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={uploading || !file}>
              {uploading ? 'Storing...' : 'Encrypt & Store File'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(docToDelete)}
        onClose={() => setDocToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Document"
        description={`Are you sure you want to permanently delete '${docToDelete?.display_name}' from your private vault? This action cannot be undone.`}
        confirmLabel="Delete Document"
      />
    </div>
  );
};
