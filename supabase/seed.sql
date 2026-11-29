-- Seed Data for FS-PS04 Supabase Integration

-- 1. Demo User Account (Aarav Sharma, password: DemoUser2026!)
-- Bcrypt hash generated with salt rounds 10
INSERT INTO users (id, email, password_hash, created_at)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'aarav.sharma@example.edu',
    '$2a$10$ddjqs0TEevqn/S5Xy6smluKJc0MLAHsiak3U1S1971FIkJBNe3x/y',
    NOW()
) ON CONFLICT (email) DO NOTHING;

-- 2. Demo User Profile
INSERT INTO profiles (
    id, full_name, email, phone, date_of_birth,
    address_line, city, state, postal_code,
    institution, degree, branch, semester, created_at, updated_at
)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'Aarav Sharma',
    'aarav.sharma@example.edu',
    '+91 98765 43210',
    '2003-08-15',
    '42, Indiranagar 100ft Road',
    'Bengaluru',
    'Karnataka',
    '560038',
    'State Institute of Engineering & Technology',
    'Bachelor of Technology (B.Tech)',
    'Computer Science & Engineering',
    '6th Semester',
    NOW(),
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    institution = EXCLUDED.institution,
    degree = EXCLUDED.degree,
    branch = EXCLUDED.branch,
    semester = EXCLUDED.semester;

-- 3. Seed Application 1: State Merit Scholarship 2026
INSERT INTO applications (id, slug, name, description, recipient_label, purpose, enabled)
VALUES (
    'a1111111-1111-1111-1111-111111111111',
    'state-merit-scholarship',
    'State Higher Education Merit Scholarship 2026',
    'Financial grant for meritorious students pursuing technical and professional undergraduate degrees.',
    'Department of Higher Education',
    'Eligibility evaluation, merit ranking verification, and financial assistance disbursement.',
    TRUE
) ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    recipient_label = EXCLUDED.recipient_label,
    purpose = EXCLUDED.purpose;

-- Requirements for Scholarship
INSERT INTO application_requirements (application_id, requirement_type, requirement_key, required)
VALUES
    ('a1111111-1111-1111-1111-111111111111', 'profile_field', 'full_name', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'profile_field', 'email', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'profile_field', 'phone', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'profile_field', 'institution', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'profile_field', 'degree', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'profile_field', 'branch', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'profile_field', 'semester', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'document_category', 'transcript', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'document_category', 'income_certificate', TRUE),
    ('a1111111-1111-1111-1111-111111111111', 'document_category', 'student_id', FALSE)
ON CONFLICT (application_id, requirement_type, requirement_key) DO NOTHING;

-- 4. Seed Application 2: FinTech Software Engineering Internship
INSERT INTO applications (id, slug, name, description, recipient_label, purpose, enabled)
VALUES (
    'b2222222-2222-2222-2222-222222222222',
    'fintech-swe-internship',
    'Apex FinTech Software Engineering Internship 2026',
    'Summer engineering internship program focusing on high-frequency trading and secure distributed ledgers.',
    'Apex Financial Technologies Global',
    'Candidate screening, interview scheduling, and academic background verification.',
    TRUE
) ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    recipient_label = EXCLUDED.recipient_label,
    purpose = EXCLUDED.purpose;

-- Requirements for Internship
INSERT INTO application_requirements (application_id, requirement_type, requirement_key, required)
VALUES
    ('b2222222-2222-2222-2222-222222222222', 'profile_field', 'full_name', TRUE),
    ('b2222222-2222-2222-2222-222222222222', 'profile_field', 'email', TRUE),
    ('b2222222-2222-2222-2222-222222222222', 'profile_field', 'phone', TRUE),
    ('b2222222-2222-2222-2222-222222222222', 'profile_field', 'institution', TRUE),
    ('b2222222-2222-2222-2222-222222222222', 'profile_field', 'degree', TRUE),
    ('b2222222-2222-2222-2222-222222222222', 'profile_field', 'branch', TRUE),
    ('b2222222-2222-2222-2222-222222222222', 'document_category', 'resume', TRUE),
    ('b2222222-2222-2222-2222-222222222222', 'document_category', 'transcript', TRUE)
ON CONFLICT (application_id, requirement_type, requirement_key) DO NOTHING;
