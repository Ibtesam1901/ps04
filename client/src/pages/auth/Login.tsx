import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthContext';
import { Sparkles, AlertCircle } from 'lucide-react';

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
      <h3 className="text-xl font-bold text-white mb-2">Welcome Back</h3>
      <p className="text-xs text-slate-400 mb-6">Enter credentials to unlock your private vault</p>

      {error && (
        <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="aarav.sharma@example.edu"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="Enter password (or click Autofill below)"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm transition-all shadow-md hover:shadow-emerald-900/40 disabled:opacity-50"
        >
          {submitting ? 'Authenticating...' : 'Sign In to Vault'}
        </button>
      </form>

      {/* Demo helper button */}
      <div className="mt-5 pt-4 border-t border-slate-700/60">
        <button
          type="button"
          onClick={handleFillDemo}
          className="w-full py-2 px-3 bg-slate-700/50 hover:bg-slate-700 border border-slate-600 text-slate-300 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Autofill Demo Account (Aarav Sharma)</span>
        </button>
      </div>

      <div className="mt-6 text-center text-xs text-slate-400">
        Don't have a vault yet?{' '}
        <Link to="/auth/register" className="text-emerald-400 font-semibold hover:underline">
          Create Identity Vault
        </Link>
      </div>
    </div>
  );
};
