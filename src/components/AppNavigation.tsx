import React from 'react';
import {
  Home,
  Hash,
  MessageCircle,
  Users,
  Bell,
  ShoppingBag,
  User,
  Settings,
  ShieldCheck,
  X,
  LogOut,
  ChevronRight,
  Coins,
  Plus,
} from 'lucide-react';
import type { CommunityServer, NavPage, UserProfile } from '../types';
import { Avatar, VexraLogo } from './ui';
import { api } from '../lib/api';

interface NavEntry {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function DesktopNavRail({
  activePage,
  onNavigate,
  user,
  unreadMessages,
}: {
  activePage: NavPage;
  onNavigate: (page: NavPage, targetId?: string) => void;
  user: UserProfile;
  unreadMessages: number;
}) {
  const [servers, setServers] = React.useState<CommunityServer[]>([]);

  React.useEffect(() => {
    let mounted = true;
    api.getServers()
      .then((res) => {
        if (mounted) setServers(res.servers.filter((server) => server.joined));
      })
      .catch(() => undefined);
    return () => { mounted = false; };
  }, []);

  return (
    <aside className="flex flex-col items-center w-[64px] sm:w-[76px] md:w-[84px] shrink-0 bg-[#0b0511] border-r border-white/[0.07] pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-[calc(env(safe-area-inset-bottom,0px)+12px)] gap-3 select-none z-30">
      <button
        type="button"
        onClick={() => onNavigate('messages')}
        title="Messages"
        aria-label="Messages"
        aria-current={activePage === 'messages' || activePage === 'friends' ? 'page' : undefined}
        className={`relative h-11 w-11 sm:h-12 sm:w-12 md:h-14 md:w-14 rounded-[16px] md:rounded-[20px] flex items-center justify-center transition-all cursor-pointer ${activePage === 'messages' || activePage === 'friends' ? 'bg-[#ff3298] text-white shadow-[0_8px_24px_rgba(255,46,152,.22)]' : 'bg-white/[0.06] text-white/75 hover:bg-white/[0.1]'}`}
      >
        <MessageCircle className="h-6 w-6 fill-current" />
        {unreadMessages > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#0b0511]">
            {unreadMessages > 99 ? '99+' : unreadMessages}
          </span>
        )}
      </button>

      <div className="h-px w-9 bg-white/10 shrink-0" />

      <div className="flex-1 min-h-0 w-full overflow-y-auto vexra-scroll flex flex-col items-center gap-3 px-2">
        {servers.map((server) => (
          <button
            key={server.id}
            type="button"
            onClick={() => onNavigate('community', server.id)}
            title={server.name}
            aria-label={server.name}
            className={`relative h-11 w-11 sm:h-12 sm:w-12 shrink-0 rounded-[15px] overflow-hidden border flex items-center justify-center text-white font-bold transition-all ${activePage === 'community' ? 'border-[#ff3298] ring-2 ring-[#ff3298]/25' : 'border-white/[0.06] hover:border-white/20'}`}
            style={{ backgroundColor: server.iconUrl ? '#21152b' : server.accentColor || '#21152b' }}
          >
            {server.iconUrl ? (
              <img src={server.iconUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span>{server.acronym}</span>
            )}
            {server.unreadCount > 0 && (
              <span className="absolute -right-0.5 -bottom-0.5 min-w-4 h-4 px-0.5 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center">
                {server.unreadCount > 9 ? '9+' : server.unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onNavigate('community')}
        title="Explore servers"
        aria-label="Explore servers"
        className="h-11 w-11 sm:h-12 sm:w-12 shrink-0 rounded-[15px] bg-white/[0.07] text-white/65 flex items-center justify-center hover:bg-white/[0.12] transition-colors"
      >
        <Plus className="h-6 w-6" />
      </button>

      <div className="h-px w-9 bg-white/10 shrink-0" />
      <button
        type="button"
        onClick={() => onNavigate('profile')}
        title={user.displayName}
        aria-label="Open profile"
        className="rounded-full p-0.5 ring-1 ring-white/10 hover:ring-[#ff3298]/60 transition-all"
      >
        <Avatar name={user.displayName} src={user.avatarUrl} size="md" status={user.status} />
      </button>
    </aside>
  );
}

export function MobileBottomNav({
  activePage,
  onNavigate,
  unreadMessages,
  unreadNotifications,
  user,
}: {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  unreadMessages: number;
  unreadNotifications: number;
  user: UserProfile;
}) {
  const isMessagesCluster = activePage === 'messages' || activePage === 'friends';
  const isProfileCluster =
    activePage === 'profile' ||
    activePage === 'settings' ||
    activePage === 'notifications' ||
    activePage === 'admin';

  const tabs: Array<{
    id: NavPage;
    label: string;
    active: boolean;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    isAvatar?: boolean;
  }> = [
    { id: 'dashboard', label: 'Home', active: activePage === 'dashboard', icon: Home },
    { id: 'community', label: 'Servers', active: activePage === 'community', icon: Hash },
    {
      id: 'messages',
      label: 'Messages',
      active: isMessagesCluster,
      icon: MessageCircle,
      badge: unreadMessages,
    },
    { id: 'shop', label: 'Shop', active: activePage === 'shop', icon: ShoppingBag },
    {
      id: 'profile',
      label: 'You',
      active: isProfileCluster,
      icon: User,
      badge: unreadNotifications,
      isAvatar: true,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-glass)] backdrop-blur-2xl border-t border-[var(--border-subtle)] pb-safe shadow-[0_-12px_36px_rgba(0,0,0,0.22)]"
    >
      <div className="grid grid-cols-5 h-[4.5rem] items-center px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              aria-current={tab.active ? 'page' : undefined}
              className="relative flex flex-col items-center justify-center min-h-[48px] gap-1 transition-colors cursor-pointer"
            >
              <div className={`relative flex items-center justify-center h-10 w-10 rounded-xl transition-all ${!tab.isAvatar && tab.active ? "bg-[var(--accent)] shadow-[0_8px_22px_rgba(255,50,152,0.28)]" : ""}`}>
                {tab.isAvatar ? (
                  <div
                    className={`rounded-full p-[1.5px] transition-all ${
                      tab.active ? 'ring-2 ring-[var(--accent)]' : ''
                    }`}
                  >
                    <Avatar name={user.displayName} src={user.avatarUrl} size="xs" />
                  </div>
                ) : (
                  <Icon
                    className={`h-[21px] w-[21px] transition-colors ${
                      tab.active ? 'text-white' : 'text-[var(--text-muted)]'
                    }`}
                  />
                )}
                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                ) : null}
              </div>
              <span
                className={`text-[10px] font-medium tracking-tight leading-none whitespace-nowrap ${
                  tab.active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function GlobalAppDrawer({
  open,
  onClose,
  activePage,
  onNavigate,
  user,
  unreadMessages,
  unreadNotifications,
  onLogout,
}: {
  open: boolean;
  onClose: () => void;
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  user: UserProfile;
  unreadMessages: number;
  unreadNotifications: number;
  onLogout: () => void;
}) {
  if (!open) return null;

  const groups: Array<{ title: string; items: NavEntry[] }> = [
    {
      title: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Home / Dashboard', icon: Home },
        { id: 'community', label: 'Community Servers', icon: Hash },
        { id: 'friends', label: 'Friends', icon: Users },
        { id: 'messages', label: 'Direct Messages', icon: MessageCircle, badge: unreadMessages },
        { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
      ],
    },
    {
      title: 'Account',
      items: [
        { id: 'shop', label: 'Shop & VEXRA Tokens', icon: ShoppingBag },
        { id: 'profile', label: 'Profile & Themes', icon: User },
        { id: 'settings', label: 'Settings', icon: Settings },
        { id: 'admin', label: 'Admin Console', icon: ShieldCheck },
      ],
    },
  ];

  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="App navigation menu"
    >
      <div
        className="w-[84%] max-w-[320px] h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] flex flex-col animate-drawer-left pt-safe pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <VexraLogo size={30} />
            <span className="font-display font-bold text-base tracking-tight text-[var(--text-primary)]">
              VEXRA
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation drawer"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleSelect('profile')}
          className="mx-3 mt-3 p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-3 text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
        >
          <Avatar name={user.displayName} src={user.avatarUrl} size="md" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[var(--text-primary)] truncate">{user.displayName}</div>
            <div className="text-xs text-[var(--text-muted)] truncate">
              @{user.username}
              {user.isPremium ? ' · Plus' : ''}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--accent-text)] mt-1 tabular-nums">
              <Coins className="h-3.5 w-3.5" />
              <span>{user.tokens.toLocaleString()} Tokens</span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
        </button>

        <div className="flex-1 overflow-y-auto vexra-scroll px-3 py-4 space-y-5">
          {groups.map((group) => (
            <div key={group.title}>
              <div className="px-3 mb-2 text-xs font-medium text-[var(--text-muted)]">{group.title}</div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full min-h-[46px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-[19px] w-[19px] shrink-0" />
                      <span className="flex-1 text-left truncate">{item.label}</span>
                      {item.badge && item.badge > 0 ? (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
