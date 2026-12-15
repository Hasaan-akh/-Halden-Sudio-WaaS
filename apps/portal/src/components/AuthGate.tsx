'use client';

import { useState, type FormEvent } from 'react';
import type { PortalAuthState } from './types';

export interface AuthGateProps {
  authState: PortalAuthState;
  onAuthenticated: () => void;
}

export function AuthGate({ authState, onAuthenticated }: AuthGateProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isClaim = authState.needsClaim;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (isClaim && password.length < 12) {
      setError('Administrator passphrase must be at least 12 characters.');
      return;
    }
    if (isClaim && password !== confirmPassword) {
      setError('Passphrases do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isClaim ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? 'Authentication failed.');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      onAuthenticated();
    } catch {
      setError('Unable to reach authentication service.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f7f5] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#e4e7ec] bg-white p-8 shadow-sm">
        <div className="border-b border-[#e4e7ec] pb-5">
          <p className="font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase tracking-[0.14em] text-[#525c68]">
            Halden Studio · Private Console
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#14171a]">
            {isClaim ? 'Claim Administrator Access' : 'Administrator Sign In'}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#525c68]">
            {isClaim
              ? 'No administrator credential is configured yet. Set a strong passphrase (12+ characters) to lock this console.'
              : 'Sign in to create, preview, validate, and deploy Halden Studio client websites.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="portal-admin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-[#525c68]"
            >
              {isClaim ? 'Create Admin Passphrase' : 'Admin Passphrase'}
            </label>
            <input
              id="portal-admin-password"
              type="password"
              required
              autoComplete={isClaim ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3.5 py-2.5 text-sm text-[#14171a] focus:border-[#1b4332] focus:outline-none"
              placeholder={isClaim ? 'Minimum 12 characters' : 'Enter passphrase'}
            />
          </div>

          {isClaim ? (
            <div>
              <label
                htmlFor="portal-admin-password-confirm"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525c68]"
              >
                Confirm Passphrase
              </label>
              <input
                id="portal-admin-password-confirm"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3.5 py-2.5 text-sm text-[#14171a] focus:border-[#1b4332] focus:outline-none"
                placeholder="Re-enter passphrase"
              />
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#1b4332] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143326] disabled:opacity-60"
          >
            {submitting
              ? 'Verifying...'
              : isClaim
                ? 'Claim Console & Continue'
                : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
