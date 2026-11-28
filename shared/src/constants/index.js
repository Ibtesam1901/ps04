"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_FILE_SIZE_BYTES = exports.ALLOWED_MIME_TYPES = exports.PROFILE_FIELD_LABELS = exports.DOCUMENT_CATEGORIES = void 0;
exports.DOCUMENT_CATEGORIES = [
    { key: 'resume', label: 'Resume / CV', description: 'Updated professional curriculum vitae' },
    { key: 'student_id', label: 'Student Identity Card', description: 'Official college or university ID' },
    { key: 'transcript', label: 'Marks Card / Transcript', description: 'Academic grade sheets and transcripts' },
    { key: 'income_certificate', label: 'Income Certificate', description: 'Family income certificate for scholarship' },
    { key: 'address_proof', label: 'Address Proof', description: 'Utility bill, domicile or residential proof' },
    { key: 'other', label: 'Other Document', description: 'Miscellaneous supporting documentation' },
];
exports.PROFILE_FIELD_LABELS = {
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
exports.ALLOWED_MIME_TYPES = [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
];
exports.MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
