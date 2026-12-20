import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  AtSign,
  Check,
  ChevronRight,
  Copy,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  QrCode,
  Search,
  Share,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { FriendRequestItem, PublicUser, UserProfile } from '../types';
import { api } from '../lib/api';
import { getAvatarDecorationOption, getDisplayNameInlineStyle } from '../lib/profileStyles';
import { Avatar, VexraLogo } from './ui';
import { ServerTagChip } from './BadgeStrip';

type FriendsSheetView = 'list' | 'add' | 'username';

function groupFriendsAlphabetically(friends: PublicUser[]): Array<{ letter: string; items: PublicUser[] }> {
  const sorted = [...friends].sort((a, b) =>
    (a.displayName || a.username).localeCompare(b.displayName || b.username, undefined, {
      sensitivity: 'base',
    })
  );
  const buckets = new Map<string, PublicUser[]>();
  for (const friend of sorted) {
    const raw = (friend.displayName || friend.username || '#').trim();
    const first = raw.charAt(0).toUpperCase();
    const key = first || '#';
    const arr = buckets.get(key) || [];
    arr.push(friend);
    buckets.set(key, arr);
  }
  return Array.from(buckets.entries()).map(([letter, items]) => ({ letter, items }));
}

export function FriendsSheet({
  open,
  onClose,
  currentUser,
  onMessageUser,
  onSelectFriend,
  onNotify,
  onFriendsUpdated,
}: {
  open: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onMessageUser: (userId: string) => void;
  onSelectFriend?: (friend: PublicUser) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onFriendsUpdated?: (friends: PublicUser[]) => void;
}) {
  const [view, setView] = useState<FriendsSheetView>('list');
  const [search, setSearch] = useState('');
  const [friends, setFriends] = useState<PublicUser[]>([]);
  const [requests, setRequests] = useState<FriendRequestItem[]>([]);
  const [suggested, setSuggested] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuggested, setShowSuggested] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Add by Username draft
  const [usernameInput, setUsernameInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const inviteLink = useMemo(() => {
    if (typeof window === 'undefined') return `https://vexra.app/add/${currentUser.username}`;
    return `${window.location.origin}/?add=${encodeURIComponent(currentUser.username)}`;
  }, [currentUser.username]);

  const loadFriends = async () => {
    setLoading(true);
    try {
      const res = await api.getFriends();
      setFriends(res.friends);
      setRequests(res.requests);
      setSuggested(res.suggested);
      onFriendsUpdated?.(res.friends);
    } catch (err: any) {
      onNotify(err.message || 'Could not load friends', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setView('list');
    setSearch('');
    setShowSuggested(false);
    setShowQrModal(false);
    loadFriends();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showQrModal) setShowQrModal(false);
      else if (view === 'username') setView('add');
      else if (view === 'add') setView('list');
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, view, showQrModal, onClose]);

  const filteredFriends = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        f.username.toLowerCase().includes(q) ||
        f.serverTag?.code?.toLowerCase().includes(q)
    );
  }, [friends, search]);

  const groupedFriends = useMemo(() => groupFriendsAlphabetically(filteredFriends), [filteredFriends]);

  const incomingRequests = useMemo(
    () => requests.filter((r) => r.direction === 'incoming'),
    [requests]
  );

  if (!open) return null;

  const copyInviteLink = async (label = 'Invite link copied') => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      onNotify(label);
    } catch {
      onNotify(`Copy manually: @${currentUser.username}`, 'info');
    }
  };

  const handleShareInvite = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Add me on VEXRA',
          text: `Add @${currentUser.username} on VEXRA`,
          url: inviteLink,
        });
        return;
      } catch {
        // User cancelled or unsupported; fall back to copy
      }
    }
    await copyInviteLink();
  };

  const handleSendRequest = async (targetUsername: string, note?: string) => {
    const clean = targetUsername.trim().replace(/^@/, '');
    if (!clean) return;
    setSending(true);
    setBusyId(clean);
    try {
      await api.sendFriendRequest(clean, note);
      onNotify(`Friend request sent to @${clean}`);
      setUsernameInput('');
      setNoteInput('');
      await loadFriends();
      if (view === 'username') setView('list');
    } catch (err: any) {
      onNotify(err.message || 'Could not send friend request', 'error');
    } finally {
      setSending(false);
      setBusyId(null);
    }
  };

  const handleRespondRequest = async (reqId: string, action: 'accept' | 'decline') => {
    setBusyId(reqId);
    try {
      await api.respondFriendRequest(reqId, action);
      onNotify(action === 'accept' ? 'Friend request accepted' : 'Request declined');
      await loadFriends();
    } catch (err: any) {
      onNotify(err.message || 'Could not update request', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Friends"
    >
      <div
        className="relative w-full sm:max-w-[430px] h-[94dvh] sm:h-[82dvh] max-h-[820px] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[#0d0d12] border border-white/10 shadow-2xl overflow-hidden animate-sheet-up text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2 flex justify-center sm:hidden shrink-0">
          <div className="h-1 w-10 rounded-full bg-white/30" />
        </div>

        {/* ============== HEADER ============== */}
        <header className="shrink-0 flex items-center justify-between px-4 h-13 border-b border-white/[0.06]">
          {view === 'list' ? (
            <>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close friends"
                className="h-9 w-9 -ml-1.5 rounded-full flex items-center justify-center text-white/85 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <h2 className="font-display font-bold text-base text-white">Friends</h2>
              <button
                type="button"
                onClick={() => setView('add')}
                className="min-h-[36px] px-2.5 rounded-full text-sm font-semibold text-[#818cf8] hover:text-[#a5b4fc] hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
              >
                Add Friends
              </button>
            </>
          ) : view === 'add' ? (
            <>
              <button
                type="button"
                onClick={() => setView('list')}
                aria-label="Back to friends"
                className="h-9 w-9 -ml-1.5 rounded-full flex items-center justify-center text-white/85 hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h2 className="font-display font-bold text-base text-white">Add Friends</h2>
              <span className="w-9" />
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setView('add')}
                aria-label="Back to add friends"
                className="h-9 w-9 -ml-1.5 rounded-full flex items-center justify-center text-white/85 hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h2 className="font-display font-bold text-base text-white">Add by Username</h2>
              <span className="w-9" />
            </>
          )}
        </header>

        {/* ============== BODY ============== */}
        <div className="flex-1 overflow-y-auto vexra-scroll pb-6 pb-safe">
          {/* ---------- VIEW 1: FRIENDS LIST ---------- */}
          {view === 'list' && (
            <div className="p-4 space-y-4">
              {/* Search bar */}
              <div className="relative">
                <Search className="h-4 w-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  className="w-full rounded-xl bg-[#16161e] border border-white/[0.08] pl-10 pr-8 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#5865F2]"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full flex items-center justify-center text-white/45 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Pending incoming friend requests */}
              {incomingRequests.length > 0 && !search && (
                <section className="space-y-2">
                  <div className="px-1 text-xs font-semibold text-[#a5b4fc]">
                    Pending Requests · {incomingRequests.length}
                  </div>
                  <div className="rounded-2xl bg-[#16161e] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
                    {incomingRequests.map((req) => (
                      <div key={req.id} className="px-3.5 py-3 space-y-2">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={req.user.displayName}
                            src={req.user.avatarUrl}
                            size="sm"
                            status={req.user.status}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {req.user.displayName}
                            </div>
                            <div className="text-xs text-white/50 truncate">@{req.user.username}</div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => handleRespondRequest(req.id, 'accept')}
                              aria-label="Accept request"
                              className="h-9 w-9 rounded-full bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 flex items-center justify-center cursor-pointer disabled:opacity-50"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => handleRespondRequest(req.id, 'decline')}
                              aria-label="Decline request"
                              className="h-9 w-9 rounded-full bg-white/[0.07] text-white/60 hover:text-rose-400 hover:bg-rose-500/15 flex items-center justify-center cursor-pointer disabled:opacity-50"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        {req.note && (
                          <div className="ml-11 rounded-xl bg-black/30 border border-white/[0.06] px-3 py-2 text-xs text-white/80">
                            “{req.note}”
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Alphabetically grouped friends */}
              {loading && friends.length === 0 ? (
                <div className="py-12 text-center text-sm text-white/50">Loading friends…</div>
              ) : groupedFriends.length === 0 ? (
                <div className="py-14 px-6 text-center space-y-3">
                  <div className="h-14 w-14 rounded-2xl bg-white/[0.06] flex items-center justify-center mx-auto text-[#818cf8]">
                    <Users className="h-7 w-7" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {search ? 'No matching friends' : 'No friends yet'}
                    </div>
                    <p className="text-xs text-white/50 mt-1">
                      {search
                        ? 'Try a different display name or username.'
                        : 'Tap Add Friends to connect with people on VEXRA.'}
                    </p>
                  </div>
                  {!search && (
                    <button
                      type="button"
                      onClick={() => setView('add')}
                      className="px-5 py-2.5 rounded-full bg-[#5865F2] hover:bg-[#4c58dd] text-xs font-semibold text-white cursor-pointer"
                    >
                      Add Friends
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedFriends.map((group) => (
                    <section key={group.letter} className="space-y-1.5">
                      <div className="px-1.5 text-xs font-semibold text-white/55">{group.letter}</div>
                      <div className="rounded-2xl bg-[#16161e] border border-white/[0.06] divide-y divide-white/[0.05] overflow-hidden">
                        {group.items.map((friend) => {
                          const dec = getAvatarDecorationOption(friend.avatarDecoration);
                          return (
                            <div
                              key={friend.id}
                              onClick={() => onSelectFriend?.(friend)}
                              className="px-3.5 py-2.5 flex items-center gap-3 hover:bg-white/[0.03] transition-colors cursor-pointer"
                            >
                              <div
                                className="rounded-full shrink-0"
                                style={
                                  dec.id !== 'none'
                                    ? { background: dec.ringCss, padding: 2 }
                                    : undefined
                                }
                              >
                                <Avatar
                                  name={friend.displayName}
                                  src={friend.avatarUrl}
                                  size="md"
                                  status={friend.status}
                                />
                              </div>

                              <div className="flex-1 min-w-0 flex items-center gap-2">
                                <span
                                  className="text-sm truncate"
                                  style={getDisplayNameInlineStyle(friend.displayNameStyle)}
                                >
                                  {friend.displayName}
                                </span>
                                {friend.serverTag && <ServerTagChip tag={friend.serverTag} />}
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onNotify(`Calling ${friend.displayName} is not available in web preview`, 'info');
                                  }}
                                  aria-label={`Call ${friend.displayName}`}
                                  className="h-9 w-9 rounded-full flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                                >
                                  <Phone className="h-[18px] w-[18px]" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onMessageUser(friend.id);
                                    onClose();
                                  }}
                                  aria-label={`Message ${friend.displayName}`}
                                  className="h-9 w-9 rounded-full flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                                >
                                  <MessageCircle className="h-[18px] w-[18px]" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------- VIEW 2: ADD FRIENDS ---------- */}
          {view === 'add' && (
            <div className="p-4 space-y-5 animate-vexra-in">
              {/* Share Invite Action Rail */}
              <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pb-1 px-0.5">
                {[
                  {
                    label: 'Share Invite',
                    icon: Share,
                    bg: 'bg-[#1c1c26]',
                    color: 'text-white',
                    onClick: handleShareInvite,
                  },
                  {
                    label: 'Copy Link',
                    icon: Link2,
                    bg: 'bg-[#1c1c26]',
                    color: 'text-white',
                    onClick: () => copyInviteLink(),
                  },
                  {
                    label: 'QR Code',
                    icon: QrCode,
                    bg: 'bg-[#1c1c26]',
                    color: 'text-white',
                    onClick: () => setShowQrModal(true),
                  },
                  {
                    label: 'Messages',
                    icon: MessageSquare,
                    bg: 'bg-[#22c55e]',
                    color: 'text-white',
                    onClick: () => {
                      window.location.href = `sms:?&body=${encodeURIComponent(`Add @${currentUser.username} on VEXRA: ${inviteLink}`)}`;
                    },
                  },
                  {
                    label: 'Email',
                    icon: Mail,
                    bg: 'bg-[#38bdf8]',
                    color: 'text-white',
                    onClick: () => {
                      window.location.href = `mailto:?subject=${encodeURIComponent('Add me on VEXRA')}&body=${encodeURIComponent(`Add @${currentUser.username} on VEXRA: ${inviteLink}`)}`;
                    },
                  },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.label}
                      type="button"
                      onClick={action.onClick}
                      className="flex flex-col items-center gap-1.5 shrink-0 w-[68px] cursor-pointer group"
                    >
                      <span
                        className={`h-13 w-13 rounded-2xl ${action.bg} border border-white/[0.08] flex items-center justify-center ${action.color} group-hover:scale-105 transition-transform`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-medium text-white/75 text-center leading-tight">
                        {action.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Add by Username row */}
              <button
                type="button"
                onClick={() => setView('username')}
                className="w-full min-h-[54px] rounded-2xl bg-[#16161e] border border-white/[0.07] px-4 flex items-center justify-between hover:bg-[#1d1d29] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <AtSign className="h-5 w-5 text-white/80" />
                  <span className="text-sm font-semibold text-white">Add by Username</span>
                </span>
                <ChevronRight className="h-4 w-4 text-white/45" />
              </button>

              {/* Find your friends hero & real suggested VEXRA users */}
              <div className="pt-4 text-center space-y-4">
                <div className="relative h-28 w-44 mx-auto flex items-center justify-center">
                  <div className="absolute left-3 rotate-[-10deg] h-24 w-16 rounded-2xl bg-[#5865F2]/25 border border-[#5865F2]/50 flex items-center justify-center">
                    <Users className="h-7 w-7 text-[#a5b4fc]" />
                  </div>
                  <div className="absolute right-3 rotate-[10deg] h-24 w-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center">
                    <UserPlus className="h-7 w-7 text-emerald-300" />
                  </div>
                  <div className="relative z-10 rounded-full p-2.5 bg-[#0d0d12] border border-white/10 shadow-xl">
                    <VexraLogo size={38} />
                  </div>
                </div>

                <div className="space-y-1.5 px-4">
                  <h3 className="font-display font-bold text-xl text-white">Find your friends</h3>
                  <p className="text-xs sm:text-sm text-white/60 leading-relaxed">
                    Discover people already on VEXRA or invite friends with your personal link.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSuggested((prev) => !prev)}
                  className="w-full min-h-[48px] rounded-full bg-[#5865F2] hover:bg-[#4b57dc] active:scale-[0.99] text-sm font-semibold text-white transition-all cursor-pointer"
                >
                  {showSuggested ? 'Hide suggestions' : 'Find friends'}
                </button>
              </div>

              {showSuggested && (
                <section className="space-y-2 animate-vexra-in pt-1">
                  <div className="px-1 text-xs font-semibold text-white/55">
                    Suggested on VEXRA ({suggested.length})
                  </div>
                  {suggested.length === 0 ? (
                    <div className="rounded-2xl bg-[#16161e] border border-white/[0.06] p-5 text-center text-xs text-white/55">
                      You have already added or requested everyone available right now.
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#16161e] border border-white/[0.06] divide-y divide-white/[0.05] overflow-hidden">
                      {suggested.map((person) => (
                        <div key={person.id} className="px-3.5 py-2.5 flex items-center gap-3">
                          <Avatar
                            name={person.displayName}
                            src={person.avatarUrl}
                            size="md"
                            status={person.status}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {person.displayName}
                            </div>
                            <div className="text-xs text-white/50 truncate">@{person.username}</div>
                          </div>
                          <button
                            type="button"
                            disabled={busyId === person.username}
                            onClick={() => handleSendRequest(person.username)}
                            className="px-3.5 py-1.5 rounded-full bg-[#5865F2] hover:bg-[#4b57dc] text-xs font-semibold text-white cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            {busyId === person.username ? '…' : 'Add'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {/* ---------- VIEW 3: ADD BY USERNAME ---------- */}
          {view === 'username' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendRequest(usernameInput, noteInput);
              }}
              className="p-4 flex flex-col gap-5 animate-vexra-in"
            >
              <div>
                <label
                  htmlFor="add-friend-username"
                  className="block text-xs font-semibold text-white/80 mb-2"
                >
                  Who would you like to add as a friend?
                </label>
                <input
                  id="add-friend-username"
                  type="text"
                  autoFocus
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Enter a username"
                  className="w-full rounded-xl bg-[#09090d] border border-[#5865F2] px-3.5 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5865F2]/40"
                />
              </div>

              <div>
                <label
                  htmlFor="add-friend-note"
                  className="block text-xs font-semibold text-white/80 mb-2"
                >
                  Personalize your request (Optional)
                </label>
                <div className="relative rounded-xl bg-[#09090d] border border-white/12 focus-within:border-[#5865F2]">
                  <textarea
                    id="add-friend-note"
                    rows={4}
                    maxLength={120}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Say hello…"
                    className="w-full bg-transparent px-3.5 pt-3 pb-7 text-sm text-white placeholder:text-white/35 focus:outline-none resize-none"
                  />
                  <span className="absolute right-3 bottom-2 text-[11px] text-white/45 tabular-nums">
                    {120 - noteInput.length}
                  </span>
                </div>
                <p className="text-[11px] text-white/50 mt-2 leading-relaxed">
                  What you write here will also show up in your DM if you become friends.
                </p>
              </div>

              <button
                type="submit"
                disabled={sending || !usernameInput.trim()}
                className="mt-2 w-full min-h-[48px] rounded-full bg-[#5865F2] hover:bg-[#4b57dc] text-sm font-semibold text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {sending ? 'Sending…' : 'Send Friend Request'}
              </button>
            </form>
          )}
        </div>

        {/* Share Handle / Invite Card Modal */}
        {showQrModal && (
          <div
            className="absolute inset-0 z-30 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
            onClick={() => setShowQrModal(false)}
          >
            <div
              className="w-full max-w-[300px] rounded-3xl bg-[#16161f] border border-white/12 p-6 text-center space-y-4 animate-vexra-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center">
                <Avatar name={currentUser.displayName} src={currentUser.avatarUrl} size="lg" />
              </div>
              <div>
                <div className="font-display font-bold text-lg text-white">{currentUser.displayName}</div>
                <div className="text-xs text-[#a5b4fc] mt-0.5">@{currentUser.username}</div>
              </div>
              <div className="rounded-2xl bg-white p-4 flex items-center justify-center">
                <div className="grid grid-cols-7 gap-1 w-32 h-32">
                  {Array.from({ length: 49 }).map((_, idx) => {
                    const charCode = currentUser.username.charCodeAt(idx % currentUser.username.length) || 7;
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
              <p className="text-[11px] text-white/50">
                Share your username or link to add friends on VEXRA.
              </p>
              <button
                type="button"
                onClick={() => copyInviteLink('Friend link copied')}
                className="w-full py-2.5 rounded-full bg-[#5865F2] hover:bg-[#4b57dc] text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Invite Link</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
