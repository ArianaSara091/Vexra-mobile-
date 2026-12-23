import React, { useEffect, useState } from 'react';
import {
  AtSign,
  Bell,
  CheckCheck,
  Menu,
  MessageCircle,
  ShoppingBag,
  UserPlus,
  Hash,
  Info,
} from 'lucide-react';
import type { NavPage, NotificationItem } from '../types';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { Avatar, EmptyState } from '../components/ui';

export function NotificationsPage({
  onOpenDrawer,
  onNavigate,
  onNotify,
  onUnreadChange,
}: {
  onOpenDrawer: () => void;
  onNavigate: (page: NavPage, targetId?: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onUnreadChange?: (count: number) => void;
}) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.getNotifications();
      setItems(res.notifications);
      onUnreadChange?.(res.notifications.filter((n) => !n.read).length);
    } catch (err: any) {
      onNotify(err.message || 'Could not load notifications', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMarkAll = async () => {
    try {
      await api.markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      onUnreadChange?.(0);
      onNotify('All notifications marked read');
    } catch (err: any) {
      onNotify(err.message || 'Could not update notifications', 'error');
    }
  };

  const handleOpen = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await api.markNotificationRead(item.id);
        const next = items.map((n) => (n.id === item.id ? { ...n, read: true } : n));
        setItems(next);
        onUnreadChange?.(next.filter((n) => !n.read).length);
      } catch {
        // non-blocking
      }
    }
    if (item.targetPage) {
      onNavigate(item.targetPage, item.targetId);
    }
  };

  const getTypeIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'mention':
        return AtSign;
      case 'dm':
        return MessageCircle;
      case 'friend':
        return UserPlus;
      case 'shop':
        return ShoppingBag;
      case 'server':
        return Hash;
      default:
        return Info;
    }
  };

  const visible = filter === 'unread' ? items.filter((n) => !n.read) : items;
  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <div className="h-full overflow-y-auto vexra-scroll vexra-page">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 lg:px-8 h-14 bg-[var(--bg-glass)] backdrop-blur-xl border-b border-[var(--border-subtle)] pt-safe">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open menu"
            className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-display font-bold text-lg text-[var(--text-primary)]">Notifications</h1>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAll}
            className="px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 hover:bg-[var(--bg-elevated)] whitespace-nowrap cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5 text-[var(--accent-text)]" />
            <span>Mark all read</span>
          </button>
        )}
      </header>

      <div className="max-w-3xl mx-auto px-4 lg:px-8 py-5 pb-nav-safe lg:pb-10 space-y-4 animate-vexra-in">
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'all' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'unread' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
          {loading ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">Loading notifications…</div>
          ) : visible.length === 0 ? (
            <EmptyState
              icon={Bell}
              title={filter === 'unread' ? 'All caught up' : 'No notifications'}
              description="Mentions, direct messages, friend requests, and shop receipts appear here."
            />
          ) : (
            visible.map((item) => {
              const Icon = getTypeIcon(item.type);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpen(item)}
                  className={`w-full flex items-start gap-3.5 px-4 sm:px-5 py-4 text-left transition-colors hover:bg-[var(--bg-hover)] cursor-pointer ${
                    !item.read ? 'bg-[var(--accent-soft)]/35' : ''
                  }`}
                >
                  {item.actorAvatar ? (
                    <Avatar name={item.title} src={item.actorAvatar} size="md" />
                  ) : (
                    <div className="h-11 w-11 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-text)] shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-sm ${!item.read ? 'font-semibold text-[var(--text-primary)]' : 'font-medium text-[var(--text-secondary)]'}`}>
                        {item.title}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{item.body}</p>
                    {!item.read && (
                      <span className="inline-block mt-1.5 text-[11px] font-medium text-[var(--accent-text)]">
                        Unread
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
