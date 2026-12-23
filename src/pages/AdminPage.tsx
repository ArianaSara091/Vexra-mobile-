import React, { useEffect, useState } from 'react';
import { Crown, Lock, Menu, Plus, ShieldCheck } from 'lucide-react';
import type { AdminOverview } from '../types';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/format';

export function AdminPage({
  onOpenDrawer,
  onNotify,
  onRefreshCurrentUser,
}: {
  onOpenDrawer: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onRefreshCurrentUser: () => void;
}) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const res = await api.getAdminOverview();
      setOverview(res);
    } catch (err: any) {
      onNotify(err.message || 'Could not load admin console', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overview) return;
    setSubmitting(true);
    try {
      if (overview.needsInitialClaim) {
        await api.claimAdmin(passcode);
        onNotify('Admin passcode saved and verified');
      } else {
        await api.verifyAdmin(passcode);
        onNotify('Admin access unlocked');
      }
      setPasscode('');
      await load();
    } catch (err: any) {
      onNotify(err.message || 'Verification failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePremium = async (userId: string, nextPremium: boolean) => {
    try {
      await api.adminUpdateUser(userId, { isPremium: nextPremium });
      await load();
      onRefreshCurrentUser();
      onNotify(nextPremium ? 'Premium granted' : 'Premium removed');
    } catch (err: any) {
      onNotify(err.message || 'Update failed', 'error');
    }
  };

  const handleGrantTokens = async (userId: string, delta: number) => {
    try {
      await api.adminUpdateUser(userId, { tokenDelta: delta });
      await load();
      onRefreshCurrentUser();
      onNotify(`Added ${delta} VEXRA Tokens`);
    } catch (err: any) {
      onNotify(err.message || 'Update failed', 'error');
    }
  };

  return (
    <div className="h-full overflow-y-auto vexra-scroll vexra-page">
      <header className="sticky top-0 z-20 flex items-center gap-2 px-4 lg:px-8 h-14 bg-[var(--bg-glass)] backdrop-blur-xl border-b border-[var(--border-subtle)] pt-safe">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open menu"
          className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="font-display font-bold text-lg text-[var(--text-primary)]">Admin Console</h1>
      </header>

      <div className="max-w-5xl mx-auto px-4 lg:px-8 py-5 pb-nav-safe lg:pb-10 space-y-6 animate-vexra-in">
        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--text-muted)]">Checking admin access…</div>
        ) : !overview?.verified ? (
          <form
            onSubmit={handleUnlock}
            className="max-w-md mx-auto rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-4 mt-4"
          >
            <div className="h-12 w-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center">
              {overview?.needsInitialClaim ? <ShieldCheck className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-[var(--text-primary)]">
                {overview?.needsInitialClaim ? 'Set up admin passcode' : 'Verify admin passcode'}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                {overview?.needsInitialClaim
                  ? 'No server admin passcode is configured yet. Create a passcode (minimum 8 characters) to lock this console, or set ADMIN_PASSCODE in server environment secrets.'
                  : 'Enter your server admin passcode to manage members, premium plans, tokens, and orders.'}
              </p>
            </div>
            <input
              type="password"
              required
              minLength={8}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={overview?.needsInitialClaim ? 'Create passcode (8+ chars)' : 'Enter passcode'}
              className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Verifying…' : overview?.needsInitialClaim ? 'Save & unlock' : 'Unlock console'}
            </button>
          </form>
        ) : (
          <>
            {overview.metrics && (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { label: 'Members', value: overview.metrics.totalUsers },
                  { label: 'Premium', value: overview.metrics.premiumUsers },
                  { label: 'Servers', value: overview.metrics.totalServers },
                  { label: 'Messages', value: overview.metrics.totalMessages },
                  { label: 'Orders', value: overview.metrics.totalOrders },
                  { label: 'Tokens Issued', value: overview.metrics.tokensInCirculation.toLocaleString() },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4"
                  >
                    <div className="text-xs text-[var(--text-muted)]">{m.label}</div>
                    <div className="text-2xl font-display font-bold text-[var(--text-primary)] mt-1 tabular-nums">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Members</h2>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {(overview.users || []).map((member) => (
                  <div
                    key={member.id}
                    className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {member.displayName} <span className="text-xs font-normal text-[var(--text-muted)]">@{member.username}</span>
                      </div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                        {member.email} · {member.role} · {member.tokens.toLocaleString()} tokens
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePremium(member.id, !member.isPremium)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 border cursor-pointer ${
                          member.isPremium
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <Crown className="h-3.5 w-3.5" />
                        <span>{member.isPremium ? 'Plus active' : 'Grant Plus'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGrantTokens(member.id, 500)}
                        className="px-3 py-1.5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>500</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Recent orders</h2>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {(overview.recentOrders || []).map((ord) => (
                  <div key={ord.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate">{ord.productName}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {ord.paymentMethod} · {formatRelativeTime(ord.createdAt)}
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                      {ord.amountDisplay}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
