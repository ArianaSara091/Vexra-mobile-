import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Mail,
  Plus,
  Menu,
  MessageCircle,
  Search,
  SmilePlus,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  ConversationPreview,
  CommunityServer,
  FriendRequestItem,
  MessageAttachment,
  PublicUser,
  UserProfile,
} from '../types';
import { api } from '../lib/api';
import { formatMessageTime, formatRelativeTime, getStatusLabel } from '../lib/format';
import { Avatar, BottomSheet, EmptyState } from '../components/ui';
import { MessageComposer } from '../components/MessageComposer';

const REACTIONS = ['👍', '💜', '🔥', '😂', '🙌'];
const MailIcon = () => <Mail className="h-5 w-5" />;

export function MessagesPage({
  user,
  initialMode = 'messages',
  initialConversationId,
  onNotify,
  onOpenDrawer,
  onUnreadChange,
  onOpenServer,
  onOpenProfile,
}: {
  user: UserProfile;
  initialMode?: 'messages' | 'friends';
  initialConversationId?: string | null;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onOpenDrawer: () => void;
  onUnreadChange?: (count: number) => void;
  onOpenServer: (serverId: string) => void;
  onOpenProfile: () => void;
}) {
  const [mode, setMode] = useState<'messages' | 'friends'>(initialMode);
  const [conversations, setConversations] = useState<ConversationPreview[]>([]);
  const [joinedServers, setJoinedServers] = useState<CommunityServer[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(initialConversationId || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [friends, setFriends] = useState<PublicUser[]>([]);
  const [requests, setRequests] = useState<FriendRequestItem[]>([]);
  const [suggested, setSuggested] = useState<PublicUser[]>([]);
  const [friendFilter, setFriendFilter] = useState<'online' | 'all' | 'requests'>('online');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [addUsername, setAddUsername] = useState('');
  const [activeReactId, setActiveReactId] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(Boolean(initialConversationId));

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const loadAll = async () => {
    try {
      const [convRes, friendRes] = await Promise.all([api.getConversations(), api.getFriends()]);
      setConversations(convRes.conversations);
      setFriends(friendRes.friends);
      setRequests(friendRes.requests);
      setSuggested(friendRes.suggested);
      onUnreadChange?.(convRes.conversations.reduce((s, c) => s + c.unreadCount, 0));
      if (initialConversationId) {
        setSelectedConvId(initialConversationId);
        setMobileChatOpen(true);
      } else if (!selectedConvId && convRes.conversations.length > 0 && window.innerWidth >= 1024) {
        setSelectedConvId(convRes.conversations[0].id);
      }
    } catch (err: any) {
      onNotify(err.message || 'Could not load messages', 'error');
    }
  };

  useEffect(() => {
    api.getServers().then((res) => setJoinedServers(res.servers.filter((server) => server.joined))).catch(() => undefined);
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialConversationId]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || null,
    [conversations, selectedConvId]
  );

  const hasLoadedConversations = useRef(false);

  useEffect(() => {
    if (!hasLoadedConversations.current) return;
    onUnreadChange?.(conversations.reduce((s, c) => s + c.unreadCount, 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations]);

  useEffect(() => {
    if (!activeConversation) return;
    api
      .getDirectMessages(activeConversation.id)
      .then((res) => {
        setMessages(res.messages);
        hasLoadedConversations.current = true;
        setConversations((prev) =>
          prev.map((c) => (c.id === activeConversation.id ? { ...c, unreadCount: 0 } : c))
        );
      })
      .catch((err: any) => onNotify(err.message || 'Could not open thread', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversation?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConversation?.id]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.participant.displayName.toLowerCase().includes(q) ||
        c.participant.username.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
    );
  }, [conversations, search]);

  const filteredFriends = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = friendFilter === 'online' ? friends.filter((f) => f.status !== 'offline') : friends;
    if (!q) return base;
    return base.filter(
      (f) => f.displayName.toLowerCase().includes(q) || f.username.toLowerCase().includes(q)
    );
  }, [friends, friendFilter, search]);

  const handleOpenFriendDM = async (targetUser: PublicUser) => {
    try {
      const res = await api.openConversation(targetUser.id);
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === res.conversation.id);
        return exists ? prev : [res.conversation, ...prev];
      });
      setSelectedConvId(res.conversation.id);
      setMode('messages');
      setMobileChatOpen(true);
    } catch (err: any) {
      onNotify(err.message || 'Could not open conversation', 'error');
    }
  };

  const handleSendDM = async ({
    content,
    attachments,
  }: {
    content: string;
    attachments: Omit<MessageAttachment, 'id'>[];
  }) => {
    if (!activeConversation) return;
    try {
      const res = await api.sendDirectMessage(activeConversation.id, { content, attachments });
      setMessages((prev) => [...prev, res.message]);
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === activeConversation.id
              ? {
                  ...c,
                  lastMessage: res.message.content || `Sent ${res.message.attachments[0]?.name || 'attachment'}`,
                  lastMessageAt: res.message.createdAt,
                  lastMessageAuthorId: user.id,
                }
              : c
          )
          .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime())
      );
    } catch (err: any) {
      onNotify(err.message || 'Message failed to send', 'error');
    }
  };

  const handleReact = async (messageId: string, emoji: string) => {
    setActiveReactId(null);
    try {
      const res = await api.reactToMessage(messageId, emoji);
      setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
    } catch (err: any) {
      onNotify(err.message || 'Could not react', 'error');
    }
  };

  const handleSendRequest = async (usernameToAdd: string) => {
    try {
      const res = await api.sendFriendRequest(usernameToAdd);
      setRequests((prev) => [res.request, ...prev]);
      setSuggested((prev) => prev.filter((u) => u.id !== res.request.user.id));
      setAddUsername('');
      setAddOpen(false);
      onNotify(`Friend request sent to @${res.request.user.username}`);
    } catch (err: any) {
      onNotify(err.message || 'Could not send request', 'error');
    }
  };

  const handleRespondRequest = async (requestId: string, action: 'accept' | 'decline') => {
    try {
      await api.respondFriendRequest(requestId, action);
      await loadAll();
      onNotify(action === 'accept' ? 'Friend added' : 'Request declined');
    } catch (err: any) {
      onNotify(err.message || 'Could not update request', 'error');
    }
  };

  const handleRemoveFriend = async (friend: PublicUser) => {
    try {
      await api.removeFriend(friend.id);
      setFriends((prev) => prev.filter((f) => f.id !== friend.id));
      onNotify(`Removed ${friend.displayName}`);
    } catch (err: any) {
      onNotify(err.message || 'Could not remove friend', 'error');
    }
  };

  const incomingCount = requests.filter((r) => r.direction === 'incoming').length;

  return (
    <div className="relative h-full min-h-0 flex bg-[#100817] overflow-hidden vexra-page messages-aurora">
      {/* Discord-style server rail */}
      <aside className="messages-server-rail shrink-0 w-[66px] sm:w-[76px] lg:w-[84px] flex flex-col items-center pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-[calc(env(safe-area-inset-bottom,0px)+12px)] gap-3 border-r border-white/[0.07] bg-[#0b0611]">
        <button type="button" onClick={() => onOpenServer('')} aria-label="Home" className="h-11 w-11 rounded-[15px] bg-[#ff2e98] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(255,46,152,.22)]">
          <MessageCircle className="h-6 w-6 fill-current" />
        </button>
        <div className="w-9 h-px bg-white/10" />
        <div className="flex-1 min-h-0 w-full overflow-y-auto vexra-scroll flex flex-col items-center gap-3 px-2">
          {joinedServers.map((server) => (
            <button key={server.id} type="button" onClick={() => onOpenServer(server.id)} title={server.name} aria-label={server.name} className="relative h-11 w-11 sm:h-12 sm:w-12 shrink-0 rounded-[15px] overflow-hidden bg-white/[0.08] border border-white/[0.06] flex items-center justify-center text-white font-bold">
              {server.iconUrl ? <img src={server.iconUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : <span>{server.acronym}</span>}
              {server.unreadCount > 0 && <span className="absolute -right-0.5 -bottom-0.5 min-w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center">{server.unreadCount > 9 ? '9+' : server.unreadCount}</span>}
            </button>
          ))}
          <button type="button" onClick={() => onOpenServer('')} aria-label="Explore servers" className="h-11 w-11 shrink-0 rounded-[15px] bg-white/[0.08] text-white/70 flex items-center justify-center">
            <Plus className="h-6 w-6" />
          </button>
        </div>
        <button type="button" onClick={onOpenProfile} aria-label="Open profile" className="rounded-full p-0.5 ring-1 ring-white/10">
          <Avatar name={user.displayName} src={user.avatarUrl} size="md" />
        </button>
      </aside>

      {/* Main inbox pane */}
      {/* Left pane: Conversation list / Friends */}
      <section
        className={`${
          mobileChatOpen ? 'hidden lg:flex' : 'flex'
        } flex-1 min-w-0 lg:flex-none lg:w-[330px] shrink-0 flex-col bg-[#160d20] border-r border-white/[0.07]`}
      >
        <header className="px-4 pt-[calc(env(safe-area-inset-top,0px)+16px)] pb-4 border-b border-white/[0.07] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenDrawer}
                aria-label="Open menu"
                className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="font-display font-bold text-[22px] tracking-tight text-white">
                {mode === 'messages' ? 'Messages' : 'Friends'}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              aria-label="Add friend"
              className="hidden lg:flex min-h-[42px] px-4 rounded-[14px] bg-[#ff2e98] text-white text-sm font-semibold items-center gap-2 hover:brightness-110 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add Friends</span>
            </button>
          </div>

          <div className="hidden">
            <button
              type="button"
              onClick={() => setMode('messages')}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'messages'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Messages
            </button>
            <button
              type="button"
              onClick={() => setMode('friends')}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'friends'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Friends{incomingCount > 0 ? ` (${incomingCount})` : ''}
            </button>
          </div>

          <div className={`${searchOpen ? 'flex' : 'hidden'} items-center gap-2 rounded-[14px] bg-[#24192d] border border-white/[0.08] px-3 py-2.5">
            <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={mode === 'messages' ? 'Search conversations' : 'Search friends'}
              className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
            />
          </div>
        </header>

        {mode === 'messages' ? (
          <div className="flex-1 min-h-0 overflow-y-auto vexra-scroll px-3 pb-5">
            <div className="flex items-center gap-2 py-3">
              <button type="button" onClick={() => setSearchOpen((v) => !v)} aria-label="Search conversations" className="h-11 w-11 shrink-0 rounded-[14px] bg-[#24192d] border border-white/[0.06] text-white/80 flex items-center justify-center"><Search className="h-5 w-5" /></button>
              <button type="button" onClick={() => setMode('friends')} className="relative h-11 px-4 shrink-0 rounded-[14px] bg-[#24192d] border border-white/[0.06] text-white/80 flex items-center gap-2"><MailIcon /><span className="text-sm">{incomingCount}</span>{incomingCount > 0 && <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-[#ff2e98] border-2 border-[#160d20]" />}</button>
              <button type="button" onClick={() => setAddOpen(true)} className="flex-1 min-w-0 h-11 rounded-[14px] bg-[#24192d] border border-white/[0.06] text-white text-sm font-semibold flex items-center justify-center gap-2"><UserPlus className="h-4 w-4" /><span className="truncate">Add Friends</span></button>
              <button type="button" onClick={() => setAddOpen(true)} aria-label="New message" className="h-11 w-11 shrink-0 rounded-[14px] bg-[#ff2e98] text-white flex items-center justify-center"><Plus className="h-6 w-6" /></button>
            </div>
            {filteredConversations.length > 0 && (
              <div className="mb-4 flex gap-3 overflow-x-auto no-scrollbar">
                {filteredConversations.slice(0, 2).map((conv) => (
                  <button key={conv.id} type="button" onClick={() => { setSelectedConvId(conv.id); setMobileChatOpen(true); }} className="relative min-w-[210px] max-w-[72%] h-[112px] rounded-[22px] bg-[#281d32] border border-white/[0.06] p-4 flex items-center gap-3 text-left">
                    <Avatar name={conv.participant.displayName} src={conv.participant.avatarUrl} size="lg" status={conv.participant.status} />
                    <div className="min-w-0"><div className="text-sm font-semibold text-white truncate">{conv.participant.displayName}</div><div className="text-xs text-white/55 truncate mt-1">{conv.lastMessage || 'Start a conversation'}</div></div>
                    <span className="absolute top-3 right-3 text-emerald-400 text-xs">●</span>
                  </button>
                ))}
              </div>
            )}
            <div className="divide-y divide-white/[0.06]">
            {filteredConversations.length === 0 ? (
              <EmptyState
                icon={MessageCircle}
                title="No conversations"
                description="Start a private chat with anyone on your friends list."
              />
            ) : (
              filteredConversations.slice(2).map((conv) => {
                const active = activeConversation?.id === conv.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setMobileChatOpen(true);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-3.5 text-left transition-colors cursor-pointer rounded-[15px] ${active ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'}`}
                  >
                    <Avatar
                      name={conv.participant.displayName}
                      src={conv.participant.avatarUrl}
                      size="md"
                      status={conv.participant.status}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-semibold text-white truncate">
                          {conv.participant.displayName}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
                          {formatRelativeTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[13px] text-white/55 truncate">{conv.lastMessage}</p>
                        {conv.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-white text-[10px] font-semibold flex items-center justify-center shrink-0 tabular-nums">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto vexra-scroll flex flex-col">
            <div className="px-4 py-2.5 flex items-center gap-2 border-b border-[var(--border-subtle)]">
              {(['online', 'all', 'requests'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFriendFilter(tab)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize whitespace-nowrap transition-colors cursor-pointer ${
                    friendFilter === tab
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {tab === 'requests' ? `Requests${requests.length ? ` · ${requests.length}` : ''}` : tab}
                </button>
              ))}
            </div>

            {friendFilter === 'requests' ? (
              <div className="divide-y divide-[var(--border-subtle)]">
                {requests.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No pending requests"
                    description="Invite friends using their VEXRA username."
                  />
                ) : (
                  requests.map((req) => (
                    <div key={req.id} className="flex items-center gap-3 px-4 py-3.5">
                      <Avatar name={req.user.displayName} src={req.user.avatarUrl} size="md" status={req.user.status} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {req.user.displayName}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          @{req.user.username} · {req.direction === 'incoming' ? 'Incoming' : 'Sent'}
                        </div>
                      </div>
                      {req.direction === 'incoming' ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRespondRequest(req.id, 'accept')}
                            aria-label="Accept request"
                            className="h-9 w-9 rounded-full bg-[var(--accent)] text-white flex items-center justify-center cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespondRequest(req.id, 'decline')}
                            aria-label="Decline request"
                            className="h-9 w-9 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req.id, 'decline')}
                          className="text-xs text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredFriends.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No friends shown"
                    description="Switch to All or add someone by username."
                  />
                ) : (
                  filteredFriends.map((friend) => (
                    <div key={friend.id} className="flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--bg-hover)] transition-colors">
                      <Avatar name={friend.displayName} src={friend.avatarUrl} size="md" status={friend.status} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {friend.displayName}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate">
                          {friend.customStatus || getStatusLabel(friend.status)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenFriendDM(friend)}
                          aria-label={`Message ${friend.displayName}`}
                          className="h-9 w-9 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--accent)] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFriend(friend)}
                          aria-label={`Remove ${friend.displayName}`}
                          className="h-9 w-9 rounded-full text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {!mobileChatOpen && mode === 'messages' && (
        <button type="button" onClick={onOpenProfile} className="absolute z-20 left-[74px] sm:left-[86px] lg:left-[94px] right-3 bottom-[calc(env(safe-area-inset-bottom,0px)+12px)] h-[68px] rounded-[22px] border border-white/10 bg-gradient-to-r from-[#21172d] via-[#252b43] to-[#a7c7df] shadow-[0_12px_36px_rgba(0,0,0,.32)] flex items-center gap-3 px-3 text-left overflow-hidden">
          <Avatar name={user.displayName} src={user.avatarUrl} size="lg" status={user.status} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2"><span className="text-[15px] font-bold italic text-white truncate">{user.displayName}</span><span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white/90">{user.isPremium ? 'PLUS' : 'VEXRA'}</span></div>
            <div className="mt-1 text-xs text-white/65 truncate">{user.statusEmoji ? `${user.statusEmoji} ` : ''}{user.customStatus || 'Set a custom status'}</div>
          </div>
          <span className="shrink-0 rounded-full bg-black/20 px-3 py-2 text-[11px] text-white/80">{getStatusLabel(user.status)}</span>
        </button>
      )}

      {/* Right pane: Private Chat Thread */}
      <section className={`${mobileChatOpen ? 'flex' : 'hidden lg:flex'} flex-1 min-w-0 flex-col bg-[#100817]`}>
        {activeConversation ? (
          <>
            <header className="shrink-0 min-h-[calc(5.25rem+env(safe-area-inset-top,0px))] px-3 sm:px-5 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-3 flex items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl box-border">
              <button
                type="button"
                onClick={() => setMobileChatOpen(false)}
                aria-label="Back to conversations"
                className="lg:hidden min-h-[40px] min-w-[40px] -ml-1.5 flex items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <Avatar
                name={activeConversation.participant.displayName}
                src={activeConversation.participant.avatarUrl}
                size="sm"
                status={activeConversation.participant.status}
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm sm:text-base font-display font-bold text-[var(--text-primary)] truncate">
                  {activeConversation.participant.displayName}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  @{activeConversation.participant.username} · {getStatusLabel(activeConversation.participant.status)}
                </p>
              </div>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto vexra-scroll px-3 sm:px-5 py-4 space-y-2.5">
              {messages.length === 0 && (
                <div className="min-h-full flex flex-col items-center justify-center text-center px-6 pb-6">
                  <Avatar
                    name={activeConversation.participant.displayName}
                    src={activeConversation.participant.avatarUrl}
                    size="xl"
                    status={activeConversation.participant.status}
                  />
                  <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
                    {activeConversation.participant.displayName}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    This is the beginning of your conversation.
                  </p>
                </div>
              )}
              {messages.map((msg) => {
                const mine = msg.authorId === user.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 ${
                        mine
                          ? 'bg-[var(--accent)] text-white rounded-br-md'
                          : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-bl-md'
                      }`}
                    >
                      {msg.content && (
                        <p className="text-[14.5px] leading-relaxed break-words">{msg.content}</p>
                      )}
                      {msg.attachments.map((att) =>
                        att.type === 'image' ? (
                          <img
                            key={att.id}
                            src={att.url}
                            alt={att.name}
                            referrerPolicy="no-referrer"
                            className="mt-2 rounded-xl max-h-56 w-full object-cover"
                          />
                        ) : (
                          <div key={att.id} className="mt-1.5 text-xs underline opacity-90">
                            {att.name} ({att.size})
                          </div>
                        )
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 px-1">
                      <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                      {msg.reactions.map((r) => (
                        <button
                          key={r.emoji}
                          type="button"
                          onClick={() => handleReact(msg.id, r.emoji)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)] tabular-nums cursor-pointer"
                        >
                          <span>{r.emoji}</span>
                          <span>{r.count}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setActiveReactId((cur) => (cur === msg.id ? null : msg.id))}
                        aria-label="React"
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <SmilePlus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {activeReactId === msg.id && (
                      <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-2 py-1">
                        {REACTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleReact(msg.id, emoji)}
                            className="h-7 w-7 rounded-full hover:bg-[var(--bg-hover)] text-sm cursor-pointer"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <MessageComposer
              placeholder={`Message ${activeConversation.participant.displayName}`}
              onSend={handleSendDM}
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState
              icon={MessageCircle}
              title="Select a conversation"
              description="Choose a friend or existing thread from the list to start messaging."
            />
          </div>
        )}
      </section>

      {/* Add Friend Sheet */}
      <BottomSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a friend"
        subtitle="Connect using a VEXRA username"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendRequest(addUsername);
          }}
          className="flex gap-2 mb-5"
        >
          <input
            type="text"
            value={addUsername}
            onChange={(e) => setAddUsername(e.target.value)}
            placeholder="@username"
            className="flex-1 min-w-0 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Send
          </button>
        </form>

        {suggested.length > 0 && (
          <div>
            <div className="text-xs font-medium text-[var(--text-muted)] mb-2.5">Suggested</div>
            <div className="space-y-2">
              {suggested.map((person) => (
                <div
                  key={person.id}
                  className="flex items-center gap-3 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-3"
                >
                  <Avatar name={person.displayName} src={person.avatarUrl} size="sm" status={person.status} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {person.displayName}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">@{person.username}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSendRequest(person.username)}
                    className="px-3.5 py-1.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--accent)] hover:text-white text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
