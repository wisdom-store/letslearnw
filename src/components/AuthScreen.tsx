import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { ThemeMode } from '../types';
import { DevEmblem } from './BrandMark';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthDisplayName: (name: string) => void;
}

type AuthMode = 'login' | 'signup';

function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Log in.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Use Continue with Google below, or enable Email/Password under Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized yet in Firebase Auth. Add letslearnweb.vercel.app under Authentication → Settings → Authorized domains.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts right now. Please wait a moment and try again.';
    default:
      return error instanceof Error ? error.message : 'Unable to sign in right now.';
  }
}

export function AuthScreen({ theme, onToggleTheme, onAuthDisplayName }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const trimmedName = fullName.trim();
        if (!trimmedName) {
          setErrorMsg('Please enter your name to create an account.');
          setSubmitting(false);
          return;
        }
        onAuthDisplayName(trimmedName);
        const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(credential.user, { displayName: trimmedName });
        try {
          await sendEmailVerification(credential.user);
        } catch {
          // non-blocking
        }
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Enter your email address above first, then click Forgot password.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setInfoMsg(`Password reset email sent to ${trimmedEmail}.`);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center px-6 py-10 relative z-10">
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="absolute top-5 right-5 inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-[#22303c] bg-white/95 dark:bg-[#131c24]/95 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all duration-150 active:scale-95"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <main className="anim-pop-in w-full max-w-md bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col items-center text-center gap-3 mb-6">
          <div className="anim-float rounded-full anim-glow-ring">
            <DevEmblem size="lg" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Let&apos;s Learn
            </h1>
            <p key={mode} className="anim-fade-in text-sm text-slate-500 dark:text-slate-400 mt-1">
              {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
            </p>
          </div>
        </div>

        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#0b1117] rounded-lg mb-6"
          role="tablist"
          aria-label="Authentication mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => handleModeSwitch('login')}
            className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'login'
                ? 'bg-white dark:bg-[#1b2733] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => handleModeSwitch('signup')}
            className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'signup'
                ? 'bg-white dark:bg-[#1b2733] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Create account
          </button>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={googleBusy || submitting}
          className="btn-press w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0f1720] hover:bg-slate-50 dark:hover:bg-[#18232f] text-sm font-medium text-slate-800 dark:text-slate-100 flex items-center justify-center gap-3 disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{googleBusy ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-slate-200 dark:border-[#22303c]" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white dark:bg-[#131c24] px-3 text-slate-500 dark:text-slate-400">
              or
            </span>
          </div>
        </div>

        <form
          key={mode}
          onSubmit={handleSubmit}
          className={`space-y-4 ${mode === 'signup' ? 'anim-slide-right' : 'anim-slide-left'}`}
        >
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                required
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              maxLength={160}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Password
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Enter your password' : 'At least 6 characters'}
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              key={errorMsg}
              role="alert"
              className="anim-shake text-xs leading-relaxed text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg px-3.5 py-2.5"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="text-xs leading-relaxed text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-lg px-3.5 py-2.5"
            >
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || googleBusy}
            className="btn-press w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60 shadow-sm hover:shadow-md"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Log in'
                : 'Create account'}
          </button>
        </form>
      </main>
    </div>
  );
}
