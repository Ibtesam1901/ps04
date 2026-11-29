import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthContext';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export const Register: React.FC = () => {
  const [fullName, setFullName] = useState('Aarav Sharma');
  const [email, setEmail] = useState('aarav.sharma@example.edu');
  const [password, setPassword] = useState('DemoUser2026!');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(email, password, fullName);
      navigate('/app/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#5A5E55] mb-1.5">
        New Sovereign Vault
      </p>
      <h1 className="font-serif text-2xl font-medium text-[#252823]">Create Identity Vault</h1>
      <p className="text-xs text-[#5A5E55] mt-1 mb-6">
        Initialize your private profile and sovereign document store.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-[#FDF2F2] border border-[#F0C8C8] rounded-xl text-[#9B2C2C] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#252823] mb-1.5">Full Legal Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="editorial-input"
            placeholder="Aarav Sharma"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#252823] mb-1.5">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="editorial-input"
            placeholder="aarav.sharma@example.edu"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#252823] mb-1.5">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="editorial-input"
            placeholder="Enter a secure password"
          />
        </div>

        <Button
          type="submit"
          disabled={submitting}
          pill
          className="w-full py-2.5"
        >
          <span>{submitting ? 'Creating Vault...' : 'Initialize Identity Vault'}</span>
          {!submitting && <ArrowRight className="w-3.5 h-3.5" />}
        </Button>
      </form>

      <div className="mt-6 text-center text-xs text-[#5A5E55]">
        Already have a vault?{' '}
        <Link to="/auth/login" className="text-[#1E3A2E] font-semibold hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
};
