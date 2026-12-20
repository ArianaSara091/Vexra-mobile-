import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  ChevronRight,
  EyeOff,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  ContentSocialSettings,
  DmSpamFilter,
  PublicUser,
  SensitiveMediaMode,
  UserProfile,
} from '../types';
import { api } from '../lib/api';
import { Avatar, VexraLogo } from './ui';

type ContentSocialSubView =
  | 'main'
  | 'sensitive-media'
  | 'server-defaults'
  | 'blocked'
  | 'ignored'
  | 'discovery-name';

const DEFAULT_CS: ContentSocialSettings = {
  sensitiveMedia: {
    dmsFromFriends: 'show',
    dmsFromOthers: 'blur',
    serverChannels: 'blur',
  },
  dmSpamFilter: 'none',
  shareMyActivity: true,
  shareWhenOnline: true,
  serverDefaultDMs: true,
  serverMessageRequests: true,
  friendRequestsEveryone: true,
  friendRequestsFriendsOfFriends: true,
  friendRequestsServerMembers: true,
  previewFriendRequestNotes: true,
  syncContacts: true,
  discoveryName: '',
  discoverByPhone: true,
  discoverByEmail: true,
  iosConversationSuggestions: true,
  blockedUserIds: [],
  ignoredUserIds: [],
};

function IosSwitch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[31px] w-[52px] shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-60 ${
        checked ? 'bg-[#5865F2] border-[#5865F2]' : 'bg-[#1D1D24] border-white/15'
      }`}
    >
      <span
        className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[23px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

export function ContentSocialSettingsView({
  user,
  onUserUpdate,
  onBack,
  onNotify,
  unreadNotifications = 0,
}: {
  user: UserProfile;
  onUserUpdate: (next: UserProfile) => void;
  onBack: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  unreadNotifications?: number;
}) {
  const [tab, setTab] = useState<'vexra' | 'games'>('vexra');
  const [subView, setSubView] = useState<ContentSocialSubView>('main');
  const [saving, setSaving] = useState(false);

  const cs: ContentSocialSettings = {
    ...DEFAULT_CS,
    ...(user.settings.contentSocial || {}),
    sensitiveMedia: {
      ...DEFAULT_CS.sensitiveMedia,
      ...(user.settings.contentSocial?.sensitiveMedia || {}),
    },
    blockedUserIds: user.settings.contentSocial?.blockedUserIds || [],
    ignoredUserIds: user.settings.contentSocial?.ignoredUserIds || [],
  };

  const [discoveryNameDraft, setDiscoveryNameDraft] = useState(cs.discoveryName);
  const [blockedUsers, setBlockedUsers] = useState<PublicUser[]>([]);
  const [ignoredUsers, setIgnoredUsers] = useState<PublicUser[]>([]);
  const [loadingRestricted, setLoadingRestricted] = useState(false);

  useEffect(() => {
    setDiscoveryNameDraft(cs.discoveryName);
  }, [cs.discoveryName]);

  useEffect(() => {
    if (subView === 'blocked' || subView === 'ignored') {
      setLoadingRestricted(true);
      api
        .getRestrictedAccounts()
        .then((res) => {
          setBlockedUsers(res.blocked);
          setIgnoredUsers(res.ignored);
        })
        .catch(() => {
          // leave existing list
        })
        .finally(() => setLoadingRestricted(false));
    }
  }, [subView]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (subView !== 'main') setSubView('main');
      else onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [subView, onBack]);

  const patchCS = async (patch: Partial<ContentSocialSettings>) => {
    setSaving(true);
    try {
      const res = await api.updateSettings({
        contentSocial: {
          ...cs,
          ...patch,
          sensitiveMedia: {
            ...cs.sensitiveMedia,
            ...(patch.sensitiveMedia || {}),
          },
        },
      });
      onUserUpdate(res.user);
    } catch (err: any) {
      onNotify(err.message || 'Could not save setting', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveRestricted = async (userId: string, list: 'blocked' | 'ignored') => {
    setSaving(true);
    try {
      const res = await api.updateRestrictedAccount({ userId, list, action: 'remove' });
      setBlockedUsers(res.blocked);
      setIgnoredUsers(res.ignored);
      onUserUpdate(res.user);
      onNotify(list === 'blocked' ? 'Account unblocked' : 'Account unignored');
    } catch (err: any) {
      onNotify(err.message || 'Could not update account', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDiscoveryName = async () => {
    await patchCS({ discoveryName: discoveryNameDraft.trim() });
    onNotify('Discovery name updated');
    setSubView('main');
  };

  const handleBack = () => {
    if (subView !== 'main') setSubView('main');
    else onBack();
  };

  const subTitles: Record<ContentSocialSubView, string> = {
    main: 'Content & Social',
    'sensitive-media': 'Sensitive content filters',
    'server-defaults': 'Server defaults',
    blocked: 'Blocked accounts',
    ignored: 'Ignored accounts',
    'discovery-name': 'Name',
  };

  const spamOptions: Array<{ id: DmSpamFilter; title: string; subtitle: string }> = [
    { id: 'all', title: 'Filter all', subtitle: 'All DMs will be filtered for spam' },
    { id: 'non-friends', title: 'Filter from non-friends', subtitle: 'DMs from non-friends will be filtered for spam' },
    { id: 'none', title: 'Do not filter', subtitle: 'DMs will not be filtered for spam' },
  ];

  const mediaModeOptions: Array<{ id: SensitiveMediaMode; label: string }> = [
    { id: 'show', label: 'Show' },
    { id: 'blur', label: 'Blur' },
    { id: 'block', label: 'Block' },
  ];

  return (
    <div className="h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 shrink-0 bg-[var(--bg-canvas)]/95 backdrop-blur-xl border-b border-[var(--border-subtle)] pt-safe">
        <div className="max-w-[600px] mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back"
              className="relative h-9 px-1.5 -ml-1.5 rounded-full inline-flex items-center text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span className="absolute -bottom-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
              )}
            </button>
            <h1 className="font-display font-bold text-lg text-[var(--text-primary)] truncate">
              {subTitles[subView]}
            </h1>
          </div>
          {subView === 'discovery-name' ? (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDiscoveryName}
              className="px-3 py-1.5 rounded-full text-sm font-semibold text-[#7AA2FF] hover:text-[#9BB8FF] cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          ) : (
            saving && <span className="text-xs text-[var(--text-muted)]">Saving…</span>
          )}
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto vexra-scroll">
        <div className="max-w-[600px] mx-auto px-4 py-4 pb-nav-safe lg:pb-12 space-y-5 animate-vexra-in">
          {/* ============== MAIN CONTENT & SOCIAL ============== */}
          {subView === 'main' && (
            <>
              {/* Segmented Tabs: VEXRA | Connected Games */}
              <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setTab('vexra')}
                  className={`min-h-[38px] rounded-lg text-[14px] font-semibold transition-colors cursor-pointer ${
                    tab === 'vexra'
                      ? 'bg-white/12 text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  VEXRA
                </button>
                <button
                  type="button"
                  onClick={() => setTab('games')}
                  className={`min-h-[38px] rounded-lg text-[14px] font-semibold transition-colors cursor-pointer ${
                    tab === 'games'
                      ? 'bg-white/12 text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Connected Games
                </button>
              </div>

              {tab === 'games' ? (
                <div className="pt-4 space-y-1.5">
                  <h2 className="font-display font-bold text-[17px] text-[var(--text-primary)]">
                    No games Connected
                  </h2>
                  <p className="text-[14px] text-[var(--text-muted)]">
                    Want to connect a game to your account?{' '}
                    <button
                      type="button"
                      onClick={() =>
                        onNotify(
                          'Game launcher and console integrations require third-party OAuth configuration in production.',
                          'info'
                        )
                      }
                      className="text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      Learn more
                    </button>
                  </p>
                </div>
              ) : (
                <>
                  {/* Sensitive content filters */}
                  <section className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSubView('sensitive-media')}
                      className="w-full min-h-[58px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 flex items-center gap-3.5 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <ImageIcon className="h-5 w-5 text-[var(--text-primary)] shrink-0" />
                      <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                        Sensitive content filters
                      </span>
                      <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                    </button>
                    <p className="px-1 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
                      Choose how you want to see image-based media detected by VEXRA&apos;s sensitive
                      content filters.{' '}
                      <button
                        type="button"
                        onClick={() => setSubView('sensitive-media')}
                        className="text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        Learn more
                      </button>
                    </p>
                  </section>

                  {/* Direct Message spam */}
                  <section className="space-y-2">
                    <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                      Direct Message spam
                    </h2>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                      {spamOptions.map((opt) => {
                        const selected = cs.dmSpamFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={saving}
                            onClick={() => patchCS({ dmSpamFilter: opt.id })}
                            className="w-full min-h-[66px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-[15px] font-medium text-[var(--text-primary)]">
                                {opt.title}
                              </div>
                              <div className="text-[13px] text-[var(--text-muted)] mt-0.5">
                                {opt.subtitle}
                              </div>
                            </div>
                            <span
                              className={`h-[22px] w-[22px] rounded-full shrink-0 flex items-center justify-center border-2 transition-colors ${
                                selected
                                  ? 'border-[#5865F2] bg-[#5865F2]'
                                  : 'border-white/30 bg-transparent'
                              }`}
                            >
                              {selected && <span className="h-2 w-2 rounded-full bg-white" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="px-1 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
                      Automatically send DMs that may contain spam into a separate spam inbox.{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onNotify('Spam filtering applies to incoming direct message previews.', 'info')
                        }
                        className="text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        Learn more
                      </button>
                    </p>
                  </section>

                  {/* Activity Sharing */}
                  <section className="space-y-2.5">
                    <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                      Activity Sharing
                    </h2>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-[15px] font-medium text-[var(--text-primary)]">
                          Share my activity
                        </div>
                        <div className="text-[13px] text-[var(--text-muted)] mt-0.5 leading-snug">
                          Share activity information from games and connected apps I use, including when and
                          how I engage.
                        </div>
                      </div>
                      <IosSwitch
                        label="Share my activity"
                        checked={cs.shareMyActivity}
                        disabled={saving}
                        onChange={(v) => patchCS({ shareMyActivity: v })}
                      />
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-[15px] font-medium text-[var(--text-primary)]">
                          Share when I come online
                        </div>
                        <div className="text-[13px] text-[var(--text-muted)] mt-0.5 leading-snug">
                          Allow friends to receive a push notification when you come online.
                        </div>
                      </div>
                      <IosSwitch
                        label="Share when I come online"
                        checked={cs.shareWhenOnline}
                        disabled={saving}
                        onChange={(v) => patchCS({ shareWhenOnline: v })}
                      />
                    </div>
                  </section>

                  {/* Server settings */}
                  <section className="space-y-2">
                    <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                      Server settings
                    </h2>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setSubView('server-defaults')}
                        className="w-full min-h-[58px] px-4 flex items-center gap-3.5 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        <span className="h-9 w-9 rounded-xl bg-[#5865F2] flex items-center justify-center shrink-0">
                          <VexraLogo size={22} />
                        </span>
                        <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                          Server defaults
                        </span>
                        <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                      </button>
                      <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium text-[var(--text-primary)]">
                            Direct Messages
                          </div>
                          <div className="text-[13px] text-[var(--text-muted)] mt-0.5">
                            Allow DMs from other server members
                          </div>
                        </div>
                        <IosSwitch
                          label="Direct Messages"
                          checked={cs.serverDefaultDMs}
                          disabled={saving}
                          onChange={(v) => patchCS({ serverDefaultDMs: v })}
                        />
                      </div>
                      <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium text-[var(--text-primary)]">
                            Message requests
                          </div>
                          <div className="text-[13px] text-[var(--text-muted)] mt-0.5">
                            Filter messages from server members you may not know.
                          </div>
                        </div>
                        <IosSwitch
                          label="Message requests"
                          checked={cs.serverMessageRequests}
                          disabled={saving}
                          onChange={(v) => patchCS({ serverMessageRequests: v })}
                        />
                      </div>
                    </div>
                  </section>

                  {/* Friend requests */}
                  <section className="space-y-3">
                    <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                      Friend requests
                    </h2>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                      <div className="min-h-[54px] px-4 flex items-center justify-between gap-4">
                        <span className="text-[15px] font-medium text-[var(--text-primary)]">Everyone</span>
                        <IosSwitch
                          label="Friend requests from Everyone"
                          checked={cs.friendRequestsEveryone}
                          disabled={saving}
                          onChange={(v) => patchCS({ friendRequestsEveryone: v })}
                        />
                      </div>
                      <div className="min-h-[54px] px-4 flex items-center justify-between gap-4">
                        <span className="text-[15px] font-medium text-[var(--text-primary)]">
                          Friends of Friends
                        </span>
                        <IosSwitch
                          label="Friend requests from Friends of Friends"
                          checked={cs.friendRequestsFriendsOfFriends}
                          disabled={saving}
                          onChange={(v) => patchCS({ friendRequestsFriendsOfFriends: v })}
                        />
                      </div>
                      <div className="min-h-[54px] px-4 flex items-center justify-between gap-4">
                        <span className="text-[15px] font-medium text-[var(--text-primary)]">
                          Server Members
                        </span>
                        <IosSwitch
                          label="Friend requests from Server Members"
                          checked={cs.friendRequestsServerMembers}
                          disabled={saving}
                          onChange={(v) => patchCS({ friendRequestsServerMembers: v })}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3.5 flex items-center justify-between gap-4">
                      <span className="text-[15px] font-medium text-[var(--text-primary)] leading-snug">
                        Preview personalized messages on incoming friend requests
                      </span>
                      <IosSwitch
                        label="Preview personalized messages on incoming friend requests"
                        checked={cs.previewFriendRequestNotes}
                        disabled={saving}
                        onChange={(v) => patchCS({ previewFriendRequestNotes: v })}
                      />
                    </div>
                  </section>

                  {/* Accounts you've blocked or ignored */}
                  <section className="space-y-2">
                    <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                      Accounts you&apos;ve blocked or ignored
                    </h2>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setSubView('blocked')}
                        className="w-full min-h-[62px] px-4 flex items-center gap-3.5 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        <Ban className="h-5 w-5 text-[var(--text-primary)] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-[15px] font-medium text-[var(--text-primary)]">
                            Blocked accounts
                          </div>
                          <div className="text-[13px] text-[var(--text-muted)] tabular-nums">
                            {cs.blockedUserIds.length}{' '}
                            {cs.blockedUserIds.length === 1 ? 'account' : 'accounts'}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubView('ignored')}
                        className="w-full min-h-[62px] px-4 flex items-center gap-3.5 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        <EyeOff className="h-5 w-5 text-[var(--text-primary)] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-[15px] font-medium text-[var(--text-primary)]">
                            Ignored accounts
                          </div>
                          <div className="text-[13px] text-[var(--text-muted)] tabular-nums">
                            {cs.ignoredUserIds.length}{' '}
                            {cs.ignoredUserIds.length === 1 ? 'account' : 'accounts'}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                      </button>
                    </div>
                    <p className="px-1 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
                      You&apos;re in control. To compare your options for reducing unwanted interactions,{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onNotify(
                            'Ignored accounts hide alerts quietly. Blocked accounts also prevent direct messages.',
                            'info'
                          )
                        }
                        className="text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        explore our feature guide
                      </button>
                    </p>
                  </section>

                  {/* Find your friends */}
                  <section className="space-y-2">
                    <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                      Find your friends
                    </h2>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                      <div className="min-h-[54px] px-4 flex items-center justify-between gap-4">
                        <span className="text-[15px] font-medium text-[var(--text-primary)]">
                          Sync Contacts
                        </span>
                        <IosSwitch
                          label="Sync Contacts"
                          checked={cs.syncContacts}
                          disabled={saving}
                          onChange={(v) => patchCS({ syncContacts: v })}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setSubView('discovery-name')}
                        className="w-full min-h-[54px] px-4 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        <span className="flex-1 text-[15px] font-medium text-[var(--text-primary)]">
                          Name
                        </span>
                        {cs.discoveryName && (
                          <span className="text-[13px] text-[var(--text-muted)] truncate max-w-[140px]">
                            {cs.discoveryName}
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                      </button>
                    </div>
                    <p className="px-1 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
                      VEXRA can connect you with your friends and help them find you. Contact sync requires
                      native mobile permissions in production.{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onNotify('Your contact matching preferences are stored on your account.', 'info')
                        }
                        className="text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        Learn more
                      </button>
                    </p>
                  </section>

                  {/* Discovery */}
                  <section className="space-y-2">
                    <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">Discovery</h2>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                      <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium text-[var(--text-primary)]">Phone</div>
                          <div className="text-[13px] text-[var(--text-muted)] mt-0.5">
                            People can add you by your phone number
                          </div>
                        </div>
                        <IosSwitch
                          label="Discover by Phone"
                          checked={cs.discoverByPhone}
                          disabled={saving}
                          onChange={(v) => patchCS({ discoverByPhone: v })}
                        />
                      </div>
                      <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium text-[var(--text-primary)]">Email</div>
                          <div className="text-[13px] text-[var(--text-muted)] mt-0.5">
                            People can add you by your email
                          </div>
                        </div>
                        <IosSwitch
                          label="Discover by Email"
                          checked={cs.discoverByEmail}
                          disabled={saving}
                          onChange={(v) => patchCS({ discoverByEmail: v })}
                        />
                      </div>
                    </div>
                  </section>

                  {/* Sharing */}
                  <section className="space-y-2">
                    <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">Sharing</h2>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3.5 flex items-center justify-between gap-4">
                      <span className="text-[15px] font-medium text-[var(--text-primary)]">
                        iOS Conversation Suggestions
                      </span>
                      <IosSwitch
                        label="iOS Conversation Suggestions"
                        checked={cs.iosConversationSuggestions}
                        disabled={saving}
                        onChange={(v) => patchCS({ iosConversationSuggestions: v })}
                      />
                    </div>
                  </section>
                </>
              )}
            </>
          )}

          {/* ============== SENSITIVE CONTENT FILTERS ============== */}
          {subView === 'sensitive-media' && (
            <div className="space-y-4">
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                Choose how image-based media flagged as sensitive should appear across your DMs and server
                channels.
              </p>
              {(
                [
                  { key: 'dmsFromFriends', title: 'Direct Messages from friends' },
                  { key: 'dmsFromOthers', title: 'Direct Messages from non-friends' },
                  { key: 'serverChannels', title: 'Messages in server channels' },
                ] as const
              ).map((group) => (
                <section key={group.key} className="space-y-2">
                  <h2 className="px-1 text-[13px] font-semibold text-[var(--text-muted)]">
                    {group.title}
                  </h2>
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1 grid grid-cols-3 gap-1">
                    {mediaModeOptions.map((opt) => {
                      const active = cs.sensitiveMedia[group.key] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            patchCS({
                              sensitiveMedia: {
                                ...cs.sensitiveMedia,
                                [group.key]: opt.id,
                              },
                            })
                          }
                          className={`min-h-[40px] rounded-xl text-[13px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#5865F2] text-white'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* ============== SERVER DEFAULTS ============== */}
          {subView === 'server-defaults' && (
            <div className="space-y-4">
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                These defaults apply whenever you join a new community server on VEXRA.
              </p>
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium text-[var(--text-primary)]">
                      Allow Direct Messages
                    </div>
                    <div className="text-[13px] text-[var(--text-muted)] mt-0.5">
                      Let members in newly joined servers message you directly.
                    </div>
                  </div>
                  <IosSwitch
                    label="Allow Direct Messages"
                    checked={cs.serverDefaultDMs}
                    disabled={saving}
                    onChange={(v) => patchCS({ serverDefaultDMs: v })}
                  />
                </div>
                <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium text-[var(--text-primary)]">
                      Message requests
                    </div>
                    <div className="text-[13px] text-[var(--text-muted)] mt-0.5">
                      Route DMs from unfamiliar server members to requests.
                    </div>
                  </div>
                  <IosSwitch
                    label="Message requests"
                    checked={cs.serverMessageRequests}
                    disabled={saving}
                    onChange={(v) => patchCS({ serverMessageRequests: v })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ============== BLOCKED / IGNORED ACCOUNTS ============== */}
          {(subView === 'blocked' || subView === 'ignored') && (
            <div className="space-y-3">
              {loadingRestricted ? (
                <div className="py-12 text-center text-sm text-[var(--text-muted)]">Loading…</div>
              ) : (subView === 'blocked' ? blockedUsers : ignoredUsers).length === 0 ? (
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 text-center space-y-2">
                  <div className="text-[15px] font-semibold text-[var(--text-primary)]">
                    {subView === 'blocked' ? 'No blocked accounts' : 'No ignored accounts'}
                  </div>
                  <p className="text-[13px] text-[var(--text-muted)]">
                    {subView === 'blocked'
                      ? 'Accounts you block will appear here so you can manage or unblock them anytime.'
                      : 'Accounts you ignore will appear here with muted notifications.'}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                  {(subView === 'blocked' ? blockedUsers : ignoredUsers).map((acct) => (
                    <div key={acct.id} className="px-4 py-3 flex items-center gap-3">
                      <Avatar name={acct.displayName} src={acct.avatarUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-medium text-[var(--text-primary)] truncate">
                          {acct.displayName}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate">@{acct.username}</div>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleRemoveRestricted(acct.id, subView)}
                        className="px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                      >
                        {subView === 'blocked' ? 'Unblock' : 'Unignore'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============== DISCOVERY NAME ============== */}
          {subView === 'discovery-name' && (
            <div className="space-y-2 pt-1">
              <label
                htmlFor="cs-discovery-name"
                className="block text-[13px] font-semibold text-[var(--text-muted)]"
              >
                Discovery Name
              </label>
              <input
                id="cs-discovery-name"
                type="text"
                autoFocus
                maxLength={40}
                value={discoveryNameDraft}
                onChange={(e) => setDiscoveryNameDraft(e.target.value)}
                placeholder={user.displayName}
                className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] px-4 py-3.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#5865F2]"
              />
              <p className="text-[13px] text-[var(--text-secondary)]">
                Optional name shown when friends discover your profile via synced contacts.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
