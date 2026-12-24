import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Copy,
  Hash,
  Megaphone,
  Menu,
  MessageCircle,
  Plus,
  RefreshCw,
  Reply,
  Settings,
  SmilePlus,
  UserPlus,
  Users,
  Volume2,
  X,
  FileText,
  Check,
  Crown,
} from 'lucide-react';
import type { ChatMessage, CommunityServer, MessageAttachment, PublicUser, UserProfile } from '../types';
import { api } from '../lib/api';
import { formatMessageTime, getStatusLabel } from '../lib/format';
import { Avatar, BottomSheet, EmptyState } from '../components/ui';
import { MessageComposer } from '../components/MessageComposer';
import { DiscordProfileSheet } from '../components/DiscordProfileSheet';

const REACTION_CHOICES = ['👍', '💜', '🔥', '✨', '😂', '🙌'];

export function CommunityPage({
  user,
  initialServerId,
  onUserUpdate,
  onNotify,
  onOpenMessages,
  onOpenAppDrawer,
  onChannelViewChange,
  onMessageUser,
}: {
  user: UserProfile;
  initialServerId?: string | null;
  onUserUpdate: (next: UserProfile) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onOpenMessages: () => void;
  onOpenAppDrawer: () => void;
  onChannelViewChange: (open: boolean) => void;
  onMessageUser?: (userId: string) => void;
}) {
  const [servers, setServers] = useState<CommunityServer[]>([]);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(initialServerId || null);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [members, setMembers] = useState<Array<PublicUser & { serverRole: { name: string; color: string } }>>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Mobile drawers (Discord iOS style)
  const [channelDrawerOpen, setChannelDrawerOpen] = useState(false);
  const [memberDrawerOpen, setMemberDrawerOpen] = useState(false);
  const [desktopMembersOpen, setDesktopMembersOpen] = useState(true);

  // Modals / Sheets
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [createServerOpen, setCreateServerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);

  // Forms
  const [newServerName, setNewServerName] = useState('');
  const [newServerDesc, setNewServerDesc] = useState('');
  const [newServerCat, setNewServerCat] = useState('Design');
  const [inviteInput, setInviteInput] = useState('');
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelCat, setNewChannelCat] = useState('General');
  const [newChannelType, setNewChannelType] = useState<'text' | 'announcement' | 'voice'>('text');
  const [serverNameEdit, setServerNameEdit] = useState('');
  const [serverDescEdit, setServerDescEdit] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [activeReactMsgId, setActiveReactMsgId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<{ authorName: string; content: string } | null>(null);
  const [profileTarget, setProfileTarget] = useState<{ user: PublicUser | UserProfile; initialView?: 'profile' | 'edit-main' | 'edit-server' } | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  const joinedServers = useMemo(() => servers.filter((s) => s.joined), [servers]);
  const discoverServers = useMemo(() => servers, [servers]);
  const activeServer = useMemo(
    () => joinedServers.find((s) => s.id === selectedServerId) || joinedServers[0] || null,
    [joinedServers, selectedServerId]
  );
  const activeChannel = useMemo(
    () => activeServer?.channels.find((c) => c.id === selectedChannelId) || activeServer?.channels[0] || null,
    [activeServer, selectedChannelId]
  );

  const channelsByCategory = useMemo(() => {
    if (!activeServer) return [];
    const map = new Map<string, typeof activeServer.channels>();
    activeServer.channels.forEach((ch) => {
      const list = map.get(ch.category) || [];
      list.push(ch);
      map.set(ch.category, list);
    });
    return Array.from(map.entries());
  }, [activeServer]);

  const loadServers = async (preferServerId?: string | null) => {
    try {
      const res = await api.getServers();
      setServers(res.servers);
      const joined = res.servers.filter((s) => s.joined);
      const targetId = preferServerId || selectedServerId;
      const chosen = joined.find((s) => s.id === targetId) || joined[0];
      if (chosen) {
        setSelectedServerId(chosen.id);
        setSelectedChannelId((prev) =>
          chosen.channels.some((c) => c.id === prev) ? prev : chosen.channels[1]?.id || chosen.channels[0]?.id || null
        );
      }
    } catch (err: any) {
      onNotify(err.message || 'Could not load servers', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServers(initialServerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialServerId]);

  useEffect(() => {
    if (!activeServer || !activeChannel) return;
    let cancelled = false;
    setLoadingMessages(true);
    setReplyTo(null);
    Promise.all([
      api.getChannelMessages(activeServer.id, activeChannel.id),
      api.getServerMembers(activeServer.id),
    ])
      .then(([msgRes, memRes]) => {
        if (cancelled) return;
        setMessages(msgRes.messages);
        setMembers(memRes.members);
      })
      .catch((err: any) => {
        if (!cancelled) onNotify(err.message || 'Could not load channel', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeServer?.id, activeChannel?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeChannel?.id]);

  const handleSelectServer = (srv: CommunityServer) => {
    setSelectedServerId(srv.id);
    setSelectedChannelId(srv.channels[1]?.id || srv.channels[0]?.id || null);
  };

  const handleSendMessage = async ({
    content,
    attachments,
  }: {
    content: string;
    attachments: Omit<MessageAttachment, 'id'>[];
  }) => {
    if (!activeServer || !activeChannel) return;
    try {
      const res = await api.sendChannelMessage(activeServer.id, activeChannel.id, {
        content,
        attachments,
        replyTo: replyTo || undefined,
      });
      setMessages((prev) => [...prev, res.message]);
      setReplyTo(null);
    } catch (err: any) {
      onNotify(err.message || 'Failed to send message', 'error');
    }
  };

  const handleReact = async (messageId: string, emoji: string) => {
    setActiveReactMsgId(null);
    try {
      const res = await api.reactToMessage(messageId, emoji);
      setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
    } catch (err: any) {
      onNotify(err.message || 'Could not update reaction', 'error');
    }
  };

  const handleCreateServer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createServer({
        name: newServerName,
        description: newServerDesc,
        category: newServerCat,
        accentColor: '#7C5CFF',
      });
      setServers((prev) => [...prev, res.server]);
      setSelectedServerId(res.server.id);
      setSelectedChannelId(res.server.channels[1]?.id || res.server.channels[0]?.id || null);
      setCreateServerOpen(false);
      setNewServerName('');
      setNewServerDesc('');
      onNotify(`Created ${res.server.name}`);
    } catch (err: any) {
      onNotify(err.message || 'Could not create server', 'error');
    }
  };

  const handleJoinServer = async (serverId: string) => {
    try {
      const res = await api.joinServer(serverId);
      setServers((prev) => prev.map((s) => (s.id === serverId ? res.server : s)));
      setSelectedServerId(res.server.id);
      setSelectedChannelId(res.server.channels[0]?.id || null);
      setDiscoverOpen(false);
      onNotify(`Joined ${res.server.name}`);
    } catch (err: any) {
      onNotify(err.message || 'Could not join server', 'error');
    }
  };

  const handleJoinInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    try {
      const res = await api.joinByCode(inviteInput);
      setServers((prev) => {
        const exists = prev.some((s) => s.id === res.server.id);
        return exists ? prev.map((s) => (s.id === res.server.id ? res.server : s)) : [...prev, res.server];
      });
      setSelectedServerId(res.server.id);
      setSelectedChannelId(res.server.channels[0]?.id || null);
      setInviteInput('');
      setDiscoverOpen(false);
      onNotify(`Joined ${res.server.name}`);
    } catch (err: any) {
      onNotify(err.message || 'Invalid invite code', 'error');
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeServer) return;
    try {
      const res = await api.createChannel(activeServer.id, {
        name: newChannelName,
        category: newChannelCat,
        type: newChannelType,
      });
      setServers((prev) =>
        prev.map((s) => (s.id === activeServer.id ? { ...s, channels: [...s.channels, res.channel] } : s))
      );
      setSelectedChannelId(res.channel.id);
      setCreateChannelOpen(false);
      setNewChannelName('');
      onNotify(`Created #${res.channel.name}`);
    } catch (err: any) {
      onNotify(err.message || 'Could not create channel', 'error');
    }
  };

  const openSettingsSheet = () => {
    if (!activeServer) return;
    setServerNameEdit(activeServer.name);
    setServerDescEdit(activeServer.description);
    setSettingsOpen(true);
  };

  const handleCopyInvite = async () => {
    if (!activeServer) return;
    try {
      await navigator.clipboard.writeText(activeServer.inviteCode);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 1800);
      onNotify(`Invite code ${activeServer.inviteCode} copied`);
    } catch {
      onNotify(`Invite code: ${activeServer.inviteCode}`, 'info');
    }
  };

  const handleSaveServerSettings = async (regenerateInvite = false) => {
    if (!activeServer) return;
    try {
      const res = await api.updateServer(activeServer.id, {
        name: serverNameEdit,
        description: serverDescEdit,
        regenerateInvite,
      });
      setServers((prev) => prev.map((s) => (s.id === activeServer.id ? res.server : s)));
      onNotify(regenerateInvite ? 'Invite code regenerated' : 'Server settings saved');
    } catch (err: any) {
      onNotify(err.message || 'Could not update server', 'error');
    }
  };

  const renderChannelIcon = (type: string) => {
    if (type === 'announcement') return <Megaphone className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />;
    if (type === 'voice') return <Volume2 className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />;
    return <Hash className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />;
  };

  const renderServerRailContent = (inDrawer = false) => (
    <div className={`flex flex-col items-center gap-2.5 py-3 px-2 bg-[var(--bg-rail)] ${inDrawer ? 'h-full border-r border-[var(--border-subtle)]' : 'border-r border-[var(--border-subtle)]'}`}>
      <button
        type="button"
        onClick={() => {
          setChannelDrawerOpen(false);
          onOpenMessages();
        }}
        title="Direct Messages"
        aria-label="Direct Messages"
        className="w-12 h-12 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--accent)] hover:rounded-xl flex items-center justify-center transition-all cursor-pointer"
      >
        <MessageCircle className="h-5 w-5" />
      </button>
      <div className="h-px w-8 bg-[var(--border-subtle)]" />

      <div className="flex-1 flex flex-col items-center gap-2.5 overflow-y-auto no-scrollbar w-full">
        {joinedServers.map((srv) => {
          const active = activeServer?.id === srv.id;
          return (
            <button
              key={srv.id}
              type="button"
              onClick={() => handleSelectServer(srv)}
              title={srv.name}
              aria-label={srv.name}
              className="group relative flex items-center justify-center w-full cursor-pointer"
            >
              <span
                className={`absolute -left-2 w-1 rounded-r-full bg-white transition-all ${
                  active ? 'h-8' : srv.unreadCount > 0 ? 'h-2.5' : 'h-0 group-hover:h-4'
                }`}
              />
              <div
                className={`w-12 h-12 overflow-hidden flex items-center justify-center font-display font-bold text-sm text-white transition-all ${
                  active ? 'rounded-2xl ring-2 ring-[var(--accent)]' : 'rounded-full group-hover:rounded-2xl'
                }`}
                style={{ backgroundColor: srv.accentColor }}
              >
                {srv.iconUrl ? (
                  <img src={srv.iconUrl} alt={srv.name} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                ) : (
                  <span>{srv.acronym}</span>
                )}
              </div>
              {srv.unreadCount > 0 && !active && (
                <span className="absolute -bottom-0.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center border-2 border-[var(--bg-rail)] tabular-nums">
                  {srv.unreadCount}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setCreateServerOpen(true)}
          title="Create server"
          aria-label="Create server"
          className="w-12 h-12 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white hover:rounded-2xl flex items-center justify-center transition-all cursor-pointer"
        >
          <Plus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setDiscoverOpen(true)}
          title="Discover servers"
          aria-label="Discover servers"
          className="w-12 h-12 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--accent)] hover:text-white hover:rounded-2xl flex items-center justify-center transition-all cursor-pointer"
        >
          <Compass className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  const renderChannelListContent = (closeOnSelect = false) =>
    activeServer ? (
      <div className="flex flex-col h-full bg-[var(--bg-sidebar)] min-w-0">
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] truncate">
              {activeServer.name}
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {activeServer.onlineCount.toLocaleString()} online · {activeServer.memberCount.toLocaleString()} members
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (closeOnSelect) setChannelDrawerOpen(false);
              openSettingsSheet();
            }}
            aria-label="Server settings"
            className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="px-3 pt-3 flex gap-2">
          <button
            type="button"
            onClick={openSettingsSheet}
            className="flex-1 min-h-[36px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5 hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5 text-[var(--accent-text)]" />
            <span>Invite</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateChannelOpen(true)}
            className="min-h-[36px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] flex items-center justify-center gap-1 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Channel</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto vexra-scroll px-2.5 py-4 space-y-5">
          {channelsByCategory.map(([category, chs]) => (
            <div key={category}>
              <div className="px-2 mb-1.5 text-[11px] font-semibold text-[var(--text-muted)] tracking-wide">
                {category}
              </div>
              <div className="space-y-0.5">
                {chs.map((ch) => {
                  const selected = activeChannel?.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setSelectedChannelId(ch.id);
                        onChannelViewChange(true);
                        if (closeOnSelect) setChannelDrawerOpen(false);
                      }}
                      className={`w-full min-h-[42px] px-2.5 rounded-xl flex items-center gap-2.5 text-sm transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] font-semibold'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] font-medium'
                      }`}
                    >
                      {renderChannelIcon(ch.type)}
                      <span className="truncate flex-1 text-left">{ch.name}</span>
                      {ch.type === 'voice' && ch.memberCount ? (
                        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">{ch.memberCount}</span>
                      ) : ch.unreadCount > 0 ? (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                          {ch.unreadCount}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    ) : null;

  const renderMemberListContent = () => {
    const online = members.filter((m) => m.status !== 'offline');
    const offline = members.filter((m) => m.status === 'offline');
    return (
      <div className="flex flex-col h-full bg-[var(--bg-sidebar)] px-3 py-4 overflow-y-auto vexra-scroll space-y-5">
        <div>
          <div className="px-2 mb-2 text-xs font-semibold text-[var(--text-muted)]">
            Online · {online.length}
          </div>
          <div className="space-y-1">
            {online.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMemberDrawerOpen(false);
                  setProfileTarget({ user: m.id === user.id ? user : m, initialView: 'profile' });
                }}
                className="w-full flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-[var(--bg-hover)] transition-colors text-left cursor-pointer"
              >
                <Avatar name={m.displayName} src={m.avatarUrl} size="sm" status={m.status} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium truncate" style={{ color: m.serverRole.color }}>
                      {m.displayName}
                    </span>
                    {m.isPremium && <Crown className="h-3 w-3 text-[var(--accent-text)] shrink-0" />}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">
                    {m.customStatus || m.serverRole.name}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
        {offline.length > 0 && (
          <div>
            <div className="px-2 mb-2 text-xs font-semibold text-[var(--text-muted)]">
              Offline · {offline.length}
            </div>
            <div className="space-y-1 opacity-65">
              {offline.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMemberDrawerOpen(false);
                    setProfileTarget({ user: m.id === user.id ? user : m, initialView: 'profile' });
                  }}
                  className="w-full flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  <Avatar name={m.displayName} src={m.avatarUrl} size="sm" status={m.status} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[var(--text-secondary)] truncate">
                      {m.displayName}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{getStatusLabel(m.status)}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-[var(--text-muted)]">
        Loading communities…
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 flex bg-[var(--bg-canvas)] overflow-hidden pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0 vexra-page">
      {/* Desktop Server Icon Rail */}
      <div className="hidden lg:flex w-[68px] shrink-0">{renderServerRailContent(false)}</div>

      {/* Desktop Channel Sidebar */}
      <div className="hidden lg:flex w-[240px] shrink-0 border-r border-[var(--border-subtle)] flex-col">
        {renderChannelListContent(false)}
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-[var(--bg-canvas)]">
        {/* Channel Top Bar */}
        <header className="min-h-[calc(3.5rem+env(safe-area-inset-top,0px))] shrink-0 px-3 sm:px-4 pt-safe flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                setChannelDrawerOpen(true);
                onChannelViewChange(false);
              }}
              aria-label="Open servers and channels"
              className="lg:hidden min-h-[42px] min-w-[42px] -ml-1.5 flex items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {activeChannel ? renderChannelIcon(activeChannel.type) : <Hash className="h-4 w-4 text-[var(--text-muted)]" />}
                <h1 className="font-display font-bold text-sm sm:text-base text-[var(--text-primary)] truncate">
                  {activeChannel?.name || activeServer?.name || 'Community'}
                </h1>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {activeServer?.name}
                {activeChannel?.topic ? ` · ${activeChannel.topic}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setDiscoverOpen(true)}
              aria-label="Discover servers"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Compass className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1024) {
                  setDesktopMembersOpen((v) => !v);
                } else {
                  setMemberDrawerOpen(true);
                }
              }}
              aria-label="Toggle member list"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Users className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Messages Feed */}
        <div className="flex-1 min-h-0 overflow-y-auto vexra-scroll px-3 sm:px-5 py-4 space-y-1">
          {!activeServer ? (
            <EmptyState
              icon={Compass}
              title="No communities yet"
              description="Create your own server or discover an existing community to start chatting."
              action={
                <button
                  type="button"
                  onClick={() => setDiscoverOpen(true)}
                  className="px-4 py-2.5 rounded-full bg-[var(--accent)] text-white text-sm font-medium cursor-pointer"
                >
                  Discover servers
                </button>
              }
            />
          ) : loadingMessages ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">Loading messages…</div>
          ) : (
            <>
              <div className="pb-5 mb-4 border-b border-[var(--border-subtle)]">
                <div className="h-12 w-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center mb-3">
                  {activeChannel?.type === 'announcement' ? (
                    <Megaphone className="h-6 w-6" />
                  ) : activeChannel?.type === 'voice' ? (
                    <Volume2 className="h-6 w-6" />
                  ) : (
                    <Hash className="h-6 w-6" />
                  )}
                </div>
                <h2 className="text-xl font-display font-bold text-[var(--text-primary)]">
                  Welcome to {activeChannel?.type === 'voice' ? '' : '#'}
                  {activeChannel?.name}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] mt-1">
                  {activeChannel?.topic || `This is the start of ${activeChannel?.name} in ${activeServer.name}.`}
                </p>
              </div>

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className="group relative rounded-2xl px-2.5 py-2 -mx-2.5 hover:bg-[var(--bg-hover)] transition-colors"
                >
                  {msg.replyTo && (
                    <div className="ml-12 mb-1 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] truncate">
                      <Reply className="h-3 w-3 shrink-0" />
                      <span className="font-semibold text-[var(--text-secondary)]">{msg.replyTo.authorName}</span>
                      <span className="truncate">{msg.replyTo.content}</span>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const matched = members.find((m) => m.id === msg.authorId);
                        if (matched) {
                          setProfileTarget({ user: matched.id === user.id ? user : matched, initialView: 'profile' });
                        } else if (msg.authorId === user.id) {
                          setProfileTarget({ user, initialView: 'profile' });
                        } else {
                          setProfileTarget({
                            user: {
                              id: msg.authorId,
                              username: msg.authorUsername,
                              displayName: msg.authorName,
                              avatarUrl: msg.authorAvatar,
                              status: 'online',
                              customStatus: '',
                              role: msg.authorRole === 'founder' ? 'admin' : msg.authorRole,
                              isPremium: Boolean(msg.authorIsPremium),
                              badges: [],
                            },
                            initialView: 'profile',
                          });
                        }
                      }}
                      className="mt-0.5 rounded-full hover:opacity-90 cursor-pointer shrink-0"
                      aria-label={`View ${msg.authorName}'s profile`}
                    >
                      <Avatar name={msg.authorName} src={msg.authorAvatar} size="sm" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            const matched = members.find((m) => m.id === msg.authorId);
                            setProfileTarget({
                              user: matched ? (matched.id === user.id ? user : matched) : msg.authorId === user.id ? user : {
                                id: msg.authorId,
                                username: msg.authorUsername,
                                displayName: msg.authorName,
                                avatarUrl: msg.authorAvatar,
                                status: 'online',
                                customStatus: '',
                                role: msg.authorRole === 'founder' ? 'admin' : msg.authorRole,
                                isPremium: Boolean(msg.authorIsPremium),
                                badges: [],
                              },
                              initialView: 'profile',
                            });
                          }}
                          className="text-sm font-semibold hover:underline cursor-pointer"
                          style={{ color: msg.authorRoleColor || 'var(--text-primary)' }}
                        >
                          {msg.authorName}
                        </button>
                        {msg.authorRole !== 'member' && (
                          <span className="text-[11px] font-medium text-[var(--accent-text)] capitalize">
                            {msg.authorRole}
                          </span>
                        )}
                        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                      </div>

                      {msg.content && (
                        <p className="text-[14.5px] text-[var(--text-primary)] leading-relaxed mt-0.5 break-words">
                          {msg.content}
                        </p>
                      )}

                      {msg.attachments.length > 0 && (
                        <div className="mt-2.5 space-y-2 max-w-sm">
                          {msg.attachments.map((att) =>
                            att.type === 'image' ? (
                              <div
                                key={att.id}
                                className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                              >
                                <img
                                  src={att.url}
                                  alt={att.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full max-h-60 object-cover"
                                />
                                <div className="px-3 py-1.5 text-[11px] text-[var(--text-muted)] flex justify-between gap-2">
                                  <span className="truncate">{att.name}</span>
                                  <span className="shrink-0">{att.size}</span>
                                </div>
                              </div>
                            ) : (
                              <div
                                key={att.id}
                                className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5"
                              >
                                <FileText className="h-5 w-5 text-[var(--accent-text)] shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                                    {att.name}
                                  </div>
                                  <div className="text-[11px] text-[var(--text-muted)]">{att.size}</div>
                                </div>
                              </div>
                            )
                          )}
                        </div>
                      )}

                      <div className="mt-2 flex items-center flex-wrap gap-1.5">
                        {msg.reactions.map((r) => (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() => handleReact(msg.id, r.emoji)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors tabular-nums cursor-pointer ${
                              r.reactedByMe
                                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--text-primary)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <span>{r.emoji}</span>
                            <span>{r.count}</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setActiveReactMsgId((cur) => (cur === msg.id ? null : msg.id))}
                          aria-label="Add reaction"
                          className="h-6 w-6 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                        >
                          <SmilePlus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyTo({ authorName: msg.authorName, content: msg.content })}
                          aria-label="Reply to message"
                          className="h-6 w-6 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                        >
                          <Reply className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {activeReactMsgId === msg.id && (
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-2 py-1 animate-vexra-in">
                          {REACTION_CHOICES.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleReact(msg.id, emoji)}
                              className="h-7 w-7 rounded-full hover:bg-[var(--bg-hover)] text-sm flex items-center justify-center cursor-pointer"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* Message Composer */}
        {activeServer && activeChannel && (
          <div className="shrink-0">
            <MessageComposer
              placeholder={`Message #${activeChannel.name}`}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
              onSend={handleSendMessage}
            />
          </div>
        )}
      </div>

      {/* Desktop Right Member Column */}
      {desktopMembersOpen && activeServer && (
        <aside className="hidden lg:flex w-[240px] shrink-0 border-l border-[var(--border-subtle)] flex-col">
          <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
            <span className="text-sm font-semibold text-[var(--text-primary)]">Members</span>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">{members.length}</span>
          </div>
          {renderMemberListContent()}
        </aside>
      )}

      {/* Mobile Server + Channel Slide-Over Drawer */}
      {channelDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/65 backdrop-blur-[2px]"
          onClick={() => setChannelDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Servers and channels"
        >
          <div
            className="w-[90%] max-w-[360px] h-full flex bg-[var(--bg-sidebar)] shadow-2xl animate-drawer-left pt-safe pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-[68px] shrink-0">{renderServerRailContent(true)}</div>
            <div className="flex-1 min-w-0 flex flex-col">
              {renderChannelListContent(true)}
              <button
                type="button"
                onClick={() => {
                  setChannelDrawerOpen(false);
                  onOpenAppDrawer();
                }}
                className="m-2.5 min-h-[40px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                All VEXRA pages
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Member List Drawer */}
      {memberDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[2px]"
          onClick={() => setMemberDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Server members"
        >
          <div
            className="w-[82%] max-w-[310px] h-full bg-[var(--bg-sidebar)] border-l border-[var(--border-subtle)] flex flex-col animate-drawer-right pt-safe pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
              <span className="font-display font-bold text-base text-[var(--text-primary)]">
                Members · {members.length}
              </span>
              <button
                type="button"
                onClick={() => setMemberDrawerOpen(false)}
                aria-label="Close members"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[var(--text-secondary)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderMemberListContent()}
          </div>
        </div>
      )}

      {/* Discover Servers Sheet */}
      <BottomSheet
        open={discoverOpen}
        onClose={() => setDiscoverOpen(false)}
        title="Discover servers"
        subtitle="Join communities or enter an invite code"
      >
        <form onSubmit={handleJoinInvite} className="flex gap-2 mb-5">
          <input
            type="text"
            value={inviteInput}
            onChange={(e) => setInviteInput(e.target.value)}
            placeholder="Invite code (e.g. MONO-35)"
            className="flex-1 min-w-0 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Join
          </button>
        </form>

        <div className="space-y-3">
          {discoverServers.map((srv) => (
            <div
              key={srv.id}
              className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 flex items-start gap-3"
            >
              <div
                className="h-12 w-12 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center font-display font-bold text-white"
                style={{ backgroundColor: srv.accentColor }}
              >
                {srv.iconUrl ? (
                  <img src={srv.iconUrl} alt={srv.name} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                ) : (
                  <span>{srv.acronym}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">{srv.name}</div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">{srv.description}</p>
                <div className="text-[11px] text-[var(--text-muted)] mt-1.5 tabular-nums">
                  {srv.category} · {srv.onlineCount} online · {srv.memberCount} members
                </div>
              </div>
              {srv.joined ? (
                <button
                  type="button"
                  onClick={() => {
                    handleSelectServer(srv);
                    setDiscoverOpen(false);
                  }}
                  className="px-3.5 py-2 rounded-full bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] shrink-0 cursor-pointer"
                >
                  Open
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleJoinServer(srv.id)}
                  className="px-3.5 py-2 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-xs font-medium text-white shrink-0 cursor-pointer"
                >
                  Join
                </button>
              )}
            </div>
          ))}
        </div>
      </BottomSheet>

      {/* Create Server Sheet */}
      <BottomSheet
        open={createServerOpen}
        onClose={() => setCreateServerOpen(false)}
        title="Create a server"
        subtitle="Launch a new space for your community"
      >
        <form onSubmit={handleCreateServer} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Server name</label>
            <input
              type="text"
              required
              value={newServerName}
              onChange={(e) => setNewServerName(e.target.value)}
              placeholder="e.g. Night Builders"
              className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Category</label>
            <select
              value={newServerCat}
              onChange={(e) => setNewServerCat(e.target.value)}
              className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option>Design</option>
              <option>Technology</option>
              <option>Music</option>
              <option>Photography</option>
              <option>Gaming</option>
              <option>Community</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Description</label>
            <textarea
              rows={3}
              value={newServerDesc}
              onChange={(e) => setNewServerDesc(e.target.value)}
              placeholder="What brings people together here?"
              className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
          >
            Create server
          </button>
        </form>
      </BottomSheet>

      {/* Create Channel Sheet */}
      <BottomSheet
        open={createChannelOpen}
        onClose={() => setCreateChannelOpen(false)}
        title="New channel"
        subtitle={activeServer ? `Adding to ${activeServer.name}` : undefined}
      >
        <form onSubmit={handleCreateChannel} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {(['text', 'announcement', 'voice'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setNewChannelType(t)}
                className={`py-2.5 rounded-xl text-xs font-medium capitalize border transition-colors cursor-pointer ${
                  newChannelType === t
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Channel name</label>
            <input
              type="text"
              required
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              placeholder={newChannelType === 'voice' ? 'Studio Call' : 'design-notes'}
              className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Category</label>
            <input
              type="text"
              value={newChannelCat}
              onChange={(e) => setNewChannelCat(e.target.value)}
              placeholder="General"
              className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
          >
            Create channel
          </button>
        </form>
      </BottomSheet>

      {/* Server Settings & Invite Sheet */}
      <BottomSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Server settings & invite"
        subtitle={activeServer?.name}
      >
        {activeServer && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4">
              <div className="text-xs font-medium text-[var(--text-muted)] mb-2">Invite code</div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-lg font-semibold text-[var(--text-primary)]">
                  {activeServer.inviteCode}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="px-3.5 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedInvite ? 'Copied' : 'Copy'}</span>
                  </button>
                  {(activeServer.ownerId === user.id || user.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => handleSaveServerSettings(true)}
                      aria-label="Regenerate invite code"
                      className="p-2 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Server name</label>
              <input
                type="text"
                value={serverNameEdit}
                onChange={(e) => setServerNameEdit(e.target.value)}
                disabled={activeServer.ownerId !== user.id && user.role !== 'admin'}
                className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] disabled:opacity-60 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Description</label>
              <textarea
                rows={3}
                value={serverDescEdit}
                onChange={(e) => setServerDescEdit(e.target.value)}
                disabled={activeServer.ownerId !== user.id && user.role !== 'admin'}
                className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] disabled:opacity-60 focus:outline-none focus:border-[var(--accent)] resize-none"
              />
            </div>

            {activeServer.ownerId === user.id || user.role === 'admin' ? (
              <button
                type="button"
                onClick={() => handleSaveServerSettings(false)}
                className="w-full py-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
              >
                Save changes
              </button>
            ) : (
              <p className="text-xs text-[var(--text-muted)] text-center">
                Only the server owner can edit name and description.
              </p>
            )}
          </div>
        )}
      </BottomSheet>

      {profileTarget && (
        <DiscordProfileSheet
          open={Boolean(profileTarget)}
          onClose={() => setProfileTarget(null)}
          targetUser={profileTarget.user}
          currentUser={user}
          servers={servers}
          activeServerId={activeServer?.id || null}
          initialView={profileTarget.initialView || 'profile'}
          onUserUpdate={(nextUser) => {
            onUserUpdate(nextUser);
            if (activeServer) {
              api
                .getServerMembers(activeServer.id)
                .then((res) => setMembers(res.members))
                .catch(() => {});
              if (activeChannel) {
                api
                  .getChannelMessages(activeServer.id, activeChannel.id)
                  .then((res) => setMessages(res.messages))
                  .catch(() => {});
              }
            }
          }}
          onMessageUser={onMessageUser}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
