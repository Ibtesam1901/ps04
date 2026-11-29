import React, { useState, useEffect } from 'react';
import { api } from '../../services/apiClient';
import { UserProfile } from '@unified-vault/shared';
import { Sparkles, Save } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { LoadingState } from '../../components/ui/StateViews';

export const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<Partial<UserProfile>>({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    address_line: '',
    city: '',
    state: '',
    postal_code: '',
    institution: '',
    degree: '',
    branch: '',
    semester: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.getProfile();
        if (res.profile) {
          setProfile(res.profile);
        }
      } catch {
        setErrorMsg('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (field: keyof UserProfile, value: string) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleFillSyntheticDemo = () => {
    setProfile({
      full_name: 'Aarav Sharma',
      email: profile.email || 'aarav.sharma@example.edu',
      phone: '+91 98765 43210',
      date_of_birth: '2003-08-15',
      address_line: '42, Tech Park Residency, 100ft Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postal_code: '560038',
      institution: 'State Institute of Engineering & Technology',
      degree: 'Bachelor of Technology (B.Tech)',
      branch: 'Computer Science and Engineering',
      semester: '6th Semester',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await api.updateProfile(profile);
      setProfile(res.profile);
      setSuccessMsg('Identity profile updated and securely persisted.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading identity profile..." />;
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#252823] tracking-tight">
            Identity Profile
          </h1>
          <p className="text-xs sm:text-sm text-[#5A5E55] mt-1">
            Maintain your verified attributes for instant application autofill and selective disclosure.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={handleFillSyntheticDemo}
          className="shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#1E3A2E]" />
          <span>Load Demo Persona</span>
        </Button>
      </div>

      {successMsg && (
        <FeedbackBanner type="success" message={successMsg} onDismiss={() => setSuccessMsg(null)} />
      )}
      {errorMsg && (
        <FeedbackBanner type="error" message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal & Contact */}
        <Card padding="lg" className="space-y-5">
          <div className="border-b border-[#ECE7DA] pb-3">
            <h2 className="font-serif text-base font-medium text-[#252823]">
              Personal &amp; Contact Identity
            </h2>
            <p className="text-xs text-[#5A5E55] mt-0.5">Core legal and contact details</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                Full Legal Name *
              </label>
              <input
                type="text"
                required
                value={profile.full_name || ''}
                onChange={(e) => handleChange('full_name', e.target.value)}
                className="editorial-input"
                placeholder="Aarav Sharma"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={profile.email || ''}
                onChange={(e) => handleChange('email', e.target.value)}
                className="editorial-input"
                placeholder="aarav.sharma@example.edu"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                value={profile.phone || ''}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="editorial-input"
                placeholder="+91 98765 43210"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                Date of Birth
              </label>
              <input
                type="date"
                value={profile.date_of_birth || ''}
                onChange={(e) => handleChange('date_of_birth', e.target.value)}
                className="editorial-input"
              />
            </div>
          </div>
        </Card>

        {/* Academic Credentials */}
        <Card padding="lg" className="space-y-5">
          <div className="border-b border-[#ECE7DA] pb-3">
            <h2 className="font-serif text-base font-medium text-[#252823]">
              Academic Credentials
            </h2>
            <p className="text-xs text-[#5A5E55] mt-0.5">
              Institution enrollment and program attributes
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                College / University / Institution
              </label>
              <input
                type="text"
                value={profile.institution || ''}
                onChange={(e) => handleChange('institution', e.target.value)}
                className="editorial-input"
                placeholder="State Institute of Engineering & Technology"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                Degree / Course
              </label>
              <input
                type="text"
                value={profile.degree || ''}
                onChange={(e) => handleChange('degree', e.target.value)}
                className="editorial-input"
                placeholder="B.Tech"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                Branch / Specialization
              </label>
              <input
                type="text"
                value={profile.branch || ''}
                onChange={(e) => handleChange('branch', e.target.value)}
                className="editorial-input"
                placeholder="Computer Science & Engineering"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                Current Semester / Year
              </label>
              <input
                type="text"
                value={profile.semester || ''}
                onChange={(e) => handleChange('semester', e.target.value)}
                className="editorial-input"
                placeholder="6th Semester"
              />
            </div>
          </div>
        </Card>

        {/* Residential Address */}
        <Card padding="lg" className="space-y-5">
          <div className="border-b border-[#ECE7DA] pb-3">
            <h2 className="font-serif text-base font-medium text-[#252823]">
              Residential Address
            </h2>
            <p className="text-xs text-[#5A5E55] mt-0.5">Verified correspondence address</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                Street Address
              </label>
              <input
                type="text"
                value={profile.address_line || ''}
                onChange={(e) => handleChange('address_line', e.target.value)}
                className="editorial-input"
                placeholder="42, Indiranagar 100ft Road"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">City</label>
              <input
                type="text"
                value={profile.city || ''}
                onChange={(e) => handleChange('city', e.target.value)}
                className="editorial-input"
                placeholder="Bengaluru"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">State</label>
              <input
                type="text"
                value={profile.state || ''}
                onChange={(e) => handleChange('state', e.target.value)}
                className="editorial-input"
                placeholder="Karnataka"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252823] mb-1.5">
                PIN / Postal Code
              </label>
              <input
                type="text"
                value={profile.postal_code || ''}
                onChange={(e) => handleChange('postal_code', e.target.value)}
                className="editorial-input"
                placeholder="560038"
              />
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving} pill size="lg">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Profile...' : 'Save & Persist Profile'}</span>
          </Button>
        </div>
      </form>
    </div>
  );
};
