import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Coins,
  FilePlus2,
  Gem,
  Heart,
  Menu,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Trophy,
} from 'lucide-react';
import type { CommunityServer, NavPage, PublicUser, ShopProduct, UserProfile } from '../types';
import { api } from '../lib/api';
import { getStatusColor, getStatusLabel } from '../lib/format';
import {
  DEFAULT_THEME_ACCENT,
  DEFAULT_THEME_PRIMARY,
  getAvatarDecorationOption,
  getDisplayNameInlineStyle,
  getNameplateOption,
  getProfileEffectOverlayStyle,
  getProfileFrameStyle,
  getProfileThemeBackground,
} from '../lib/profileStyles';
import { Avatar, VexraLogo } from '../components/ui';
import { BadgeStrip, LegacyUsernameBadge, ServerTagChip } from '../components/BadgeStrip';
import { DiscordProfileSheet } from '../components/DiscordProfileSheet';
import { FriendsSheet } from '../components/FriendsSheet';

function formatShortDate(iso?: string): string {
  if (!iso) return 'Unknown';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function renderBioWithLinks(bio: string) {
  const lines = bio.split('\n');
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  return lines.map((line, idx) => {
    const parts = line.split(urlRegex);
    return (
      <div key={idx} className={line.trim() === '' ? 'h-3' : 'leading-relaxed'}>
        {parts.map((part, pIdx) => {
          if (/^https?:\/\/[^\s]+$/.test(part)) {
            return (
              <a
                key={pIdx}
                href={part}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#4ea1ff] font-semibold hover:underline break-all"
              >
                {part}
              </a>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </div>
    );
  });
}

export function ProfilePage({
  user,
  onUserUpdate,
  onNavigate,
  onNotify,
  onOpenDrawer,
  unreadNotifications,
  onMessageUser,
}: {
  user: UserProfile;
  onUserUpdate: (next: UserProfile) => void;
  onNavigate: (page: NavPage) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onOpenDrawer: () => void;
  unreadNotifications: number;
  onMessageUser: (userId: string) => void;
}) {
  const [tab, setTab] = useState<'main' | 'activity' | 'wishlist'>('main');
  const [servers, setServers] = useState<CommunityServer[]>([]);
  const [friends, setFriends] = useState<PublicUser[]>([]);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [sheetView, setSheetView] = useState<'profile' | 'edit-main' | 'edit-server' | 'edit-status' | null>(null);
  const [friendsSheetOpen, setFriendsSheetOpen] = useState(false);
  const [friendProfileTarget, setFriendProfileTarget] = useState<PublicUser | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);

  // Private Note (only visible to you)
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(user.privateNote || '');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    setBannerFailed(false);
  }, [user.bannerUrl]);

  useEffect(() => {
    setNoteDraft(user.privateNote || '');
  }, [user.privateNote]);

  useEffect(() => {
    api
      .getServers()
      .then((res) => setServers(res.servers))
      .catch(() => {});
    api
      .getFriends()
      .then((res) => setFriends(res.friends))
      .catch(() => {});
    api
      .getShopCatalog()
      .then((res) => setProducts(res.products))
      .catch(() => {});
  }, []);

  const wishlistedProducts = useMemo(() => {
    const ids = new Set(user.wishlist || []);
    return products.filter((p) => ids.has(p.id));
  }, [products, user.wishlist]);

  const primary = user.themePrimary || DEFAULT_THEME_PRIMARY;
  const accent = user.themeAccent || user.accentColor || DEFAULT_THEME_ACCENT;
  const decorationOpt = getAvatarDecorationOption(user.avatarDecoration);
  const effectOverlayStyle = getProfileEffectOverlayStyle(user.profileEffect);
  const frameStyle = getProfileFrameStyle(user.profileFrame, accent);
  const nameplateOpt = getNameplateOption(user.nameplate);
  const pageBg = getProfileThemeBackground(primary, accent);

  const handleSaveNote = async () => {
    setSavingNote(true);
    try {
      const res = await api.updateProfile({ privateNote: noteDraft });
      onUserUpdate(res.user);
      setEditingNote(false);
      onNotify('Note saved');
    } catch (err: any) {
      onNotify(err.message || 'Could not save note', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleRemoveWishlist = async (productId: string) => {
    const next = (user.wishlist || []).filter((id) => id !== productId);
    try {
      const res = await api.updateProfile({ wishlist: next });
      onUserUpdate(res.user);
      onNotify('Removed from Wishlist');
    } catch (err: any) {
      onNotify(err.message || 'Could not update Wishlist', 'error');
    }
  };

  const visibleFriends = friends.slice(0, 5);

  return (
    <div
      className="relative h-full overflow-y-auto vexra-scroll text-[var(--text-primary)] vexra-page"
      style={{ background: "var(--bg-canvas)" }}
    >
      {/* Optional Profile Effect overlay */}
      {effectOverlayStyle && (
        <div className="pointer-events-none fixed inset-0 z-0" style={effectOverlayStyle} />
      )}

      {/* Centered mobile-native profile column (full-bleed on iPhone, refined on desktop) */}
      <div className="relative z-10 w-full max-w-[540px] mx-auto min-h-full pb-28 lg:pb-24" style={{ background: pageBg }}>
        {/* Full-bleed Top Banner */}
        <div
          className="relative h-40 sm:h-48 w-full overflow-hidden lg:rounded-b-[28px]"
          style={frameStyle}
        >
          {user.bannerUrl && !bannerFailed ? (
            <img
              src={user.bannerUrl}
              alt={`${user.displayName} banner`}
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background: `radial-gradient(circle at 22% 18%, ${accent}55, transparent 60%), linear-gradient(145deg, ${primary} 0%, #050507 100%)`,
              }}
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to top, ${primary} 0%, ${primary}44 45%, rgba(0,0,0,0.22) 100%)`,
            }}
          />

          {/* Top-left menu + unread badge pill matching Discord iOS header */}
          <div className="absolute top-0 left-3.5 right-3.5 flex -translate-y-5 items-center justify-between pt-safe">
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Open menu"
              className="h-9 px-2.5 rounded-full bg-black/55 backdrop-blur-md border border-white/10 inline-flex items-center gap-1.5 text-white hover:bg-black/75 transition-colors cursor-pointer"
            >
              <Menu className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Settings"
              className="h-9 w-9 rounded-full bg-black/55 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/90 hover:bg-black/75 transition-colors cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Profile Identity Section */}
        <div className="px-4 sm:px-5">
          {/* Avatar overlapping banner + Thought-bubble status */}
          <div className="-mt-11 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSheetView('edit-main')}
              aria-label="Open profile editor"
              className={`relative mt-[58px] shrink-0 rounded-full ${user.avatarUrl ? 'p-0' : 'p-1'} cursor-pointer`}
              style={{ backgroundColor: user.avatarUrl ? 'transparent' : primary }}
            >
              <div
                className="rounded-full"
                style={
                  decorationOpt.id !== 'none' && !user.avatarUrl
                    ? {
                        background: decorationOpt.ringCss,
                        padding: 3,
                        boxShadow: decorationOpt.glowCss,
                      }
                    : undefined
                }
              >
                <Avatar name={user.displayName} src={user.avatarUrl} size="xl" status={user.status} />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSheetView('edit-status')}
              aria-label="Edit custom status"
              className="mt-[42px] min-h-[40px] max-w-[170px] rounded-[14px] bg-[#1f1f27] border border-white/[0.08] px-3 py-2.5 flex items-start gap-2 text-left shadow-lg hover:bg-[#292933] transition-colors cursor-pointer"
            >
              <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-white/[0.14] flex items-center justify-center">
                <Plus className="h-3 w-3 text-white/85" strokeWidth={2.5} />
              </span>
              <span className="min-w-0 text-[10px] leading-[1.25] italic text-white/90 line-clamp-2">
                {user.statusEmoji ? <span className="mr-1 not-italic">{user.statusEmoji}</span> : null}
                {user.customStatus || "What's your most useless talent?"}
              </span>
            </button>

          </div>

          {/* Display Name + Chevron Quick Menu */}
          <div className="mt-3 relative">
            <div className="flex items-center gap-1.5 flex-wrap">
              <div
                className={`inline-flex items-center gap-2 rounded-xl ${
                  nameplateOpt.id !== 'none' ? 'px-2.5 py-1 border border-white/10' : ''
                }`}
                style={nameplateOpt.id !== 'none' ? { background: nameplateOpt.background } : undefined}
              >
                <h1 className="text-2xl sm:text-[26px] leading-tight" style={getDisplayNameInlineStyle(user.displayNameStyle)}>
                  {user.displayName}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setQuickMenuOpen((prev) => !prev)}
                aria-label="Account quick menu"
                className="h-7 w-7 rounded-full flex items-center justify-center text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${quickMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {quickMenuOpen && (
              <div className="mt-2 rounded-2xl bg-[#16161f] border border-white/12 p-1.5 shadow-2xl max-w-[260px] animate-vexra-in">
                <button
                  type="button"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setSheetView('edit-main');
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#a78bfa]" />
                  <span>Edit Main Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setSheetView('edit-server');
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#a78bfa]" />
                  <span>Per-server Profiles</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    onNavigate('admin');
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#a78bfa]" />
                  <span>Admin Console</span>
                </button>
              </div>
            )}

            {/* Handle + Server Tag pill + Badge Strip */}
            <div className="mt-1.5 flex items-center flex-wrap gap-2 text-sm text-white/78">
              <span>@{user.username}</span>
              {user.pronouns && (
                <>
                  <span className="text-white/30">·</span>
                  <span className="text-white/65">{user.pronouns}</span>
                </>
              )}
              {user.serverTag && <ServerTagChip tag={user.serverTag} />}
              {user.showLegacyBadge && <LegacyUsernameBadge />}
              <div className="inline-flex items-center rounded-lg bg-[#14141c] border border-white/[0.07] px-1.5 py-0.5">
                <BadgeStrip badges={user.badges} isPremium={user.isPremium} />
              </div>
            </div>
          </div>

          {/* Full-width Edit Profile pill button */}
          <button
            type="button"
            onClick={() => setSheetView('edit-main')}
            className="mt-4 w-full min-h-[46px] rounded-full border active:scale-[0.99] text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer" style={{ backgroundColor: "#171720", borderColor: `${accent}99`, color: accent, boxShadow: `0 8px 24px ${accent}22` }}
          >
            <Pencil className="h-4 w-4" />
            <span>Edit Profile</span>
          </button>

          {/* Reference-style profile tabs */}
          <div className="mt-4 grid grid-cols-3 border-b border-white/[0.10]">
            <button
              type="button"
              onClick={() => setTab('main')}
              className={`py-3.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === 'main' ? 'border-white text-white' : 'border-transparent text-white/50 hover:text-white/80'
              }`}
            >
              Main
            </button>
            <button
              type="button"
              onClick={() => setTab('activity')}
              className={`py-3.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === 'activity' ? 'border-white text-white' : 'border-transparent text-white/50 hover:text-white/80'
              }`}
            >
              Activity
            </button>
            <button
              type="button"
              onClick={() => setTab('wishlist')}
              className={`py-3.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === 'wishlist' ? 'border-white text-white' : 'border-transparent text-white/50 hover:text-white/80'
              }`}
            >
              Wishlist{wishlistedProducts.length > 0 ? ` (${wishlistedProducts.length})` : ''}
            </button>
          </div>

          {/* ============== MAIN TAB CONTENT ============== */}
          {tab === 'main' ? (
            <div className="mt-4 space-y-3.5 animate-vexra-in">
              {/* VEXRA Tokens Balance card (matches "Orbs Balance" card) */}
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="w-full rounded-2xl bg-[#111116]/95 border border-white/[0.07] px-4 py-3 flex items-center justify-between hover:bg-[#171720] transition-colors cursor-pointer"
              >
                <span className="text-sm font-semibold text-white">Tokens Balance</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#24242f] border border-white/[0.08] px-3 py-1 text-sm font-semibold text-white tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-[#c4b5fd]" />
                  <span>{user.tokens.toLocaleString()}</span>
                </span>
              </button>

              {/* Bio section with clickable blue links */}
              <section className="px-1 pt-2">
                <h2 className="text-xs font-semibold text-white/65 mb-2">Bio</h2>
                <div className="text-[15px] text-white/95 space-y-0.5 max-h-36 overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] pr-1">
                  {user.bio ? (
                    renderBioWithLinks(user.bio)
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSheetView('edit-main')}
                      className="text-sm text-white/45 hover:text-white/75 cursor-pointer"
                    >
                      Add a bio to personalize your profile.
                    </button>
                  )}
                </div>
              </section>

              {/* Member Since */}
              <section className="px-1 pt-1">
                <h2 className="text-xs font-semibold text-white/65 mb-2">Member Since</h2>
                <div className="flex items-center flex-wrap gap-x-2.5 gap-y-2 text-sm text-white/90 tabular-nums">
                  <span className="inline-flex items-center gap-2">
                    <VexraLogo size={18} />
                    <span>{formatShortDate(user.joinedAt)}</span>
                  </span>
                  {user.isPremium && (
                    <>
                      <span className="text-white/30">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Gem className="h-4 w-4 text-[#c4b5fd]" />
                        <span>{formatShortDate(user.boostedAt || user.joinedAt)}</span>
                      </span>
                    </>
                  )}
                </div>
              </section>

              {/* Friends row card with overlapping avatar stack */}
              <button
                type="button"
                onClick={() => setFriendsSheetOpen(true)}
                className="w-full rounded-2xl bg-[#111116]/95 border border-white/[0.07] px-4 py-3.5 flex items-center justify-between hover:bg-[#171720] transition-colors cursor-pointer"
              >
                <span className="text-sm font-semibold text-white">Friends</span>
                <div className="flex items-center gap-2.5">
                  {visibleFriends.length > 0 ? (
                    <div className="flex items-center -space-x-2.5">
                      {visibleFriends.map((fr) => (
                        <div
                          key={fr.id}
                          className="rounded-full ring-2 ring-[#111116] shrink-0"
                        >
                          <Avatar name={fr.displayName} src={fr.avatarUrl} size="xs" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-white/45 tabular-nums">{user.friendsCount}</span>
                  )}
                  <ChevronRight className="h-4 w-4 text-white/45 shrink-0" />
                </div>
              </button>

              {/* Private Note (only visible to you) */}
              <section className="px-1 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingNote((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-white/65 hover:text-white transition-colors cursor-pointer"
                >
                  <span>Note (only visible to you)</span>
                  <FilePlus2 className="h-3.5 w-3.5" />
                </button>

                {editingNote ? (
                  <div className="mt-2 space-y-2">
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Write a private reminder for yourself…"
                      className="w-full rounded-xl bg-[#111116] border border-white/12 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#818cf8] resize-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNote(false);
                          setNoteDraft(user.privateNote || '');
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-white/[0.08] text-xs font-medium text-white/75 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingNote}
                        onClick={handleSaveNote}
                        className="px-4 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6c4bff] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                      >
                        {savingNote ? 'Saving…' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : (
                  user.privateNote && (
                    <p
                      onClick={() => setEditingNote(true)}
                      className="mt-1.5 text-xs text-white/70 whitespace-pre-wrap cursor-pointer hover:text-white"
                    >
                      {user.privateNote}
                    </p>
                  )
                )}
              </section>
            </div>
          ) : tab === 'activity' ? (
            /* ============== ACTIVITY TAB CONTENT ============== */
            <div className="mt-4 space-y-3.5 animate-vexra-in">
              <button
                type="button"
                onClick={() => setSheetView('edit-status')}
                className="w-full rounded-2xl bg-[#171719] border border-white/[0.09] p-4 text-left hover:bg-[#202023] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-white/65">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: getStatusColor(user.status) }} />
                    <span>{getStatusLabel(user.status)}</span>
                  </div>
                  <span className="text-[11px] font-medium text-white/45">Edit status</span>
                </div>
                <div className="flex items-center gap-3.5">
                  <div className="h-14 w-14 rounded-xl bg-[#211b35] border border-white/10 flex items-center justify-center shrink-0 text-2xl">
                    {user.statusEmoji || <Sparkles className="h-6 w-6 text-[#a78bfa]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-semibold text-white truncate">{user.customStatus || 'Set a custom status'}</div>
                    <div className="text-xs text-white/60 mt-0.5 flex items-center gap-1.5">
                      <Trophy className="h-3.5 w-3.5 text-[#a78bfa]" />
                      <span>{user.streakDays} day streak · {user.serversCount} servers</span>
                    </div>
                  </div>
                </div>
              </button>

              <section className="pt-2">
                <h2 className="text-sm font-semibold text-white mb-3">Servers</h2>
                {servers.length > 0 ? (
                  <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#171719] divide-y divide-white/[0.08]">
                    {servers.filter((server) => server.joined).map((server) => (
                      <button
                        key={server.id}
                        type="button"
                        onClick={() => onNavigate('community')}
                        className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-white/[0.04] transition-colors"
                      >
                        <div className="h-10 w-10 rounded-xl bg-[#24212e] border border-white/10 overflow-hidden flex items-center justify-center shrink-0 text-sm font-bold text-white">
                          {server.iconUrl ? <img src={server.iconUrl} alt="" className="h-full w-full object-cover" /> : server.acronym}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-white truncate">{server.name}</div>
                          <div className="text-xs text-white/50">{server.onlineCount.toLocaleString()} online · {server.memberCount.toLocaleString()} members</div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-white/40" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-white/[0.09] bg-[#171719] p-5 text-sm text-white/50">No servers to show yet.</div>
                )}
              </section>
            </div>
          ) : (
            /* ============== WISHLIST TAB CONTENT ============== */
            <div className="mt-4 space-y-3 animate-vexra-in">
              {wishlistedProducts.length === 0 ? (
                <div className="rounded-2xl bg-[#111116]/90 border border-white/[0.07] p-8 text-center space-y-3">
                  <div className="h-12 w-12 rounded-2xl bg-white/[0.06] flex items-center justify-center mx-auto text-[#a78bfa]">
                    <Heart className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Your Wishlist is empty</div>
                    <p className="text-xs text-white/55 mt-1">
                      Save themes, badges, or memberships from the Shop to keep track of them here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('shop')}
                    className="px-5 py-2.5 rounded-full bg-[#3a3a42] hover:bg-[#484852] text-xs font-semibold text-white cursor-pointer"
                  >
                    Browse Shop
                  </button>
                </div>
              ) : (
                wishlistedProducts.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#111116]/95 border border-white/[0.07] p-3.5 flex items-center gap-3"
                  >
                    <div className="h-12 w-12 rounded-xl bg-white/[0.06] overflow-hidden shrink-0 flex items-center justify-center">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ShoppingBag className="h-5 w-5 text-[#a78bfa]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{item.name}</div>
                      <div className="text-xs text-white/55 truncate">
                        {item.priceUsd
                          ? `$${item.priceUsd.toFixed(2)}`
                          : `${item.priceTokens?.toLocaleString() || 0} Tokens`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveWishlist(item.id)}
                      aria-label={`Remove ${item.name} from wishlist`}
                      className="h-9 w-9 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center hover:bg-rose-500/25 cursor-pointer shrink-0"
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Compact four-action profile dock matching the reference layout */}
      <div className="fixed left-1/2 lg:left-[calc(50%+36px)] -translate-x-1/2 bottom-[calc(18px+env(safe-area-inset-bottom,0px))] lg:bottom-6 z-30 pointer-events-auto">
        <div className="flex items-center gap-0.5 rounded-[26px] bg-[#17171c]/95 backdrop-blur-xl border border-white/[0.12] px-2 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="min-w-[66px] px-2 py-1.5 rounded-2xl flex flex-col items-center gap-1 text-white/90 hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <Trophy className="h-5 w-5" />
            <span className="text-[11px] font-medium leading-none">Quests</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="min-w-[66px] px-2 py-1.5 rounded-2xl flex flex-col items-center gap-1 text-white/90 hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <Store className="h-5 w-5" />
            <span className="text-[11px] font-medium leading-none">Shop</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="min-w-[66px] px-2 py-1.5 rounded-2xl flex flex-col items-center gap-1 text-white/90 hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <Gem className="h-5 w-5" />
            <span className="text-[11px] font-medium leading-none">Nitro</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="min-w-[66px] px-2 py-1.5 rounded-2xl flex flex-col items-center gap-1 text-white/90 hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <Settings className="h-5 w-5" />
            <span className="text-[11px] font-medium leading-none">Settings</span>
          </button>
        </div>
      </div>

      {/* Tabbed Profile Editor & Profile Sheet */}
      <DiscordProfileSheet
        open={sheetView !== null}
        onClose={() => setSheetView(null)}
        targetUser={user}
        currentUser={user}
        servers={servers}
        initialView={sheetView || 'profile'}
        onUserUpdate={onUserUpdate}
        onNotify={onNotify}
      />

      {/* Friends / Add Friends / Add by Username sheet */}
      <FriendsSheet
        open={friendsSheetOpen}
        onClose={() => setFriendsSheetOpen(false)}
        currentUser={user}
        onMessageUser={onMessageUser}
        onSelectFriend={(fr) => setFriendProfileTarget(fr)}
        onNotify={onNotify}
        onFriendsUpdated={(nextFriends) => setFriends(nextFriends)}
      />

      {/* Friend Profile viewer opened from Friends list */}
      {friendProfileTarget && (
        <DiscordProfileSheet
          open={Boolean(friendProfileTarget)}
          onClose={() => setFriendProfileTarget(null)}
          targetUser={friendProfileTarget}
          currentUser={user}
          servers={servers}
          onUserUpdate={onUserUpdate}
          onMessageUser={onMessageUser}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
