import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { AccountStandingStatus, UserProfile } from '../types';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { Avatar } from './ui';

type AccountSubView =
  | 'overview'
  | 'username'
  | 'display-name'
  | 'email'
  | 'phone'
  | 'password'
  | 'security-keys'
  | 'backup-codes'
  | 'age-group'
  | 'standing';

function PasskeyIllustration({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'w-20 h-16 shrink-0' : 'w-44 h-36 mx-auto';
  return (
    <svg viewBox="0 0 180 140" className={cls} aria-hidden="true">
      {/* Sparkles */}
      <path d="M24 38 L27 30 L30 38 L38 41 L30 44 L27 52 L24 44 L16 41 Z" fill="#4ADE80" opacity="0.9" />
      <path d="M148 28 L151 20 L154 28 L162 31 L154 34 L151 42 L148 34 L140 31 Z" fill="#4ADE80" opacity="0.95" />
      <path d="M156 54 L158 49 L160 54 L165 56 L160 58 L158 63 L156 58 L151 56 Z" fill="#FACC15" opacity="0.9" />
      <path d="M36 96 L38 90 L40 96 L46 98 L40 100 L38 106 L36 100 L30 98 Z" fill="#C084FC" opacity="0.85" />
      <circle cx="132" cy="18" r="2.5" fill="#F472B6" />
      <circle cx="48" cy="24" r="2" fill="#FDE047" />
      {/* Lanyard strap */}
      <path
        d="M84 44 C64 20, 128 8, 126 30 C124 44, 102 48, 92 48"
        fill="none"
        stroke="#818CF8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Main ring */}
      <circle cx="88" cy="52" r="14" fill="none" stroke="#FACC15" strokeWidth="5.5" />
      {/* Gold key pointing down-left */}
      <g transform="translate(82 58) rotate(36)">
        <rect x="-4" y="0" width="8" height="46" rx="4" fill="#FACC15" />
        <rect x="-14" y="28" width="12" height="16" rx="3" fill="#EAB308" />
        <circle cx="-8" cy="36" r="2.5" fill="#111118" />
      </g>
      {/* Green code fob */}
      <g transform="translate(92 64) rotate(12)">
        <rect x="-8" y="2" width="16" height="44" rx="8" fill="#86EFAC" />
        <text x="0" y="31" textAnchor="middle" fill="#14532D" fontSize="11" fontWeight="700" transform="rotate(-90 0 26)">
          ****
        </text>
      </g>
      {/* Blue lens charm */}
      <g transform="translate(104 60) rotate(-14)">
        <line x1="0" y1="0" x2="0" y2="18" stroke="#6366F1" strokeWidth="3" />
        <circle cx="0" cy="30" r="14" fill="#6366F1" />
        <circle cx="0" cy="30" r="9.5" fill="#E0E7FF" />
      </g>
      {/* Gamepad charm */}
      <g transform="translate(124 58) rotate(-22)">
        <path
          d="M-18 -4 C-20 -12, 20 -12, 18 -4 L22 14 C23 20, 14 23, 10 17 L6 12 L-6 12 L-10 17 C-14 23, -23 20, -22 14 Z"
          fill="#E0E7FF"
        />
        <circle cx="-9" cy="2" r="2.5" fill="#818CF8" />
        <circle cx="9" cy="0" r="1.8" fill="#6366F1" />
        <circle cx="12" cy="4" r="1.8" fill="#6366F1" />
      </g>
    </svg>
  );
}

function VerifyEmailIllustration() {
  return (
    <div className="relative w-32 h-24 mx-auto flex items-center justify-center">
      <svg viewBox="0 0 128 96" className="w-32 h-24" aria-hidden="true">
        <g transform="rotate(-6 64 52)">
          <rect
            x="16"
            y="26"
            width="92"
            height="56"
            rx="8"
            fill="#FFFFFF"
            stroke="#111118"
            strokeWidth="3"
          />
          <path
            d="M20 32 L62 60 L104 32"
            fill="none"
            stroke="#111118"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M22 76 L50 54" stroke="#111118" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M102 76 L74 54" stroke="#111118" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      </svg>
      <span className="absolute top-1 right-2 h-11 w-11 rounded-xl bg-[#F25F5C] text-white text-xl font-bold flex items-center justify-center shadow-lg">
        1
      </span>
    </div>
  );
}

const STANDING_STEPS: Array<{ id: AccountStandingStatus; label: string }> = [
  { id: 'all-good', label: 'All good' },
  { id: 'limited', label: 'Limited' },
  { id: 'very-limited', label: 'Very limited' },
  { id: 'at-risk', label: 'At risk' },
  { id: 'suspended', label: 'Suspended' },
];

export function AccountSettingsView({
  user,
  onUserUpdate,
  onBack,
  onGoToBlockedSettings,
  onLogout,
  onNotify,
  unreadNotifications = 0,
}: {
  user: UserProfile;
  onUserUpdate: (next: UserProfile) => void;
  onBack: () => void;
  onGoToBlockedSettings: () => void;
  onLogout: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  unreadNotifications?: number;
}) {
  const [subView, setSubView] = useState<AccountSubView>('overview');
  const [busy, setBusy] = useState(false);

  // Username & Display Name state
  const [usernameDraft, setUsernameDraft] = useState(user.username);
  const [displayNameDraft, setDisplayNameDraft] = useState(user.displayName);

  // Email verify state
  const [emailNoticeShown, setEmailNoticeShown] = useState(false);

  // Phone state
  const [phoneDraft, setPhoneDraft] = useState(user.phone || '');

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  // Security keys state
  const [showAddKeyModal, setShowAddKeyModal] = useState(false);
  const [keyLabelDraft, setKeyLabelDraft] = useState('');

  // Backup codes state
  const [generatedCodes, setGeneratedCodes] = useState<string[] | null>(null);

  // Confirm disable / delete modal
  const [confirmAction, setConfirmAction] = useState<'disable' | 'delete' | null>(null);

  useEffect(() => {
    setUsernameDraft(user.username);
    setDisplayNameDraft(user.displayName);
    setPhoneDraft(user.phone || '');
  }, [user.username, user.displayName, user.phone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showAddKeyModal) setShowAddKeyModal(false);
      else if (confirmAction) setConfirmAction(null);
      else if (subView !== 'overview') setSubView('overview');
      else onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [subView, showAddKeyModal, confirmAction, onBack]);

  const handleBack = () => {
    if (subView === 'overview') {
      onBack();
    } else {
      setSubView('overview');
    }
  };

  const handleSaveUsername = async () => {
    const trimmed = usernameDraft.trim();
    if (!/^[a-zA-Z0-9_.]{2,32}$/.test(trimmed)) {
      onNotify('Please only use 2–32 numbers, letters, underscores _, or periods.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await api.updateUsername(trimmed);
      onUserUpdate(res.user);
      onNotify('Username updated');
      setSubView('overview');
    } catch (err: any) {
      onNotify(err.message || 'Could not update username', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDisplayName = async () => {
    const trimmed = displayNameDraft.trim();
    if (!trimmed) {
      onNotify('Display name cannot be empty.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await api.updateProfile({ displayName: trimmed });
      onUserUpdate(res.user);
      onNotify('Display name updated');
      setSubView('overview');
    } catch (err: any) {
      onNotify(err.message || 'Could not update display name', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePhone = async () => {
    setBusy(true);
    try {
      const res = await api.updatePhone(phoneDraft.trim());
      onUserUpdate(res.user);
      onNotify(phoneDraft.trim() ? 'Phone number updated' : 'Phone number removed');
      setSubView('overview');
    } catch (err: any) {
      onNotify(err.message || 'Could not update phone number', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRemovePhone = async () => {
    setBusy(true);
    try {
      const res = await api.updatePhone('');
      onUserUpdate(res.user);
      setPhoneDraft('');
      onNotify('Phone number removed');
      setSubView('overview');
    } catch (err: any) {
      onNotify(err.message || 'Could not remove phone number', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 8) {
      onNotify('New password must be at least 8 characters.', 'error');
      return;
    }
    if (user.hasPassword && !currentPassword) {
      onNotify('Enter your current password first.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await api.changePassword({
        ...(user.hasPassword ? { currentPassword } : {}),
        newPassword,
      });
      onUserUpdate(res.user);
      setCurrentPassword('');
      setNewPassword('');
      onNotify('Password updated');
      setSubView('overview');
    } catch (err: any) {
      onNotify(err.message || 'Could not update password', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggle2FA = async () => {
    const next = !user.twoFactorEnabled;
    setBusy(true);
    try {
      const res = await api.updateAccountSecurity({ twoFactorEnabled: next });
      onUserUpdate(res.user);
      onNotify(next ? 'Authenticator app enabled' : 'Authenticator app removed');
    } catch (err: any) {
      onNotify(err.message || 'Could not update authenticator setting', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSmsBackup = async () => {
    const next = !user.smsBackupEnabled;
    setBusy(true);
    try {
      const res = await api.updateAccountSecurity({ smsBackupEnabled: next });
      onUserUpdate(res.user);
      onNotify(next ? 'SMS Backup Authentication enabled' : 'SMS Backup Authentication disabled');
    } catch (err: any) {
      onNotify(err.message || 'Could not update SMS backup', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSecurityKey = async () => {
    const label = keyLabelDraft.trim();
    if (!label) {
      onNotify('Enter a label for your passkey or security key.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await api.addSecurityKey(label);
      onUserUpdate(res.user);
      setKeyLabelDraft('');
      setShowAddKeyModal(false);
      onNotify('Security key added');
    } catch (err: any) {
      onNotify(err.message || 'Could not add security key', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveSecurityKey = async (keyId: string) => {
    setBusy(true);
    try {
      const res = await api.removeSecurityKey(keyId);
      onUserUpdate(res.user);
      onNotify('Security key removed');
    } catch (err: any) {
      onNotify(err.message || 'Could not remove security key', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateBackupCodes = async () => {
    setBusy(true);
    try {
      const res = await api.generateBackupCodes();
      onUserUpdate(res.user);
      setGeneratedCodes(res.codes);
      onNotify('Generated 8 new backup codes');
    } catch (err: any) {
      onNotify(err.message || 'Could not generate backup codes', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAccountAction = async () => {
    if (!confirmAction) return;
    setBusy(true);
    try {
      if (confirmAction === 'disable') {
        await api.disableAccount();
        onNotify('Account disabled. Sign back in anytime to reactivate.');
      } else {
        await api.deleteAccount();
        onNotify('Account deleted.');
      }
      setConfirmAction(null);
      onLogout();
    } catch (err: any) {
      onNotify(err.message || 'Action could not be completed', 'error');
      setConfirmAction(null);
    } finally {
      setBusy(false);
    }
  };

  const securityKeys = user.securityKeys || [];
  const standing: AccountStandingStatus = user.accountStatus || 'all-good';
  const standingIndex = Math.max(
    0,
    STANDING_STEPS.findIndex((s) => s.id === standing)
  );
  const standingLabel = STANDING_STEPS[standingIndex]?.label || 'All good';
  const ageGroupLabel = user.ageGroup === 'teen' ? 'Teen' : 'Adult';

  const headerTitle: Record<AccountSubView, string> = {
    overview: 'Account',
    username: 'Username',
    'display-name': 'Display Name',
    email: '',
    phone: '',
    password: 'Password',
    'security-keys': 'Security Keys and Passkeys',
    'backup-codes': 'Backup Codes',
    'age-group': 'Age Group',
    standing: 'Account Standing',
  };

  const useCloseHeader = subView === 'email' || subView === 'phone';
  const canSubmitPassword =
    newPassword.length >= 8 && (!user.hasPassword || currentPassword.length > 0) && !busy;

  return (
    <div className="h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 shrink-0 bg-[var(--bg-canvas)]/95 backdrop-blur-xl border-b border-[var(--border-subtle)] pt-safe">
        <div className="max-w-[600px] mx-auto px-4 h-14 flex items-center justify-between gap-2">
          {subView === 'security-keys' ? (
            <>
              <button
                type="button"
                onClick={handleBack}
                aria-label="Back"
                className="h-9 w-9 -ml-1.5 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h1 className="font-display font-bold text-[17px] text-[var(--text-primary)] truncate">
                Security Keys and Passkeys
              </h1>
              <button
                type="button"
                onClick={() => setShowAddKeyModal(true)}
                className="px-2 py-1.5 text-[15px] font-semibold text-[#7AA2FF] hover:text-[#9BB8FF] cursor-pointer"
              >
                Add
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label={useCloseHeader ? 'Close' : 'Back'}
                  className="relative h-9 px-1.5 -ml-1.5 rounded-full inline-flex items-center text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  {useCloseHeader ? <X className="h-6 w-6" /> : <ArrowLeft className="h-5 w-5" />}
                  {!useCloseHeader && unreadNotifications > 0 && (
                    <span className="absolute -bottom-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </span>
                  )}
                </button>
                {headerTitle[subView] && (
                  <h1 className="font-display font-bold text-lg text-[var(--text-primary)] truncate">
                    {headerTitle[subView]}
                  </h1>
                )}
              </div>
              {subView === 'username' && (
                <button
                  type="button"
                  onClick={handleSaveUsername}
                  disabled={busy || usernameDraft.trim() === user.username}
                  className="px-3 py-1.5 rounded-full text-sm font-semibold text-[#7AA2FF] disabled:text-[var(--text-muted)] cursor-pointer disabled:cursor-default"
                >
                  {busy ? 'Saving…' : 'Save'}
                </button>
              )}
              {subView === 'display-name' && (
                <button
                  type="button"
                  onClick={handleSaveDisplayName}
                  disabled={busy || !displayNameDraft.trim() || displayNameDraft.trim() === user.displayName}
                  className="px-3 py-1.5 rounded-full text-sm font-semibold text-[#7AA2FF] disabled:text-[var(--text-muted)] cursor-pointer disabled:cursor-default"
                >
                  {busy ? 'Saving…' : 'Save'}
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto vexra-scroll">
        <div className="max-w-[600px] mx-auto px-4 py-4 pb-nav-safe lg:pb-12 space-y-5 animate-vexra-in">
          {/* ============== OVERVIEW ============== */}
          {subView === 'overview' && (
            <>
              {/* Info banner */}
              <div className="rounded-xl border border-[#3B82F6]/60 bg-[#3B82F6]/[0.06] px-3.5 py-3 flex items-center gap-2.5 text-[13px] leading-snug">
                <span className="h-5 w-5 rounded-full bg-[#3B82F6] text-[#09090D] flex items-center justify-center shrink-0">
                  <Info className="h-3.5 w-3.5 stroke-[2.5]" />
                </span>
                <span className="text-[var(--text-secondary)]">
                  Looking for accounts you&apos;ve blocked or ignored?{' '}
                  <button
                    type="button"
                    onClick={onGoToBlockedSettings}
                    className="text-[#60A5FA] hover:underline font-medium cursor-pointer"
                  >
                    Go to settings
                  </button>
                </span>
              </div>

              {/* Account Information */}
              <section className="space-y-2">
                <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                  Account Information
                </h2>
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSubView('username')}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[var(--text-primary)]">Username</span>
                    <span className="flex-1 text-right text-[14px] text-[var(--text-muted)] truncate">
                      {user.username}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('display-name')}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[var(--text-primary)]">Display Name</span>
                    <span className="flex-1 text-right text-[14px] text-[var(--text-muted)] truncate">
                      {user.displayName}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailNoticeShown(false);
                      setSubView('email');
                    }}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[var(--text-primary)]">Email</span>
                    <span className="flex-1 text-right text-[14px] text-[var(--text-muted)] truncate">
                      {user.email}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('phone')}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[var(--text-primary)]">Phone</span>
                    <span className="flex-1 text-right text-[14px] text-[var(--text-muted)] truncate tabular-nums">
                      {user.phone || 'None'}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                </div>
              </section>

              {/* Passkey Promo Card */}
              <div className="rounded-2xl border border-[#5865F2]/70 bg-[#5865F2]/[0.06] p-4 flex items-center gap-3">
                <PasskeyIllustration size="sm" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="font-display font-bold text-[17px] leading-tight text-[var(--text-primary)]">
                    Forget about your password
                  </div>
                  <p className="text-[13px] text-[var(--text-muted)] leading-snug">
                    Add a passkey and login with a single tap.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubView('security-keys')}
                    className="mt-1 inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#5865F2] hover:bg-[#4b57dc] text-white text-[13px] font-semibold cursor-pointer"
                  >
                    Get started
                  </button>
                </div>
              </div>

              {/* How you sign into your account */}
              <section className="space-y-2">
                <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                  How you sign into your account
                </h2>
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSubView('password')}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                      Password
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('security-keys')}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                      Security Keys
                    </span>
                    <span className="text-[14px] text-[var(--text-muted)] tabular-nums">
                      {securityKeys.length} added
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedCodes(null);
                      setSubView('backup-codes');
                    }}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                      View Backup Codes
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleToggle2FA}
                    className="w-full min-h-[54px] px-4 flex items-center text-left hover:bg-[var(--bg-hover)] cursor-pointer disabled:opacity-60"
                  >
                    <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                      {user.twoFactorEnabled ? 'Remove Authenticator App' : 'Enable Authenticator App'}
                    </span>
                  </button>
                  <div className="min-h-[54px] px-4 flex items-center justify-between gap-3">
                    <span className="text-[15px] font-medium text-[var(--text-primary)]">
                      SMS Backup Authentication
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(user.smsBackupEnabled)}
                      aria-label="SMS Backup Authentication"
                      disabled={busy}
                      onClick={handleToggleSmsBackup}
                      className={`relative inline-flex h-[30px] w-[50px] shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                        user.smsBackupEnabled
                          ? 'bg-[#5865F2] border-[#5865F2]'
                          : 'bg-[#1D1D24] border-white/15'
                      }`}
                    >
                      <span
                        className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${
                          user.smsBackupEnabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </section>

              {/* Account Status */}
              <section className="space-y-2">
                <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                  Account Status
                </h2>
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSubView('age-group')}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                      Age Group
                    </span>
                    <span className="text-[14px] text-[var(--text-muted)]">{ageGroupLabel}</span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('standing')}
                    className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                      Account Standing
                    </span>
                    <span
                      className={`text-[14px] ${
                        standing === 'all-good' ? 'text-[var(--text-muted)]' : 'text-amber-400'
                      }`}
                    >
                      {standingLabel}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                </div>
              </section>

              {/* Account Management */}
              <section className="space-y-2">
                <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                  Account Management
                </h2>
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setConfirmAction('disable')}
                    className="w-full min-h-[54px] px-4 flex items-center text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[var(--text-primary)]">
                      Disable Account
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction('delete')}
                    className="w-full min-h-[54px] px-4 flex items-center text-left hover:bg-rose-500/10 cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[#F26D6D]">Delete Account</span>
                  </button>
                </div>
              </section>
            </>
          )}

          {/* ============== USERNAME ============== */}
          {subView === 'username' && (
            <div className="space-y-2 pt-1">
              <label
                htmlFor="account-username-input"
                className="block text-[13px] font-semibold text-[var(--text-muted)]"
              >
                Username
              </label>
              <input
                id="account-username-input"
                type="text"
                autoFocus
                autoCapitalize="none"
                autoCorrect="off"
                maxLength={32}
                value={usernameDraft}
                onChange={(e) => setUsernameDraft(e.target.value)}
                className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] px-4 py-3.5 text-[15px] text-[var(--text-primary)] focus:outline-none focus:border-[#5865F2]"
              />
              <p className="text-[13px] text-[var(--text-secondary)] pt-0.5">
                Please only use numbers, letters, underscores _ , or periods.
              </p>
            </div>
          )}

          {/* ============== DISPLAY NAME ============== */}
          {subView === 'display-name' && (
            <div className="space-y-2 pt-1">
              <label
                htmlFor="account-displayname-input"
                className="block text-[13px] font-semibold text-[var(--text-muted)]"
              >
                Display Name
              </label>
              <input
                id="account-displayname-input"
                type="text"
                autoFocus
                maxLength={40}
                value={displayNameDraft}
                onChange={(e) => setDisplayNameDraft(e.target.value)}
                className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] px-4 py-3.5 text-[15px] text-[var(--text-primary)] focus:outline-none focus:border-[#5865F2]"
              />
              <p className="text-[13px] text-[var(--text-secondary)] pt-0.5">
                This is how others see you across VEXRA. You can also customize per-server names inside Edit Profile.
              </p>
            </div>
          )}

          {/* ============== VERIFY EMAIL ============== */}
          {subView === 'email' && (
            <div className="pt-10 px-1 flex flex-col items-center text-center space-y-4">
              <VerifyEmailIllustration />
              <h2 className="font-display font-bold text-2xl text-[var(--text-primary)]">
                Verify Email
              </h2>
              <p className="text-[14px] text-[var(--text-secondary)] max-w-sm leading-relaxed">
                We&apos;ll need to verify your old email address,{' '}
                <span className="font-semibold text-[var(--text-primary)]">{user.email}</span>, in order
                to change it.
              </p>
              <p className="text-[14px] text-[var(--text-secondary)] max-w-sm leading-relaxed">
                Lost access to your email? Please contact your email provider to regain access.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmailNoticeShown(true);
                  onNotify('Email delivery requires an email provider in this preview.', 'info');
                }}
                className="w-full mt-2 min-h-[48px] rounded-xl bg-[#5865F2] hover:bg-[#4b57dc] text-white text-[15px] font-semibold cursor-pointer"
              >
                Send Verification Code
              </button>
              {emailNoticeShown && (
                <div className="w-full rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-left text-[13px] text-amber-200 leading-relaxed">
                  No email delivery service (SMTP/provider) is configured in this preview environment, so no
                  verification code was sent to <span className="font-semibold">{user.email}</span>.
                </div>
              )}
            </div>
          )}

          {/* ============== PHONE NUMBER ============== */}
          {subView === 'phone' && (
            <div className="pt-2 space-y-4">
              <h2 className="font-display font-bold text-2xl text-center text-[var(--text-primary)]">
                Update your phone number
              </h2>
              <div className="space-y-1.5 pt-2">
                <label
                  htmlFor="account-phone-input"
                  className="block text-[13px] font-semibold text-[var(--text-muted)]"
                >
                  New Phone Number
                </label>
                <div className="relative">
                  <input
                    id="account-phone-input"
                    type="tel"
                    inputMode="tel"
                    autoFocus
                    placeholder="+14155550123"
                    value={phoneDraft}
                    onChange={(e) => setPhoneDraft(e.target.value)}
                    className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] pl-4 pr-11 py-3.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#5865F2] tabular-nums"
                  />
                  {phoneDraft && (
                    <button
                      type="button"
                      aria-label="Clear phone number"
                      onClick={() => setPhoneDraft('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white/15 text-[var(--text-primary)] flex items-center justify-center hover:bg-white/25 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSavePhone}
                  className="w-full min-h-[48px] rounded-xl bg-[#5865F2] hover:bg-[#4b57dc] disabled:opacity-50 text-white text-[15px] font-semibold cursor-pointer"
                >
                  {busy ? 'Saving…' : 'Next'}
                </button>
                <button
                  type="button"
                  disabled={busy || !user.phone}
                  onClick={handleRemovePhone}
                  className="w-full min-h-[48px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] disabled:opacity-45 text-[var(--text-primary)] text-[15px] font-semibold cursor-pointer"
                >
                  Remove Phone Number
                </button>
              </div>
            </div>
          )}

          {/* ============== PASSWORD ============== */}
          {subView === 'password' && (
            <div className="pt-2 space-y-5">
              <div className="text-center space-y-1.5">
                <h2 className="font-display font-bold text-2xl text-[var(--text-primary)]">
                  Update your password
                </h2>
                <p className="text-[14px] text-[var(--text-secondary)]">
                  {user.hasPassword
                    ? 'Please enter your existing password and your new password.'
                    : 'Set a password for this account (minimum 8 characters).'}
                </p>
              </div>

              <div className="space-y-4">
                {user.hasPassword && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="account-current-pw"
                      className="block text-[13px] font-semibold text-[var(--text-muted)]"
                    >
                      Current Password <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="account-current-pw"
                        type={showCurrentPw ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] pl-4 pr-11 py-3.5 text-[15px] text-[var(--text-primary)] focus:outline-none focus:border-[#5865F2]"
                      />
                      <button
                        type="button"
                        aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                        onClick={() => setShowCurrentPw((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="account-new-pw"
                    className="block text-[13px] font-semibold text-[var(--text-muted)]"
                  >
                    New Password <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="account-new-pw"
                      type={showNewPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] pl-4 pr-11 py-3.5 text-[15px] text-[var(--text-primary)] focus:outline-none focus:border-[#5865F2]"
                    />
                    <button
                      type="button"
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                      onClick={() => setShowNewPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {newPassword.length > 0 && newPassword.length < 8 && (
                    <p className="text-xs text-rose-400 pt-0.5">Use at least 8 characters.</p>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={!canSubmitPassword}
                onClick={handleChangePassword}
                className="w-full min-h-[48px] rounded-xl bg-[#5865F2] hover:bg-[#4b57dc] disabled:bg-[#5865F2]/40 disabled:text-white/60 text-white text-[15px] font-semibold cursor-pointer disabled:cursor-not-allowed"
              >
                {busy ? 'Updating…' : 'Change Password'}
              </button>
            </div>
          )}

          {/* ============== SECURITY KEYS & PASSKEYS ============== */}
          {subView === 'security-keys' && (
            <div className="pt-4 space-y-6">
              <div className="text-center space-y-3">
                <PasskeyIllustration size="md" />
                <p className="text-[14px] text-[var(--text-muted)] max-w-xs mx-auto leading-relaxed">
                  Secure your account by adding a Passkey or another supported security key.
                </p>
              </div>

              {securityKeys.length > 0 && (
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                  {securityKeys.map((key) => (
                    <div key={key.id} className="px-4 py-3.5 flex items-center gap-3">
                      <span className="h-9 w-9 rounded-xl bg-[#5865F2]/15 text-[#A5B4FC] flex items-center justify-center shrink-0">
                        <KeyRound className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-medium text-[var(--text-primary)] truncate">
                          {key.label}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          Added {formatRelativeTime(key.addedAt)}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Remove ${key.label}`}
                        onClick={() => handleRemoveSecurityKey(key.id)}
                        className="h-9 w-9 rounded-full flex items-center justify-center text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-center text-xs text-[var(--text-muted)] px-4 leading-relaxed">
                Preview note: Saved entries store key labels on your account. Hardware WebAuthn ceremonies
                require a production domain configuration.
              </p>
            </div>
          )}

          {/* ============== BACKUP CODES ============== */}
          {subView === 'backup-codes' && (
            <div className="pt-2 space-y-5">
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2">
                <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold text-sm">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>Single-use recovery codes</span>
                </div>
                <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                  Keep these backup codes somewhere safe. Each code can be used once to regain access if you
                  lose your authenticator device.
                  {(user.backupCodesCount || 0) > 0 && !generatedCodes
                    ? ` You currently have ${user.backupCodesCount} active codes stored securely.`
                    : ''}
                </p>
              </div>

              {generatedCodes && (
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {generatedCodes.map((code) => (
                      <div
                        key={code}
                        className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3 py-2.5 text-center font-mono text-sm text-[var(--text-primary)] tracking-wider"
                      >
                        {code}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(generatedCodes.join('\n'));
                        onNotify('Backup codes copied');
                      } catch {
                        onNotify('Select and copy the codes manually', 'info');
                      }
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-sm font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                    <span>Copy All Codes</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={handleGenerateBackupCodes}
                className="w-full min-h-[48px] rounded-xl bg-[#5865F2] hover:bg-[#4b57dc] disabled:opacity-50 text-white text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
                <span>
                  {(user.backupCodesCount || 0) > 0 ? 'Regenerate Backup Codes' : 'Generate Backup Codes'}
                </span>
              </button>
            </div>
          )}

          {/* ============== AGE GROUP ============== */}
          {subView === 'age-group' && (
            <div className="pt-2 space-y-2.5">
              <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">
                {user.ageGroup === 'teen'
                  ? 'You are in the teen age group'
                  : 'You are in the adult age group'}
              </h2>
              <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
                {user.ageGroup === 'teen' ? (
                  'Your account uses default teen safety filters across communities and direct messages.'
                ) : (
                  <>
                    You&apos;re in the adult age group (18+) and have access to{' '}
                    <button
                      type="button"
                      onClick={() => onNotify('Manage content visibility in Content & Social.', 'info')}
                      className="text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      age-restricted content, spaces, and settings
                    </button>
                    .
                  </>
                )}
              </p>
            </div>
          )}

          {/* ============== ACCOUNT STANDING ============== */}
          {subView === 'standing' && (
            <div className="pt-6 space-y-6 text-center">
              <div className="flex justify-center">
                <div className="rounded-full p-0.5 ring-1 ring-white/10">
                  <Avatar name={user.displayName} src={user.avatarUrl} size="xl" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="font-display font-bold text-2xl text-[var(--text-primary)]">
                  Your account is{' '}
                  <span className={standing === 'all-good' ? 'text-[#2DD487]' : 'text-amber-400'}>
                    {standingLabel.toLowerCase()}
                  </span>
                </h2>
                <p className="text-[14px] text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
                  Thank you for upholding VEXRA&apos;s{' '}
                  <button
                    type="button"
                    onClick={() => onNotify('VEXRA Terms of Service are in good standing.', 'info')}
                    className="text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    Terms of Service
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => onNotify('Keep conversations respectful across all communities.', 'info')}
                    className="text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    Community Guidelines
                  </button>
                  . If you have a violation, it will appear here.
                </p>
              </div>

              {/* 5-step horizontal status stepper */}
              <div className="pt-2 px-1">
                <div className="relative flex items-start justify-between">
                  <div className="absolute left-5 right-5 top-3.5 h-[2px] bg-white/10" aria-hidden="true" />
                  {STANDING_STEPS.map((step, idx) => {
                    const isActive = idx === standingIndex;
                    return (
                      <div key={step.id} className="relative z-10 flex flex-col items-center gap-2 w-1/5">
                        {isActive ? (
                          <span
                            className={`h-7 w-7 rounded-full flex items-center justify-center shadow ${
                              standing === 'all-good'
                                ? 'bg-[#2DD487] text-[#052E1A]'
                                : 'bg-amber-400 text-[#1A1200]'
                            }`}
                          >
                            <Check className="h-4 w-4 stroke-[3]" />
                          </span>
                        ) : (
                          <span className="mt-1.5 h-4 w-4 rounded-full bg-[#09090D] border-2 border-white/15" />
                        )}
                        <span
                          className={`text-[11px] font-medium leading-tight ${
                            isActive
                              ? standing === 'all-good'
                                ? 'text-[#2DD487]'
                                : 'text-amber-400'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Security Key Modal */}
      {showAddKeyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setShowAddKeyModal(false)}
        >
          <div
            className="w-full max-w-[340px] rounded-2xl bg-[#16161F] border border-white/10 p-5 space-y-4 text-white animate-vexra-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="font-display font-bold text-lg">Add Passkey or Security Key</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Give this key a recognizable name (for example, &ldquo;iPhone Face ID&rdquo; or &ldquo;YubiKey&rdquo;).
              </p>
            </div>
            <input
              type="text"
              autoFocus
              maxLength={48}
              value={keyLabelDraft}
              onChange={(e) => setKeyLabelDraft(e.target.value)}
              placeholder="iPhone Face ID"
              className="w-full rounded-xl bg-[#0D0D14] border border-white/15 px-3.5 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#5865F2]"
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddKeyModal(false)}
                className="flex-1 min-h-[42px] rounded-xl bg-white/8 hover:bg-white/12 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !keyLabelDraft.trim()}
                onClick={handleAddSecurityKey}
                className="flex-1 min-h-[42px] rounded-xl bg-[#5865F2] hover:bg-[#4b57dc] disabled:opacity-50 text-sm font-semibold cursor-pointer"
              >
                {busy ? 'Saving…' : 'Save Key'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Disable / Delete Account Modal */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setConfirmAction(null)}
        >
          <div
            className="w-full max-w-[340px] rounded-2xl bg-[#16161F] border border-white/10 p-5 space-y-4 text-white animate-vexra-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="font-display font-bold text-lg">
                {confirmAction === 'disable' ? 'Disable Account?' : 'Delete Account?'}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {confirmAction === 'disable'
                  ? 'You will be signed out of all active sessions. You can reactivate anytime by signing back in.'
                  : 'This permanently removes your account, friendships, and active sessions. This cannot be undone.'}
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 min-h-[42px] rounded-xl bg-white/8 hover:bg-white/12 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmAccountAction}
                className={`flex-1 min-h-[42px] rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 ${
                  confirmAction === 'delete'
                    ? 'bg-rose-500 hover:bg-rose-600 text-white'
                    : 'bg-[#5865F2] hover:bg-[#4b57dc] text-white'
                }`}
              >
                {busy ? 'Working…' : confirmAction === 'disable' ? 'Disable' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
