'use client';

import { useCallback, useEffect, useState } from 'react';
import { AuthGate } from './AuthGate';
import { ClientOnboardingWizard } from './ClientOnboardingWizard';
import { ClientWorkspace } from './ClientWorkspace';
import type { PortalAuthState, PortalClientDTO } from './types';

type ActiveView =
  | { kind: 'overview' }
  | { kind: 'create' }
  | { kind: 'client'; clientId: string };

const PAYMENT_DOT: Record<string, string> = {
  paid: 'bg-emerald-600',
  pending: 'bg-amber-500',
  overdue: 'bg-red-600',
  paused: 'bg-slate-400',
};

const DEPLOY_DOT: Record<string, string> = {
  deployed: 'bg-emerald-600',
  built: 'bg-blue-600',
  draft: 'bg-slate-400',
  failed: 'bg-red-600',
};

export function PortalApp() {
  const [authState, setAuthState] = useState<PortalAuthState | null>(null);
  const [clients, setClients] = useState<PortalClientDTO[]>([]);
  const [storageBackend, setStorageBackend] = useState<string>('local-workspace');
  const [view, setView] = useState<ActiveView>({ kind: 'overview' });
  const [loading, setLoading] = useState(true);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const authRes = await fetch('/api/admin/auth/status', { cache: 'no-store' });
      const status = (await authRes.json()) as PortalAuthState;
      setAuthState(status);

      if (status.authenticated) {
        const listRes = await fetch('/api/admin/clients', { cache: 'no-store' });
        if (listRes.ok) {
          const data = (await listRes.json()) as {
            clients: PortalClientDTO[];
            storageBackend: string;
          };
          setClients(data.clients);
          setStorageBackend(data.storageBackend);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  async function handleLogout() {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    setClients([]);
    setView({ kind: 'overview' });
    await loadWorkspace();
  }

  if (loading || !authState) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f5] text-sm text-[#525c68]">
        Loading Halden Studio Console...
      </div>
    );
  }

  if (!authState.authenticated) {
    return <AuthGate authState={authState} onAuthenticated={loadWorkspace} />;
  }

  const activeClient =
    view.kind === 'client'
      ? clients.find((item) => item.clientId === view.clientId) ?? null
      : null;

  const builtCount = clients.filter(
    (c) => c.admin.deploymentStatus === 'built' || c.admin.deploymentStatus === 'deployed'
  ).length;
  const deployedCount = clients.filter(
    (c) => c.admin.deploymentStatus === 'deployed'
  ).length;
  const pendingBillingCount = clients.filter(
    (c) => c.admin.paymentStatus === 'pending' || c.admin.paymentStatus === 'overdue'
  ).length;

  return (
    <div className="flex min-h-screen bg-[#f6f7f5]">
      {/* Fixed Engineering Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#e4e7ec] bg-white px-4 py-6 md:flex">
        <div>
          <div className="px-2 pb-5 border-b border-[#e4e7ec]">
            <p className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] text-[#525c68]">
              Halden Studio
            </p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-base font-bold text-[#14171a]">
              Product &amp; Site Engine
            </p>
          </div>

          <nav className="mt-5 space-y-1">
            <button
              type="button"
              onClick={() => setView({ kind: 'overview' })}
              className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                view.kind === 'overview'
                  ? 'bg-[#1b4332] text-white'
                  : 'text-[#344054] hover:bg-[#f6f7f5]'
              }`}
            >
              Client Overview
            </button>
            <button
              type="button"
              onClick={() => setView({ kind: 'create' })}
              className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                view.kind === 'create'
                  ? 'bg-[#1b4332] text-white'
                  : 'text-[#344054] hover:bg-[#f6f7f5]'
              }`}
            >
              New Client Project
            </button>
          </nav>

          <div className="mt-7">
            <p className="px-3 font-mono text-[11px] uppercase tracking-wider text-[#525c68]">
              Projects ({clients.length})
            </p>
            <ul className="mt-2 space-y-1">
              {clients.map((item) => {
                const selected = view.kind === 'client' && view.clientId === item.clientId;
                return (
                  <li key={item.clientId}>
                    <button
                      type="button"
                      onClick={() => setView({ kind: 'client', clientId: item.clientId })}
                      className={`w-full truncate rounded-lg px-3 py-2 text-left text-sm ${
                        selected
                          ? 'bg-[#eef2ef] font-semibold text-[#1b4332]'
                          : 'text-[#344054] hover:bg-[#f6f7f5]'
                      }`}
                    >
                      {item.config.business.displayName}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="border-t border-[#e4e7ec] pt-4 space-y-3">
          <div className="px-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#525c68]">
              Storage Adapter
            </p>
            <p className="mt-0.5 font-mono text-xs text-[#14171a]">{storageBackend}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-xs font-semibold text-[#344054] hover:bg-[#f9fafb]"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        <header className="flex items-center justify-between border-b border-[#e4e7ec] bg-white px-6 py-4 md:hidden">
          <span className="font-[family-name:var(--font-display)] font-bold text-[#14171a]">
            Halden Studio Console
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView({ kind: 'create' })}
              className="rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white"
            >
              New Client Project
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-[#d0d5dd] px-3 py-1.5 text-xs font-medium"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6 py-8">
          {view.kind === 'overview' ? (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#14171a]">
                    Client Projects
                  </h1>
                  <p className="mt-1 text-sm text-[#525c68]">
                    Create, customize, preview, validate, and deploy isolated client websites and web-application prototypes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView({ kind: 'create' })}
                  className="rounded-lg bg-[#1b4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#143326]"
                >
                  New Client Project
                </button>
              </div>

              {/* Clean Metric Strip */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[#e4e7ec] bg-white p-5">
                  <p className="text-xs font-medium text-[#525c68]">Total Projects</p>
                  <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tabular-nums text-[#14171a]">
                    {clients.length}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e4e7ec] bg-white p-5">
                  <p className="text-xs font-medium text-[#525c68]">Static Builds Ready</p>
                  <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tabular-nums text-[#14171a]">
                    {builtCount}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e4e7ec] bg-white p-5">
                  <p className="text-xs font-medium text-[#525c68]">Deployed to Pages</p>
                  <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tabular-nums text-[#14171a]">
                    {deployedCount}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e4e7ec] bg-white p-5">
                  <p className="text-xs font-medium text-[#525c68]">Pending / Overdue Billing</p>
                  <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tabular-nums text-[#14171a]">
                    {pendingBillingCount}
                  </p>
                </div>
              </div>

              {/* Client Directory Table */}
              <div className="overflow-hidden rounded-xl border border-[#e4e7ec] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#e4e7ec] bg-[#f9fafb] text-xs font-semibold uppercase tracking-wider text-[#525c68]">
                      <tr>
                        <th className="px-5 py-3.5">Client</th>
                        <th className="px-5 py-3.5">Type &amp; Industry</th>
                        <th className="px-5 py-3.5">Structure</th>
                        <th className="px-5 py-3.5">Lead Mode</th>
                        <th className="px-5 py-3.5">Package</th>
                        <th className="px-5 py-3.5">Payment</th>
                        <th className="px-5 py-3.5">Deployment</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e4e7ec]">
                      {clients.map((item) => (
                        <tr key={item.clientId} className="hover:bg-[#f9fafb]">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-[#14171a]">
                              {item.config.business.displayName}
                            </p>
                            <p className="font-mono text-xs text-[#525c68]">
                              {item.clientId} · {item.config.website.primaryDomain}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs text-[#344054]">
                            <p className="font-semibold text-[#14171a]">
                              {item.config.business.projectType === 'web-application'
                                ? 'Web App'
                                : 'Website'}
                            </p>
                            <p className="text-[#525c68]">
                              {item.config.business.industryLabel ?? item.config.business.industry}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs capitalize text-[#344054]">
                            {item.config.website.structure?.mode ?? 'single-page'}
                          </td>
                          <td className="px-5 py-4 text-xs capitalize text-[#344054]">
                            {item.config.contact.leadHandling?.mode ?? 'email'}
                          </td>
                          <td className="px-5 py-4 text-xs capitalize text-[#344054]">
                            {item.admin.packageTier}
                          </td>
                          <td className="px-5 py-4 text-xs capitalize text-[#344054]">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  PAYMENT_DOT[item.admin.paymentStatus] ?? 'bg-slate-400'
                                }`}
                              />
                              {item.admin.paymentStatus}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-xs capitalize text-[#344054]">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  DEPLOY_DOT[item.admin.deploymentStatus] ?? 'bg-slate-400'
                                }`}
                              />
                              {item.admin.deploymentStatus}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setView({ kind: 'client', clientId: item.clientId })
                              }
                              className="rounded-lg border border-[#d0d5dd] bg-white px-3 py-1.5 text-xs font-semibold text-[#14171a] hover:bg-[#f6f7f5]"
                            >
                              Open Workspace
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}

          {view.kind === 'create' ? (
            <ClientOnboardingWizard
              onCancel={() => setView({ kind: 'overview' })}
              onCreated={(created) => {
                setClients((prev) =>
                  [...prev.filter((c) => c.clientId !== created.clientId), created].sort(
                    (a, b) => a.clientId.localeCompare(b.clientId)
                  )
                );
                setView({ kind: 'client', clientId: created.clientId });
              }}
            />
          ) : null}

          {view.kind === 'client' && activeClient ? (
            <ClientWorkspace
              key={activeClient.clientId}
              client={activeClient}
              onBack={() => setView({ kind: 'overview' })}
              onUpdated={(updated) => {
                setClients((prev) =>
                  prev.map((item) =>
                    item.clientId === updated.clientId ? updated : item
                  )
                );
              }}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
