import React, { useState } from 'react';
import { Lock, LogIn, Mail, ShieldCheck, SunMoon, Users } from 'lucide-react';
import { DEFAULT_USERS, ROLE_META } from '../data/defaultData';

interface LoginScreenProps {
  schoolName: string;
  onLogin: (email: string, password: string) => string | null;
  onToggleTheme: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ schoolName, onLogin, onToggleTheme }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submitCredentials = (targetEmail: string, targetPassword: string) => {
    const err = onLogin(targetEmail, targetPassword);
    setError(err);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCredentials(email, password);
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-slate-100">
                  {schoolName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Role-Based Smart School Portal
                </div>
              </div>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-1.5">
              Sign in to your account
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Access is scoped to your assigned role, permissions, and smart intelligence workspace.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@educore.edu"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
                  />
                </div>
              </div>

              {error && (
                <div className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/50 rounded-xl px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
            </form>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Local RBAC Session</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <SunMoon className="w-3.5 h-3.5" />
              Toggle Theme
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 bg-slate-50 dark:bg-slate-800/40 p-8 sm:p-10 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Quick-Login Demo Accounts</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select any account to test its role permissions and smart system insights.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5 whitespace-nowrap">
              <Users className="w-3.5 h-3.5" />5 Roles
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DEFAULT_USERS.map((u) => {
              const meta = ROLE_META[u.role];
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setEmail(u.email);
                    setPassword(u.password);
                    submitCredentials(u.email, u.password);
                  }}
                  className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">{meta.label}</span>
                    <span className="font-mono text-[11px] text-slate-400">Demo</span>
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">{u.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{meta.desc}</div>
                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {u.email} / {u.password}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
