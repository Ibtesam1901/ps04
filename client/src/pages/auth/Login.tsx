import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthContext';
import { Sparkles, AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/app/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('aarav.sharma@example.edu');
    setPassword('DemoUser2026!');
  };

  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#5A5E55] mb-1.5">
        Sovereign Access
      </p>
      <h1 className="font-serif text-2xl font-medium text-[#252823]">Welcome Back</h1>
      <p className="text-xs text-[#5A5E55] mt-1 mb-6">
        Enter your credentials to unlock your private identity vault.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-[#FDF2F2] border border-[#F0C8C8] rounded-xl text-[#9B2C2C] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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
            placeholder="Enter password"
          />
        </div>

        <Button
          type="submit"
          disabled={submitting}
          pill
          className="w-full py-2.5"
        >
          <span>{submitting ? 'Authenticating...' : 'Sign In to Vault'}</span>
          {!submitting && <ArrowRight className="w-3.5 h-3.5" />}
        </Button>
      </form>

      <div className="mt-5 pt-4 border-t border-[#ECE7DA]">
        <button
          type="button"
          onClick={handleFillDemo}
          className="w-full py-2.5 px-3 bg-[#F3EEDB]/80 hover:bg-[#E8E4D8] border border-[#E2DDD0] text-[#252823] rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#1E3A2E]" />
          <span>Autofill Demo Account (Aarav Sharma)</span>
        </button>
      </div>

      <div className="mt-6 text-center text-xs text-[#5A5E55]">
        Don&apos;t have a vault yet?{' '}
        <Link to="/auth/register" className="text-[#1E3A2E] font-semibold hover:underline">
          Create Identity Vault
        </Link>
      </div>
    </div>
  );
};
