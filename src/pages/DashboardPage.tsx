import React from 'react';
import {
  Bell,
  ChevronRight,
  Coins,
  Hash,
  Menu,
  MessageCircle,
  Settings,
  ShoppingBag,
  Users,
  Crown,
} from 'lucide-react';
import type { DashboardPayload, NavPage } from '../types';
import { formatRelativeTime } from '../lib/format';
import { Avatar, VexraLogo } from '../components/ui';
import { ProfileCardPreview } from '../components/ProfileCardPreview';

export function DashboardPage({
  data,
  onNavigate,
  onOpenDrawer,
  onOpenServer,
  onOpenConversation,
}: {
  data: DashboardPayload;
  onNavigate: (page: NavPage) => void;
  onOpenDrawer: () => void;
  onOpenServer: (serverId: string) => void;
  onOpenConversation: (conversationId: string) => void;
}) {
  const { user, stats, recentActivity, quickServers, recentConversations } = data;

  const shortcuts: Array<{
    page: NavPage;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      page: 'community',
      label: 'Community',
      subtitle: `${stats.serversJoined} servers`,
      icon: Hash,
    },
    {
      page: 'messages',
      label: 'Messages',
      subtitle: stats.unreadMessages > 0 ? `${stats.unreadMessages} unread` : 'All caught up',
      icon: MessageCircle,
      badge: stats.unreadMessages,
    },
    {
      page: 'friends',
      label: 'Friends',
      subtitle: `${stats.friendsOnline} online`,
      icon: Users,
    },
    {
      page: 'shop',
      label: 'Shop',
      subtitle: `${user.tokens.toLocaleString()} tokens`,
      icon: ShoppingBag,
    },
  ];

  const statItems = [
    { label: 'Friends Online', value: String(stats.friendsOnline), detail: `of ${stats.friendsTotal}` },
    { label: 'Servers', value: String(stats.serversJoined), detail: 'joined' },
    { label: 'Messages', value: user.messagesCount.toLocaleString(), detail: 'sent' },
    { label: 'Streak', value: `${user.streakDays}d`, detail: 'active' },
  ];

  return (
    <div className="h-full overflow-y-auto vexra-scroll vexra-page">
      <header className="hidden lg:flex sticky top-0 z-20 items-center justify-between gap-3 px-4 lg:px-8 box-content h-14 bg-[var(--bg-glass)] backdrop-blur-xl border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="lg:hidden flex items-center gap-2">
            <VexraLogo size={24} />
            <span className="font-display font-bold text-base tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              VEXRA
            </span>
          </div>
          <h1 className="hidden lg:block font-display text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Home
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="min-h-[36px] px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Coins className="h-3.5 w-3.5 text-[var(--accent-text)]" />
            <span>{user.tokens.toLocaleString()}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            aria-label="Notifications"
            className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Bell className="h-5 w-5" />
            {stats.unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {stats.unreadNotifications}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Settings"
            className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 lg:px-8 py-5 pb-nav-safe lg:pb-10 space-y-6 animate-vexra-in">
        {/* Welcome / Profile overview */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[var(--text-primary)]">
              Welcome back, {user.displayName.split(' ')[0]}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1 flex items-center flex-wrap gap-x-2">
              <span>@{user.username}</span>
              <span aria-hidden="true">·</span>
              <span>{user.isPremium ? `${user.premiumTier === 'pro' ? 'Pro Studio' : 'VEXRA Plus'} active` : 'Standard plan'}</span>
              {user.customStatus && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{user.customStatus}</span>
                </>
              )}
            </p>
          </div>
          {!user.isPremium ? (
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="self-start sm:self-auto px-4 py-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Crown className="h-4 w-4" />
              <span>Upgrade to Plus</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="self-start sm:self-auto px-4 py-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Edit Profile
            </button>
          )}
        </section>

        {/* Stats row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3.5"
            >
              <div className="text-xs text-[var(--text-muted)]">{item.label}</div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-2xl font-display font-bold text-[var(--text-primary)] tabular-nums">
                  {item.value}
                </span>
                <span className="text-xs text-[var(--text-muted)]">{item.detail}</span>
              </div>
            </div>
          ))}
        </section>

        {/* Quick navigation shortcuts */}
        <section>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Quick access</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => onNavigate(item.page)}
                  className="group relative rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 text-left hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    {item.badge && item.badge > 0 ? (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                        {item.badge}
                      </span>
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[var(--text-muted)] group-hover:translate-x-0.5 transition-transform" />
                    )}
                  </div>
                  <div className="mt-3 text-sm font-semibold text-[var(--text-primary)]">{item.label}</div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">{item.subtitle}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Main 2-column content on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left column: Profile preview + servers */}
          <div className="lg:col-span-5 space-y-6">
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Profile preview</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Open profile
                </button>
              </div>
              <ProfileCardPreview
                user={user}
                compact
                onEdit={() => onNavigate('profile')}
                onEditServer={() => onNavigate('profile')}
              />
            </section>

            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Your servers</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {quickServers.map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => onOpenServer(srv.id)}
                    className="shrink-0 w-[132px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                  >
                    <div className="relative h-11 w-11 rounded-2xl overflow-hidden flex items-center justify-center text-white font-display font-bold text-sm" style={{ backgroundColor: srv.accentColor }}>
                      {srv.iconUrl ? (
                        <img
                          src={srv.iconUrl}
                          alt={srv.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{srv.acronym}</span>
                      )}
                    </div>
                    <div className="mt-2.5 text-xs font-semibold text-[var(--text-primary)] truncate">
                      {srv.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {srv.onlineCount} online
                      {srv.unreadCount > 0 ? ` · ${srv.unreadCount} new` : ''}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Right column: Recent conversations & activity */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
              <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[var(--border-subtle)]">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Recent messages</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('messages')}
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Open inbox
                </button>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {recentConversations.length === 0 ? (
                  <div className="px-5 py-8 text-sm text-[var(--text-muted)] text-center">
                    No direct messages yet.
                  </div>
                ) : (
                  recentConversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => onOpenConversation(conv.id)}
                      className="w-full flex items-center gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                      <Avatar
                        name={conv.participant.displayName}
                        src={conv.participant.avatarUrl}
                        size="md"
                        status={conv.participant.status}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {conv.participant.displayName}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
                            {formatRelativeTime(conv.lastMessageAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-xs text-[var(--text-secondary)] truncate">{conv.lastMessage}</p>
                          {conv.unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-white text-[10px] font-semibold flex items-center justify-center shrink-0 tabular-nums">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-subtle)]">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Recent activity</h3>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {recentActivity.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.targetPage)}
                    className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm text-[var(--text-primary)] truncate">{item.title}</div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {item.meta} · {formatRelativeTime(item.createdAt)}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
