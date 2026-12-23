import React, { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  Bell,
  ChevronRight,
  Copy,
  Film,
  Gem,
  Gift,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Info,
  KeyRound,
  Languages,
  LogOut,
  MessageSquareMore,
  Mic,
  MonitorSmartphone,
  Palette,
  Puzzle,
  QrCode,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Trophy,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import type { AppTheme, NavPage, SessionRecord, UserProfile, UserSettings } from '../types';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { Avatar, SwitchRow, VexraLogo } from '../components/ui';
import { AccountSettingsView } from '../components/AccountSettingsView';
import { ContentSocialSettingsView } from '../components/ContentSocialSettingsView';
import { AppUpdatesView } from '../components/AppUpdatesView';

type SettingsSubPage =
  | null
  | 'account'
  | 'content-social'
  | 'data-privacy'
  | 'family-center'
  | 'authorized-apps'
  | 'devices'
  | 'connections'
  | 'clips'
  | 'voice'
  | 'appearance'
  | 'accessibility'
  | 'language'
  | 'chat'
  | 'typing-indicator'
  | 'web-browser'
  | 'notifications'
  | 'app-icon'
  | 'advanced'
  | 'support'
  | 'acknowledgements'
  | 'whats-new'
  | 'app-updates';

interface SettingsRow {
  id: string;
  label: string;
  value?: string;
  icon: React.ComponentType<{ className?: string }>;
  onPress: () => void;
  keywords?: string;
}

export function SettingsPage({
  user,
  onUserUpdate,
  onNavigate,
  onLogout,
  onNotify,
  onOpenDrawer: _onOpenDrawer,
  unreadNotifications = 0,
}: {
  user: UserProfile;
  onUserUpdate: (next: UserProfile) => void;
  onNavigate: (page: NavPage) => void;
  onLogout: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onOpenDrawer: () => void;
  unreadNotifications?: number;
}) {
  const [search, setSearch] = useState('');
  const [activeSubPage, setActiveSubPage] = useState<SettingsSubPage>(null);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'Voice Activity' | 'Push to Talk'>('Voice Activity');
  const [selectedLang, setSelectedLang] = useState('English, US');
  const [selectedIcon, setSelectedIcon] = useState('Obsidian Violet');

  const loadSessions = async () => {
    try {
      const res = await api.getSessions();
      setSessions(res.sessions);
    } catch {
      // handled silently
    }
  };

  useEffect(() => {
    if (activeSubPage === 'devices') loadSessions();
  }, [activeSubPage]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeSubPage === 'account' || activeSubPage === 'content-social') return;
      if (showQrModal) setShowQrModal(false);
      else if (activeSubPage) setActiveSubPage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSubPage, showQrModal]);

  const patchSettings = async (patch: Partial<UserSettings>) => {
    setSaving(true);
    try {
      const res = await api.updateSettings(patch);
      onUserUpdate(res.user);
    } catch (err: any) {
      onNotify(err.message || 'Could not save setting', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeSession = async (id: string) => {
    try {
      const res = await api.revokeSession(id);
      if (res.revokedCurrent) {
        onLogout();
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== id));
      onNotify('Device signed out');
    } catch (err: any) {
      onNotify(err.message || 'Could not revoke session', 'error');
    }
  };

  const handleRestorePurchases = async () => {
    setRestoring(true);
    try {
      const res = await api.me();
      onUserUpdate(res.user);
      onNotify(
        res.user.isPremium
          ? `Membership verified: ${res.user.premiumTier === 'pro' ? 'Pro Studio' : 'VEXRA Plus'}`
          : 'Purchases synced with your account'
      );
    } catch (err: any) {
      onNotify(err.message || 'Could not sync purchases', 'error');
    } finally {
      setRestoring(false);
    }
  };

  const themeLabel =
    user.settings.theme === 'obsidian'
      ? 'Onyx'
      : user.settings.theme === 'midnight'
        ? 'Midnight'
        : 'Light';

  const groups: Array<{ title: string; rows: SettingsRow[] }> = useMemo(
    () => [
      {
        title: 'Account Settings',
        rows: [
          {
            id: 'account',
            label: 'Account',
            icon: UserCircle2,
            keywords: 'email username password security 2fa profile',
            onPress: () => setActiveSubPage('account'),
          },
          {
            id: 'content-social',
            label: 'Content & Social',
            icon: Users,
            keywords: 'dm friends messages requests social',
            onPress: () => setActiveSubPage('content-social'),
          },
          {
            id: 'data-privacy',
            label: 'Data & Privacy',
            icon: Shield,
            keywords: 'privacy online status read receipts',
            onPress: () => setActiveSubPage('data-privacy'),
          },
          {
            id: 'family-center',
            label: 'Family Center',
            icon: Users,
            keywords: 'safety teen parent',
            onPress: () => setActiveSubPage('family-center'),
          },
          {
            id: 'authorized-apps',
            label: 'Authorized Apps',
            icon: KeyRound,
            keywords: 'oauth integrations permissions',
            onPress: () => setActiveSubPage('authorized-apps'),
          },
          {
            id: 'devices',
            label: 'Devices',
            icon: MonitorSmartphone,
            keywords: 'sessions login active devices sign out',
            onPress: () => setActiveSubPage('devices'),
          },
          {
            id: 'connections',
            label: 'Connections',
            icon: Puzzle,
            keywords: 'links social profile',
            onPress: () => setActiveSubPage('connections'),
          },
          {
            id: 'clips',
            label: 'Clips',
            icon: Film,
            keywords: 'video media capture',
            onPress: () => setActiveSubPage('clips'),
          },
          {
            id: 'scan-qr',
            label: 'Scan QR Code',
            icon: QrCode,
            keywords: 'qr invite friend link',
            onPress: () => setShowQrModal(true),
          },
        ],
      },
      {
        title: 'Billing Settings',
        rows: [
          {
            id: 'shop',
            label: 'Shop',
            icon: Store,
            keywords: 'store themes badges tokens buy',
            onPress: () => onNavigate('shop'),
          },
          {
            id: 'quests',
            label: 'Quests',
            icon: Trophy,
            keywords: 'rewards streak dashboard',
            onPress: () => onNavigate('dashboard'),
          },
          {
            id: 'manage-plus',
            label: 'Manage Plus',
            value: user.isPremium ? (user.premiumTier === 'pro' ? 'Pro' : 'Plus') : undefined,
            icon: Sparkles,
            keywords: 'subscription nitro premium billing',
            onPress: () => onNavigate('shop'),
          },
          {
            id: 'server-boost',
            label: 'Server Boost',
            icon: Gem,
            keywords: 'boost server perks',
            onPress: () => onNavigate('shop'),
          },
          {
            id: 'gift-inventory',
            label: 'Gift Inventory',
            value: user.ownedItems.length > 0 ? String(user.ownedItems.length) : undefined,
            icon: Gift,
            keywords: 'items owned gifts',
            onPress: () => onNavigate('shop'),
          },
          {
            id: 'restore-purchases',
            label: restoring ? 'Restoring…' : 'Restore Purchases',
            icon: RefreshCw,
            keywords: 'sync restore subscription store',
            onPress: handleRestorePurchases,
          },
        ],
      },
      {
        title: 'App Settings',
        rows: [
          {
            id: 'voice',
            label: 'Voice',
            value: voiceMode,
            icon: Mic,
            keywords: 'audio microphone push to talk',
            onPress: () => setActiveSubPage('voice'),
          },
          {
            id: 'appearance',
            label: 'Appearance',
            value: themeLabel,
            icon: Palette,
            keywords: 'theme dark onyx light midnight',
            onPress: () => setActiveSubPage('appearance'),
          },
          {
            id: 'accessibility',
            label: 'Accessibility',
            icon: Accessibility,
            keywords: 'motion reduced contrast',
            onPress: () => setActiveSubPage('accessibility'),
          },
          {
            id: 'language',
            label: 'Language',
            value: selectedLang,
            icon: Languages,
            keywords: 'locale english romana',
            onPress: () => setActiveSubPage('language'),
          },
          {
            id: 'chat',
            label: 'Chat',
            icon: ImageIcon,
            keywords: 'compact messages media',
            onPress: () => setActiveSubPage('chat'),
          },
          {
            id: 'typing-indicator',
            label: 'Typing Indicator',
            icon: MessageSquareMore,
            keywords: 'typing receipts dm',
            onPress: () => setActiveSubPage('typing-indicator'),
          },
          {
            id: 'web-browser',
            label: 'Web Browser',
            icon: Globe,
            keywords: 'links external safari',
            onPress: () => setActiveSubPage('web-browser'),
          },
          {
            id: 'notifications',
            label: 'Notifications',
            icon: Bell,
            keywords: 'alerts sound mentions dms',
            onPress: () => setActiveSubPage('notifications'),
          },
          {
            id: 'app-icon',
            label: 'App Icon',
            icon: Sparkles,
            keywords: 'icon badge logo',
            onPress: () => setActiveSubPage('app-icon'),
          },
          {
            id: 'advanced',
            label: 'Advanced',
            icon: SettingsIcon,
            keywords: 'admin console timeout session',
            onPress: () => setActiveSubPage('advanced'),
          },
        ],
      },
      {
        title: 'Support',
        rows: [
          {
            id: 'support',
            label: 'Support',
            icon: HelpCircle,
            keywords: 'help faq contact',
            onPress: () => setActiveSubPage('support'),
          },
          {
            id: 'acknowledgements',
            label: 'Acknowledgements',
            icon: Info,
            keywords: 'credits licenses about',
            onPress: () => setActiveSubPage('acknowledgements'),
          },
          {
            id: 'app-updates',
            label: 'App Updates',
            icon: RefreshCw,
            keywords: 'software update version latest check install',
            onPress: () => setActiveSubPage('app-updates'),
          },
        ],
      },
      {
        title: "What's New",
        rows: [
          {
            id: 'whats-new',
            label: "What's New",
            icon: Info,
            keywords: 'changelog updates release',
            onPress: () => setActiveSubPage('whats-new'),
          },
        ],
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, themeLabel, voiceMode, selectedLang, restoring]
  );

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        rows: g.rows.filter(
          (r) =>
            r.label.toLowerCase().includes(q) ||
            (r.value && r.value.toLowerCase().includes(q)) ||
            (r.keywords && r.keywords.toLowerCase().includes(q))
        ),
      }))
      .filter((g) => g.rows.length > 0);
  }, [groups, search]);

  const subPageTitles: Record<Exclude<SettingsSubPage, null>, string> = {
    account: 'Account',
    'content-social': 'Content & Social',
    'data-privacy': 'Data & Privacy',
    'family-center': 'Family Center',
    'authorized-apps': 'Authorized Apps',
    devices: 'Devices',
    connections: 'Connections',
    clips: 'Clips',
    voice: 'Voice',
    appearance: 'Appearance',
    accessibility: 'Accessibility',
    language: 'Language',
    chat: 'Chat',
    'typing-indicator': 'Typing Indicator',
    'web-browser': 'Web Browser',
    notifications: 'Notifications',
    'app-icon': 'App Icon',
    advanced: 'Advanced',
    support: 'Support',
    acknowledgements: 'Acknowledgements',
    'whats-new': "What's New",
    'app-updates': 'App Updates',
  };

  const themeOptions: Array<{ id: AppTheme; label: string; description: string; preview: string }> = [
    { id: 'obsidian', label: 'Onyx', description: 'Pure deep charcoal canvas.', preview: '#08080b' },
    { id: 'midnight', label: 'Midnight', description: 'Cool dark indigo base.', preview: '#0b0e17' },
    { id: 'light', label: 'Light', description: 'Clean daytime contrast.', preview: '#f5f5f8' },
  ];

  const inviteLink =
    typeof window === 'undefined'
      ? `https://vexra.app/add/${user.username}`
      : `${window.location.origin}/?add=${encodeURIComponent(user.username)}`;

  if (activeSubPage === 'account') {
    return (
      <AccountSettingsView
        user={user}
        onUserUpdate={onUserUpdate}
        onBack={() => setActiveSubPage(null)}
        onGoToBlockedSettings={() => setActiveSubPage('content-social')}
        onLogout={onLogout}
        onNotify={onNotify}
        unreadNotifications={unreadNotifications}
      />
    );
  }

  if (activeSubPage === 'content-social') {
    return (
      <ContentSocialSettingsView
        user={user}
        onUserUpdate={onUserUpdate}
        onBack={() => setActiveSubPage(null)}
        onNotify={onNotify}
        unreadNotifications={unreadNotifications}
      />
    );
  }

  return (
    <div className="h-full overflow-y-auto vexra-scroll bg-[var(--bg-canvas)] text-[var(--text-primary)] vexra-page">
      {/* Sticky Header matching Discord iOS Settings */}
      <header className="sticky top-0 z-20 bg-[var(--bg-canvas)]/95 backdrop-blur-xl border-b border-[var(--border-subtle)] pt-safe">
        <div className="max-w-[600px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {activeSubPage ? (
              <button
                type="button"
                onClick={() => setActiveSubPage(null)}
                aria-label="Back to settings"
                className="h-9 w-9 -ml-1.5 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                aria-label="Close settings"
                className="relative h-9 px-2 -ml-1.5 rounded-full inline-flex items-center gap-1 text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X className="h-5 w-5" />
                {unreadNotifications > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </button>
            )}
            <h1 className="font-display font-bold text-lg text-[var(--text-primary)]">
              {activeSubPage ? subPageTitles[activeSubPage] : 'Settings'}
            </h1>
          </div>
          {saving && <span className="text-xs text-[var(--text-muted)]">Saving…</span>}
        </div>
      </header>

      <div className="max-w-[600px] mx-auto px-4 py-4 pb-nav-safe lg:pb-12 space-y-5 animate-vexra-in">
        {/* ============== MAIN SETTINGS INDEX ============== */}
        {!activeSubPage && (
          <>
            {/* Search bar */}
            <div className="relative">
              <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] pl-10 pr-8 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {filteredGroups.length === 0 ? (
              <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                No settings match “{search}”.
              </div>
            ) : (
              filteredGroups.map((group) => (
                <section key={group.title} className="space-y-1.5">
                  <h2 className="px-2 text-xs font-semibold text-[var(--text-muted)]">{group.title}</h2>
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                    {group.rows.map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.id}
                          type="button"
                          onClick={row.onPress}
                          className="w-full min-h-[52px] px-4 flex items-center gap-3.5 text-left hover:bg-[var(--bg-hover)] active:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                        >
                          <Icon className="h-[19px] w-[19px] text-[var(--text-primary)] shrink-0" />
                          <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)] truncate">
                            {row.label}
                          </span>
                          {row.value && (
                            <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                              {row.value}
                            </span>
                          )}
                          <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))
            )}

            {/* Standalone Log Out Card */}
            {!search && (
              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[52px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 flex items-center gap-3.5 text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="h-[19px] w-[19px] shrink-0" />
                <span className="text-[15px] font-semibold">Log Out</span>
              </button>
            )}
          </>
        )}

        {/* ============== SUB-PAGES ============== */}
        {activeSubPage === 'data-privacy' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            <SwitchRow
              label="Show online status"
              description="Display your active presence dot to friends and servers."
              checked={user.settings.privacy.showOnlineStatus}
              onChange={(v) => patchSettings({ privacy: { ...user.settings.privacy, showOnlineStatus: v } })}
            />
            <SwitchRow
              label="Read receipts"
              description="Share when you have read direct messages."
              checked={user.settings.privacy.readReceipts}
              onChange={(v) => patchSettings({ privacy: { ...user.settings.privacy, readReceipts: v } })}
            />
          </div>
        )}

        {activeSubPage === 'devices' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {sessions.length === 0 ? (
              <div className="p-6 text-sm text-[var(--text-muted)] text-center">Loading active devices…</div>
            ) : (
              sessions.map((s) => (
                <div key={s.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {s.device}
                      {s.current ? ' · Current' : ''}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {s.location} · Active {formatRelativeTime(s.lastActiveAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium text-rose-400 hover:bg-rose-500/10 flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{s.current ? 'Sign out' : 'Revoke'}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeSubPage === 'appearance' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
              <div className="text-sm font-semibold text-[var(--text-primary)]">Theme</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {themeOptions.map((opt) => {
                  const active = user.settings.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => patchSettings({ theme: opt.id })}
                      className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div
                        className="h-8 w-full rounded-xl border border-[var(--border-subtle)] mb-2"
                        style={{ backgroundColor: opt.preview }}
                      />
                      <div className="text-sm font-semibold text-[var(--text-primary)]">{opt.label}</div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">{opt.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
              <SwitchRow
                label="Compact message density"
                description="Reduce vertical spacing inside community and DM feeds."
                checked={user.settings.compactMode}
                onChange={(v) => patchSettings({ compactMode: v })}
              />
            </div>
          </div>
        )}

        {activeSubPage === 'accessibility' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
            <SwitchRow
              label="Reduced motion"
              description="Minimize slide and drawer transition animations."
              checked={user.settings.reducedMotion}
              onChange={(v) => patchSettings({ reducedMotion: v })}
            />
          </div>
        )}

        {activeSubPage === 'chat' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
            <SwitchRow
              label="Compact message density"
              description="Show more messages per screen in channels and DMs."
              checked={user.settings.compactMode}
              onChange={(v) => patchSettings({ compactMode: v })}
            />
          </div>
        )}

        {activeSubPage === 'typing-indicator' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
            <SwitchRow
              label="Show read receipts & activity"
              description="Allow conversation partners to see when messages are viewed."
              checked={user.settings.privacy.readReceipts}
              onChange={(v) => patchSettings({ privacy: { ...user.settings.privacy, readReceipts: v } })}
            />
          </div>
        )}

        {activeSubPage === 'notifications' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            <SwitchRow
              label="Direct messages"
              checked={user.settings.notifications.directMessages}
              onChange={(v) =>
                patchSettings({ notifications: { ...user.settings.notifications, directMessages: v } })
              }
            />
            <SwitchRow
              label="Mentions & replies"
              checked={user.settings.notifications.mentions}
              onChange={(v) =>
                patchSettings({ notifications: { ...user.settings.notifications, mentions: v } })
              }
            />
            <SwitchRow
              label="Server announcements"
              checked={user.settings.notifications.serverAnnouncements}
              onChange={(v) =>
                patchSettings({ notifications: { ...user.settings.notifications, serverAnnouncements: v } })
              }
            />
            <SwitchRow
              label="Friend requests"
              checked={user.settings.notifications.friendRequests}
              onChange={(v) =>
                patchSettings({ notifications: { ...user.settings.notifications, friendRequests: v } })
              }
            />
            <SwitchRow
              label="Shop drops & token bonuses"
              checked={user.settings.notifications.shopUpdates}
              onChange={(v) =>
                patchSettings({ notifications: { ...user.settings.notifications, shopUpdates: v } })
              }
            />
            <SwitchRow
              label="In-app sound effects"
              checked={user.settings.notifications.soundEffects}
              onChange={(v) =>
                patchSettings({ notifications: { ...user.settings.notifications, soundEffects: v } })
              }
            />
          </div>
        )}

        {activeSubPage === 'voice' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {(['Voice Activity', 'Push to Talk'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setVoiceMode(mode);
                  onNotify(`Input mode set to ${mode}`);
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <span className="text-sm font-medium text-[var(--text-primary)]">{mode}</span>
                <span
                  className={`h-4 w-4 rounded-full border-2 ${
                    voiceMode === mode ? 'border-[#5865F2] bg-[#5865F2]' : 'border-[var(--border-strong)]'
                  }`}
                />
              </button>
            ))}
          </div>
        )}

        {activeSubPage === 'language' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {['English, US', 'Română'].map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  setSelectedLang(lang);
                  onNotify(`Preferred language set to ${lang}`);
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <span className="text-sm font-medium text-[var(--text-primary)]">{lang}</span>
                <span
                  className={`h-4 w-4 rounded-full border-2 ${
                    selectedLang === lang ? 'border-[#5865F2] bg-[#5865F2]' : 'border-[var(--border-strong)]'
                  }`}
                />
              </button>
            ))}
          </div>
        )}

        {activeSubPage === 'app-icon' && (
          <div className="grid grid-cols-2 gap-3">
            {[
              { name: 'Obsidian Violet', bg: 'from-[#1a1038] to-[#08080b]' },
              { name: 'Pure Onyx', bg: 'from-[#22222a] to-[#050507]' },
            ].map((opt) => (
              <button
                key={opt.name}
                type="button"
                onClick={() => {
                  setSelectedIcon(opt.name);
                  onNotify(`Icon preset selected: ${opt.name}`);
                }}
                className={`rounded-2xl border p-4 flex flex-col items-center gap-2.5 cursor-pointer ${
                  selectedIcon === opt.name
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div
                  className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${opt.bg} border border-white/10 flex items-center justify-center`}
                >
                  <VexraLogo size={34} />
                </div>
                <span className="text-xs font-semibold text-[var(--text-primary)]">{opt.name}</span>
              </button>
            ))}
          </div>
        )}

        {activeSubPage === 'advanced' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            <div className="px-4 py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-[var(--text-primary)]">Session timeout</div>
                <div className="text-xs text-[var(--text-muted)]">Automatically expire idle sessions.</div>
              </div>
              <select
                value={user.settings.security.sessionTimeoutDays}
                onChange={(e) =>
                  patchSettings({
                    security: {
                      ...user.settings.security,
                      sessionTimeoutDays: Number(e.target.value),
                    },
                  })
                }
                className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value={7}>7 days</option>
                <option value={14}>14 days</option>
                <option value={30}>30 days</option>
                <option value={90}>90 days</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--accent-text)]" />
                <span>Admin Console</span>
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
            </button>
          </div>
        )}

        {(activeSubPage === 'family-center' ||
          activeSubPage === 'authorized-apps' ||
          activeSubPage === 'connections' ||
          activeSubPage === 'clips' ||
          activeSubPage === 'web-browser' ||
          activeSubPage === 'support' ||
          activeSubPage === 'acknowledgements') && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
            {activeSubPage === 'family-center' && (
              <p>Safety and communication controls for your account can be managed anytime in Content &amp; Social and Data &amp; Privacy.</p>
            )}
            {activeSubPage === 'authorized-apps' && (
              <p>No third-party applications are currently authorized to access your VEXRA account.</p>
            )}
            {activeSubPage === 'connections' && (
              <p>Your VEXRA handle <span className="text-[var(--text-primary)] font-semibold">@{user.username}</span> is active. Add links directly to your Bio in Edit Profile.</p>
            )}
            {activeSubPage === 'clips' && (
              <p>File and image attachments are not available in the live VEXRA mobile messaging API yet. Text messages and supported channel reactions are available.</p>
            )}
            {activeSubPage === 'web-browser' && (
              <p>External links inside bios and messages open safely in a new browser tab.</p>
            )}
            {activeSubPage === 'support' && (
              <p>Need help with your account, servers, or VEXRA Tokens? Reach your community owner directly or manage sessions inside Devices.</p>
            )}
            {activeSubPage === 'acknowledgements' && (
              <p>VEXRA is built with React, TypeScript, Tailwind CSS, Express, and Lucide icons.</p>
            )}
          </div>
        )}

        {activeSubPage === 'app-updates' && <AppUpdatesView />}

        {activeSubPage === 'whats-new' && (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--text-primary)]">Latest in VEXRA</h3>
            <ul className="space-y-2 text-sm text-[var(--text-secondary)] list-disc pl-5">
              <li>Tabbed Profile Editor with Main Profile and Per-server Profiles customization.</li>
              <li>Redesigned You page with Tokens Balance, linkified Bio, Wishlist, and Private Note.</li>
              <li>Friends list with alphabetical grouping, invite sharing, and personalized friend requests.</li>
              <li>Streamlined mobile Settings hub with live search and grouped controls.</li>
            </ul>
          </div>
        )}
      </div>

      {/* QR Code / Friend Invite Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="w-full max-w-[300px] rounded-3xl bg-[#16161f] border border-white/12 p-6 text-center space-y-4 text-white animate-vexra-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <Avatar name={user.displayName} src={user.avatarUrl} size="lg" />
            </div>
            <div>
              <div className="font-display font-bold text-lg">{user.displayName}</div>
              <div className="text-xs text-[#a5b4fc] mt-0.5">@{user.username}</div>
            </div>
            <div className="rounded-2xl bg-white p-4 flex items-center justify-center">
              <div className="grid grid-cols-7 gap-1 w-32 h-32">
                {Array.from({ length: 49 }).map((_, idx) => {
                  const charCode = user.username.charCodeAt(idx % user.username.length) || 7;
                  const isCorner =
                    idx < 3 ||
                    (idx >= 7 && idx < 10) ||
                    (idx >= 4 && idx < 7) ||
                    (idx >= 11 && idx < 14) ||
                    (idx >= 35 && idx < 38) ||
                    (idx >= 42 && idx < 45);
                  const filled = isCorner || (charCode * (idx + 3)) % 3 !== 0;
                  return (
                    <div
                      key={idx}
                      className={`rounded-[2px] ${filled ? 'bg-[#09090d]' : 'bg-transparent'}`}
                    />
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(inviteLink);
                  onNotify('Invite link copied');
                } catch {
                  onNotify(`Copy manually: @${user.username}`, 'info');
                }
              }}
              className="w-full py-2.5 rounded-full bg-[#5865F2] hover:bg-[#4b57dc] text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Invite Link</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
