import { DocumentCategory } from './types/index';

export * from './types/index';

export const DOCUMENT_CATEGORIES: { key: DocumentCategory; label: string; description: string }[] = [
  { key: 'resume', label: 'Resume / CV', description: 'Updated professional curriculum vitae' },
  { key: 'student_id', label: 'Student Identity Card', description: 'Official college or university ID' },
  { key: 'transcript', label: 'Marks Card / Transcript', description: 'Academic grade sheets and transcripts' },
  { key: 'income_certificate', label: 'Income Certificate', description: 'Family income certificate for scholarship' },
  { key: 'address_proof', label: 'Address Proof', description: 'Utility bill, domicile or residential proof' },
  { key: 'other', label: 'Other Document', description: 'Miscellaneous supporting documentation' },
];

export const PROFILE_FIELD_LABELS: Record<string, string> = {
  full_name: 'Full Legal Name',
  date_of_birth: 'Date of Birth',
  email: 'Email Address',
  phone: 'Phone Number',
  address_line: 'Permanent Address',
  city: 'City',
  state: 'State',
  postal_code: 'Postal PIN Code',
  institution: 'College / University',
  degree: 'Degree Program',
  branch: 'Branch / Specialization',
  semester: 'Current Semester / Year',
};

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
];

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
