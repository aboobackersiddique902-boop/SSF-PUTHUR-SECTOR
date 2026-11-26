import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  User,
  Lock,
  LogIn,
  Copy,
  Check,
  Building2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Sector Admin (Full Control)',
    username: 'sector_admin',
    password: 'Password@123',
    badge: 'Sector HQ',
  },
  {
    label: 'Unit A Admin (View-Only)',
    username: 'unit_a',
    password: 'Password@123',
    badge: 'Unit A',
  },
];

export const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const loggedInUser = await login(username, password);
      if (loggedInUser.role === 'sector_admin') {
        navigate('/sector/dashboard', { replace: true });
      } else {
        navigate('/unit/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemoCredentials = (account) => {
    setUsername(account.username);
    setPassword(account.password);
    setError('');
  };

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-950 via-teal-900 to-emerald-900 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-5 bg-white rounded-2xl shadow-2xl overflow-hidden border border-teal-800/20">
        {/* Left Branding Panel */}
        <div className="md:col-span-2 bg-gradient-to-br from-teal-800 to-emerald-900 text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-emerald-200 mb-6">
              <ShieldCheck className="w-4 h-4" />
              <span>Official Organizational Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">SSF Puthoor Sector</h1>
            <p className="mt-3 text-sm text-teal-100 leading-relaxed">
              Unified attendance, unit administration, and member reporting portal for SSF Puthoor
              Sector and affiliated Units.
            </p>
          </div>

          <div className="mt-8 space-y-3 text-xs text-teal-100/90 border-t border-white/15 pt-5">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <p>
                <strong className="text-white">Sector Admin:</strong> Full unit management,
                candidate registration, attendance marking & consolidated exports.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <p>
                <strong className="text-white">Unit Admin:</strong> Dedicated strictly view-only
                unit dashboard, participant search & CSV/print reports.
              </p>
            </div>
          </div>
        </div>

        {/* Right Login Form + Demo Credentials */}
        <div className="md:col-span-3 p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Portal Sign In</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your assigned username and password to access your dashboard.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. sector_admin or unit_a"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>{submitting ? 'Signing in...' : 'Sign In to Portal'}</span>
            </button>
          </form>

          {/* Demo Credentials Box */}
          <div className="mt-7 pt-6 border-t border-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Demo Credentials (Click card to auto-fill)
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <div
                  key={acc.username}
                  onClick={() => applyDemoCredentials(acc)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && applyDemoCredentials(acc)}
                  className="p-3 rounded-xl border border-teal-200 bg-teal-50/60 hover:bg-teal-50 cursor-pointer transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-teal-900">{acc.badge}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyText(`${acc.username} / ${acc.password}`, acc.username);
                      }}
                      className="text-[11px] inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-medium"
                      title="Copy credentials"
                    >
                      {copiedKey === acc.username ? (
                        <>
                          <Check className="w-3 h-3" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600">{acc.label}</p>
                  <p className="mt-1 text-xs font-mono text-slate-800">
                    <span className="font-semibold">{acc.username}</span> / {acc.password}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
