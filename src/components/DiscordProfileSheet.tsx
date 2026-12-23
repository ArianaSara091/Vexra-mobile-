import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  ChevronDown,
  ChevronRight,
  Gem,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AvatarDecorationId,
  CommunityServer,
  DisplayNameStyle,
  NameplateId,
  PresenceStatus,
  ProfileEffectId,
  ProfileFrameId,
  PublicUser,
  ServerTagOption,
  UserProfile,
} from '../types';
import { api } from '../lib/api';
import { getStatusColor, getStatusLabel } from '../lib/format';
import {
  DEFAULT_DISPLAY_NAME_STYLE,
  DEFAULT_THEME_ACCENT,
  DEFAULT_THEME_PRIMARY,
  buildServerTagOptions,
  formatDisplayNameStyleLabel,
  getAvatarDecorationOption,
  getDisplayNameInlineStyle,
  getNameplateOption,
  getProfileEffectOption,
  getProfileEffectOverlayStyle,
  getProfileFrameOption,
  getProfileFrameStyle,
  getProfileThemeBackground,
} from '../lib/profileStyles';
import { Avatar, VexraLogo } from './ui';
import { BadgeStrip, LegacyUsernameBadge, ServerTagChip } from './BadgeStrip';
import {
  ColorPickerSheet,
  CustomizationPickerSheet,
  DisplayNameStyleSheet,
  ImageActionSheet,
} from './ProfileEditorSubsheets';

function formatShortDate(iso?: string): string {
  if (!iso) return 'Unknown';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

type SheetView = 'profile' | 'edit-main' | 'edit-server' | 'edit-status';
type EditorTab = 'main' | 'server';

export function DiscordProfileSheet({
  open,
  onClose,
  targetUser,
  currentUser,
  servers = [],
  activeServerId,
  initialView = 'profile',
  onUserUpdate,
  onMessageUser,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  targetUser: PublicUser | UserProfile;
  currentUser: UserProfile;
  servers?: CommunityServer[];
  activeServerId?: string | null;
  initialView?: SheetView;
  onUserUpdate: (next: UserProfile) => void;
  onMessageUser?: (userId: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const isSelf = targetUser.id === currentUser.id;
  const joinedServers = useMemo(() => servers.filter((s) => s.joined), [servers]);
  const serverTagOptions = useMemo(() => buildServerTagOptions(servers), [servers]);

  const [view, setView] = useState<SheetView>(initialView);
  const [selectedServerId, setSelectedServerId] = useState<string>(
    activeServerId || joinedServers[0]?.id || ''
  );
  const [serverDropdownOpen, setServerDropdownOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // Track the iOS visual viewport while the software keyboard opens/closes.
  // Using the visual viewport prevents the profile sheet from keeping the
  // keyboard-sized layout after editing the bio or other text fields.
  const [visualViewportHeight, setVisualViewportHeight] = useState<number | null>(null);
  const [visualViewportBottom, setVisualViewportBottom] = useState(0);

  useEffect(() => {
    const viewport = window.visualViewport;
    let settleTimer: number | undefined;
    const updateViewportHeight = () => {
      window.requestAnimationFrame(() => {
        const height = viewport?.height || window.innerHeight;
        const offsetTop = viewport?.offsetTop || 0;
        setVisualViewportHeight(Math.round(height));
        setVisualViewportBottom(Math.max(0, Math.round(window.innerHeight - offsetTop - height)));
      });
    };
    const settleAfterKeyboard = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(updateViewportHeight, 280);
    };
    updateViewportHeight();
    viewport?.addEventListener('resize', updateViewportHeight);
    window.addEventListener('resize', updateViewportHeight);
    document.addEventListener('focusout', settleAfterKeyboard);
    return () => {
      window.clearTimeout(settleTimer);
      viewport?.removeEventListener('resize', updateViewportHeight);
      window.removeEventListener('resize', updateViewportHeight);
      document.removeEventListener('focusout', settleAfterKeyboard);
    };
  }, []);

  // Main profile draft
  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [displayNameStyle, setDisplayNameStyle] = useState<DisplayNameStyle>(
    currentUser.displayNameStyle || DEFAULT_DISPLAY_NAME_STYLE
  );
  const [pronouns, setPronouns] = useState(currentUser.pronouns);
  const [bio, setBio] = useState(currentUser.bio);
  const [customStatus, setCustomStatus] = useState(currentUser.customStatus);
  const [statusEmoji, setStatusEmoji] = useState(currentUser.statusEmoji || '');
  const [status, setStatus] = useState<PresenceStatus>(currentUser.status);
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatarUrl);
  const [bannerUrl, setBannerUrl] = useState(currentUser.bannerUrl);
  const [themePrimary, setThemePrimary] = useState(currentUser.themePrimary || DEFAULT_THEME_PRIMARY);
  const [themeAccent, setThemeAccent] = useState(
    currentUser.themeAccent || currentUser.accentColor || DEFAULT_THEME_ACCENT
  );
  const [avatarDecoration, setAvatarDecoration] = useState<AvatarDecorationId>(
    currentUser.avatarDecoration || 'none'
  );
  const [profileEffect, setProfileEffect] = useState<ProfileEffectId>(currentUser.profileEffect || 'none');
  const [profileFrame, setProfileFrame] = useState<ProfileFrameId>(currentUser.profileFrame || 'none');
  const [nameplate, setNameplate] = useState<NameplateId>(currentUser.nameplate || 'none');
  const [serverTag, setServerTag] = useState<ServerTagOption | null>(currentUser.serverTag ?? null);
  const [showLegacyBadge, setShowLegacyBadge] = useState<boolean>(Boolean(currentUser.showLegacyBadge));

  // Per-server profile draft (null / '' means inherit Main Profile default)
  const [srvNickname, setSrvNickname] = useState('');
  const [srvPronouns, setSrvPronouns] = useState('');
  const [srvBio, setSrvBio] = useState('');
  const [srvAvatarUrl, setSrvAvatarUrl] = useState('');
  const [srvBannerUrl, setSrvBannerUrl] = useState('');
  const [srvDisplayNameStyle, setSrvDisplayNameStyle] = useState<DisplayNameStyle | null>(null);
  const [srvThemePrimary, setSrvThemePrimary] = useState<string | null>(null);
  const [srvThemeAccent, setSrvThemeAccent] = useState<string | null>(null);
  const [srvAvatarDecoration, setSrvAvatarDecoration] = useState<AvatarDecorationId | null>(null);
  const [srvProfileEffect, setSrvProfileEffect] = useState<ProfileEffectId | null>(null);
  const [srvProfileFrame, setSrvProfileFrame] = useState<ProfileFrameId | null>(null);
  const [srvNameplate, setSrvNameplate] = useState<NameplateId | null>(null);

  // Sub-sheets
  const [colorPickerTarget, setColorPickerTarget] = useState<
    null | 'main-primary' | 'main-accent' | 'main-name' | 'srv-primary' | 'srv-accent' | 'srv-name'
  >(null);
  const [imageSheetKind, setImageSheetKind] = useState<null | 'banner' | 'avatar'>(null);
  const [showNameStyleSheet, setShowNameStyleSheet] = useState(false);
  const [pickerMode, setPickerMode] = useState<
    null | 'decoration' | 'effect' | 'frame' | 'nameplate' | 'server-tag'
  >(null);

  const loadMainDraft = () => {
    setDisplayName(currentUser.displayName);
    setDisplayNameStyle(currentUser.displayNameStyle || DEFAULT_DISPLAY_NAME_STYLE);
    setPronouns(currentUser.pronouns);
    setBio(currentUser.bio);
    setCustomStatus(currentUser.customStatus);
    setStatusEmoji(currentUser.statusEmoji || '');
    setStatus(currentUser.status);
    setAvatarUrl(currentUser.avatarUrl);
    setBannerUrl(currentUser.bannerUrl);
    setThemePrimary(currentUser.themePrimary || DEFAULT_THEME_PRIMARY);
    setThemeAccent(currentUser.themeAccent || currentUser.accentColor || DEFAULT_THEME_ACCENT);
    setAvatarDecoration(currentUser.avatarDecoration || 'none');
    setProfileEffect(currentUser.profileEffect || 'none');
    setProfileFrame(currentUser.profileFrame || 'none');
    setNameplate(currentUser.nameplate || 'none');
    setServerTag(currentUser.serverTag ?? null);
    setShowLegacyBadge(Boolean(currentUser.showLegacyBadge));
  };

  useEffect(() => {
    if (!open) return;
    setView(initialView);
    const fallbackServerId = activeServerId || joinedServers[0]?.id || '';
    setSelectedServerId(fallbackServerId);
    setServerDropdownOpen(false);
    loadMainDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialView, activeServerId, currentUser.id]);

  useEffect(() => {
    if (!selectedServerId) return;
    const ov = currentUser.serverProfiles?.[selectedServerId];
    setSrvNickname(ov?.nickname || '');
    setSrvPronouns(ov?.pronouns || '');
    setSrvBio(ov?.bio || '');
    setSrvAvatarUrl(ov?.avatarUrl || '');
    setSrvBannerUrl(ov?.bannerUrl || '');
    setSrvDisplayNameStyle(ov?.displayNameStyle ?? null);
    setSrvThemePrimary(ov?.themePrimary ?? null);
    setSrvThemeAccent(ov?.themeAccent ?? null);
    setSrvAvatarDecoration(ov?.avatarDecoration ?? null);
    setSrvProfileEffect(ov?.profileEffect ?? null);
    setSrvProfileFrame(ov?.profileFrame ?? null);
    setSrvNameplate(ov?.nameplate ?? null);
  }, [selectedServerId, currentUser.serverProfiles]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !colorPickerTarget && !imageSheetKind && !showNameStyleSheet && !pickerMode) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, colorPickerTarget, imageSheetKind, showNameStyleSheet, pickerMode]);

  if (!open) return null;

  const isEditing = view === 'edit-main' || view === 'edit-server';
  const activeTab: EditorTab = view === 'edit-server' ? 'server' : 'main';
  const selectedServer = joinedServers.find((s) => s.id === selectedServerId) || joinedServers[0];

  // Live preview values for view mode OR editor mode
  const viewOverride = isSelf && activeServerId ? currentUser.serverProfiles?.[activeServerId] : undefined;

  const pvName =
    view === 'edit-server'
      ? srvNickname || displayName || currentUser.displayName
      : view === 'edit-main'
        ? displayName || currentUser.displayName
        : viewOverride?.nickname || targetUser.displayName;

  const pvAvatar =
    view === 'edit-server'
      ? srvAvatarUrl || avatarUrl
      : view === 'edit-main'
        ? avatarUrl
        : viewOverride?.avatarUrl || targetUser.avatarUrl;

  const pvBanner =
    view === 'edit-server'
      ? srvBannerUrl || bannerUrl
      : view === 'edit-main'
        ? bannerUrl
        : viewOverride?.bannerUrl || targetUser.bannerUrl || '';

  const pvBio =
    view === 'edit-server'
      ? srvBio || bio
      : view === 'edit-main'
        ? bio
        : viewOverride?.bio || targetUser.bio || '';

  const pvPronouns =
    view === 'edit-server'
      ? srvPronouns || pronouns
      : view === 'edit-main'
        ? pronouns
        : viewOverride?.pronouns || targetUser.pronouns || '';

  const pvNameStyle: DisplayNameStyle =
    view === 'edit-server'
      ? srvDisplayNameStyle || displayNameStyle
      : view === 'edit-main'
        ? displayNameStyle
        : (viewOverride?.displayNameStyle as DisplayNameStyle | undefined) ||
          targetUser.displayNameStyle ||
          DEFAULT_DISPLAY_NAME_STYLE;

  const pvPrimary =
    view === 'edit-server'
      ? srvThemePrimary || themePrimary
      : view === 'edit-main'
        ? themePrimary
        : viewOverride?.themePrimary || targetUser.themePrimary || DEFAULT_THEME_PRIMARY;

  const pvAccent =
    view === 'edit-server'
      ? srvThemeAccent || themeAccent
      : view === 'edit-main'
        ? themeAccent
        : viewOverride?.themeAccent ||
          targetUser.themeAccent ||
          targetUser.accentColor ||
          DEFAULT_THEME_ACCENT;

  const pvDecoration: AvatarDecorationId =
    view === 'edit-server'
      ? srvAvatarDecoration || avatarDecoration
      : view === 'edit-main'
        ? avatarDecoration
        : viewOverride?.avatarDecoration || targetUser.avatarDecoration || 'none';

  const pvEffect: ProfileEffectId =
    view === 'edit-server'
      ? srvProfileEffect || profileEffect
      : view === 'edit-main'
        ? profileEffect
        : viewOverride?.profileEffect || targetUser.profileEffect || 'none';

  const pvFrame: ProfileFrameId =
    view === 'edit-server'
      ? srvProfileFrame || profileFrame
      : view === 'edit-main'
        ? profileFrame
        : viewOverride?.profileFrame || targetUser.profileFrame || 'none';

  const pvNameplate: NameplateId =
    view === 'edit-server'
      ? srvNameplate || nameplate
      : view === 'edit-main'
        ? nameplate
        : viewOverride?.nameplate || targetUser.nameplate || 'none';

  const pvServerTag =
    isEditing ? serverTag : targetUser.serverTag ?? null;
  const pvLegacyBadge =
    isEditing ? showLegacyBadge : Boolean(targetUser.showLegacyBadge);

  const pvStatus = isSelf ? currentUser.status : targetUser.status;
  const pvCustomStatus = isSelf ? currentUser.customStatus : targetUser.customStatus;
  const pvEmoji = isSelf ? currentUser.statusEmoji : targetUser.statusEmoji;

  const decorationOpt = getAvatarDecorationOption(pvDecoration);
  const effectOverlayStyle = getProfileEffectOverlayStyle(pvEffect);
  const frameStyle = getProfileFrameStyle(pvFrame, pvAccent);
  const nameplateOpt = getNameplateOption(pvNameplate);
  const cardBg = getProfileThemeBackground(pvPrimary, pvAccent);

  const handleSaveMain = async () => {
    setSaving(true);
    try {
      const res = await api.updateProfile({
        displayName: displayName.trim() || currentUser.displayName,
        displayNameStyle,
        pronouns,
        bio,
        customStatus,
        statusEmoji,
        status,
        avatarUrl,
        bannerUrl,
        themePrimary,
        themeAccent,
        accentColor: themeAccent,
        avatarDecoration,
        profileEffect,
        profileFrame,
        nameplate,
        serverTag,
        showLegacyBadge,
      });
      onUserUpdate(res.user);
      onNotify('Main profile saved');
      setView('profile');
    } catch (err: any) {
      onNotify(err.message || 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveServer = async () => {
    if (!selectedServer) {
      onNotify('Join a server first to customize a server profile', 'info');
      return;
    }
    setSaving(true);
    try {
      const res = await api.updateServerProfile(selectedServer.id, {
        nickname: srvNickname,
        pronouns: srvPronouns,
        bio: srvBio,
        avatarUrl: srvAvatarUrl,
        bannerUrl: srvBannerUrl,
        displayNameStyle: srvDisplayNameStyle,
        themePrimary: srvThemePrimary,
        themeAccent: srvThemeAccent,
        avatarDecoration: srvAvatarDecoration,
        profileEffect: srvProfileEffect,
        profileFrame: srvProfileFrame,
        nameplate: srvNameplate,
      });
      onUserUpdate(res.user);
      onNotify(`Saved profile for ${selectedServer.name}`);
      setView('profile');
    } catch (err: any) {
      onNotify(err.message || 'Could not update server profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetServer = async () => {
    if (!selectedServer) return;
    setSaving(true);
    try {
      const res = await api.resetServerProfile(selectedServer.id);
      onUserUpdate(res.user);
      setSrvNickname('');
      setSrvPronouns('');
      setSrvBio('');
      setSrvAvatarUrl('');
      setSrvBannerUrl('');
      setSrvDisplayNameStyle(null);
      setSrvThemePrimary(null);
      setSrvThemeAccent(null);
      setSrvAvatarDecoration(null);
      setSrvProfileEffect(null);
      setSrvProfileFrame(null);
      setSrvNameplate(null);
      onNotify('Reset to Main Profile defaults');
    } catch (err: any) {
      onNotify(err.message || 'Could not reset server profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({
        status,
        customStatus,
        statusEmoji,
      });
      onUserUpdate(res.user);
      setView('profile');
      onNotify('Status updated');
    } catch (err: any) {
      onNotify(err.message || 'Could not update status', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Resolve current color picker value & setter
  const colorPickerValue =
    colorPickerTarget === 'main-primary'
      ? themePrimary
      : colorPickerTarget === 'main-accent'
        ? themeAccent
        : colorPickerTarget === 'main-name'
          ? displayNameStyle.color
          : colorPickerTarget === 'srv-primary'
            ? srvThemePrimary || themePrimary
            : colorPickerTarget === 'srv-accent'
              ? srvThemeAccent || themeAccent
              : (srvDisplayNameStyle || displayNameStyle).color;

  const colorPickerTitle =
    colorPickerTarget === 'main-primary' || colorPickerTarget === 'srv-primary'
      ? 'Pick Primary Color'
      : colorPickerTarget === 'main-accent' || colorPickerTarget === 'srv-accent'
        ? 'Pick Accent Color'
        : 'Pick a Color';

  const handleColorSelect = (hex: string) => {
    if (colorPickerTarget === 'main-primary') setThemePrimary(hex);
    else if (colorPickerTarget === 'main-accent') setThemeAccent(hex);
    else if (colorPickerTarget === 'main-name') setDisplayNameStyle((prev) => ({ ...prev, color: hex }));
    else if (colorPickerTarget === 'srv-primary') setSrvThemePrimary(hex);
    else if (colorPickerTarget === 'srv-accent') setSrvThemeAccent(hex);
    else if (colorPickerTarget === 'srv-name') {
      setSrvDisplayNameStyle((prev) => ({ ...(prev || displayNameStyle), color: hex }));
    }
  };

  const effectiveRowDecorationLabel =
    activeTab === 'server'
      ? srvAvatarDecoration
        ? getAvatarDecorationOption(srvAvatarDecoration).label
        : `${getAvatarDecorationOption(avatarDecoration).label} (Default)`
      : getAvatarDecorationOption(avatarDecoration).label;

  const effectiveRowEffectLabel =
    activeTab === 'server'
      ? srvProfileEffect
        ? getProfileEffectOption(srvProfileEffect).label
        : `${getProfileEffectOption(profileEffect).label} (Default)`
      : getProfileEffectOption(profileEffect).label;

  const effectiveRowFrameLabel =
    activeTab === 'server'
      ? srvProfileFrame
        ? getProfileFrameOption(srvProfileFrame).label
        : `${getProfileFrameOption(profileFrame).label} (Default)`
      : getProfileFrameOption(profileFrame).label;

  const effectiveRowNameplateOpt =
    activeTab === 'server'
      ? getNameplateOption(srvNameplate || nameplate)
      : getNameplateOption(nameplate);
  const effectiveRowNameplateLabel =
    activeTab === 'server' && !srvNameplate
      ? `${effectiveRowNameplateOpt.label} (Default)`
      : effectiveRowNameplateOpt.label;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-[3px]"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? 'Edit Profile' : `${pvName} profile`}
        style={{ bottom: visualViewportBottom ? `${visualViewportBottom}px` : undefined }}
      >
        <div
          className="relative w-full sm:max-w-[430px] max-h-[94dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] border border-white/10 shadow-2xl overflow-hidden animate-sheet-up text-white"
          style={{
            maxHeight: visualViewportHeight ? `${Math.round(visualViewportHeight * 0.94)}px` : '94dvh',
            background: isEditing ? '#08080b' : cardBg,
            ...(!isEditing ? frameStyle : {}),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Optional Profile Effect overlay in View mode */}
          {!isEditing && effectOverlayStyle && (
            <div className="pointer-events-none absolute inset-0 z-0" style={effectOverlayStyle} />
          )}

          {/* ============== EDITOR TOP BAR & TABS (Discord Mobile style) ============== */}
          {isEditing && (
            <div className="shrink-0 bg-[#0b0b10] border-b border-white/[0.08] z-20">
              <div className="pt-2 flex justify-center sm:hidden">
                <div className="h-1 w-10 rounded-full bg-white/30" />
              </div>
              <div className="flex items-center justify-between px-4 h-13">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setView('profile')}
                    aria-label="Close editor"
                    className="h-9 w-9 -ml-1.5 rounded-full flex items-center justify-center text-white/80 hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <h2 className="font-display font-bold text-lg text-white">Profile</h2>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={activeTab === 'main' ? handleSaveMain : handleSaveServer}
                  className="min-h-[36px] px-3.5 rounded-full text-sm font-semibold text-[#818cf8] hover:text-[#a5b4fc] hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>

              {/* Segmented Underline Tabs: Main Profile | Per-server Profiles */}
              <div className="grid grid-cols-2 px-2">
                <button
                  type="button"
                  onClick={() => {
                    setView('edit-main');
                    setServerDropdownOpen(false);
                  }}
                  className={`py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'main'
                      ? 'border-[#818cf8] text-[#818cf8]'
                      : 'border-transparent text-white/55 hover:text-white/80'
                  }`}
                >
                  Main Profile
                </button>
                <button
                  type="button"
                  onClick={() => setView('edit-server')}
                  className={`py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'server'
                      ? 'border-[#818cf8] text-[#818cf8]'
                      : 'border-transparent text-white/55 hover:text-white/80'
                  }`}
                >
                  Per-server Profiles
                </button>
              </div>

              {/* Server selector bar (visible on Per-server Profiles tab) */}
              {activeTab === 'server' && joinedServers.length > 0 && (
                <div className="relative px-3 py-2.5 bg-[#0e0e14] border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setServerDropdownOpen((prev) => !prev)}
                    className="w-full min-h-[44px] rounded-xl bg-[#16161f] border border-white/[0.08] px-3 flex items-center justify-between gap-2.5 hover:bg-[#1d1d29] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="h-7 w-7 rounded-lg flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: selectedServer?.accentColor || '#5865F2' }}
                      >
                        {selectedServer?.acronym?.slice(0, 2) || 'VX'}
                      </div>
                      <span className="text-sm font-semibold text-white truncate">
                        {selectedServer?.name || 'Select Server'}
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-white/50 shrink-0 transition-transform ${
                        serverDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {serverDropdownOpen && (
                    <div className="absolute left-3 right-3 top-full mt-1 z-30 rounded-2xl bg-[#171722] border border-white/12 shadow-2xl overflow-hidden max-h-60 overflow-y-auto vexra-scroll">
                      {joinedServers.map((srv) => {
                        const active = srv.id === selectedServer?.id;
                        return (
                          <button
                            key={srv.id}
                            type="button"
                            onClick={() => {
                              setSelectedServerId(srv.id);
                              setServerDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                              active ? 'bg-[#7C5CFF]/20 text-white' : 'text-white/80 hover:bg-white/[0.06]'
                            }`}
                          >
                            <div
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                              style={{ backgroundColor: srv.accentColor || '#5865F2' }}
                            >
                              {srv.acronym.slice(0, 2)}
                            </div>
                            <span className="text-sm font-medium truncate flex-1">{srv.name}</span>
                            {currentUser.serverProfiles?.[srv.id] && (
                              <span className="h-2 w-2 rounded-full bg-[#818cf8] shrink-0" title="Customized" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============== SCROLLABLE CONTENT ============== */}
          <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain vexra-scroll pb-6 pb-safe">
            {/* VIEW MODE */}
            {view === 'profile' && (
              <>
                <div className="relative h-28 sm:h-32 w-full overflow-hidden">
                  {pvBanner ? (
                    <img
                      src={pvBanner}
                      alt={`${pvName} banner`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover opacity-90"
                    />
                  ) : (
                    <div
                      className="h-full w-full"
                      style={{
                        background: `radial-gradient(circle at 20% 20%, ${pvAccent}55, transparent 60%), linear-gradient(135deg, ${pvPrimary}, #050507)`,
                      }}
                    />
                  )}
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to top, ${pvPrimary} 0%, ${pvPrimary}33 55%, transparent 100%)`,
                    }}
                  />
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 h-1 w-10 rounded-full bg-white/40" />
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close profile"
                    className="absolute top-3 right-3 h-9 w-9 rounded-full bg-black/55 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-black/75 cursor-pointer"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>

                <div className="px-5">
                  {/* Avatar with Decoration + Thought-bubble status */}
                  <div className="-mt-11 flex items-end gap-3">
                    <div
                      className="relative shrink-0 rounded-full p-1"
                      style={{ backgroundColor: pvPrimary }}
                    >
                      <div
                        className="rounded-full"
                        style={
                          decorationOpt.id !== 'none'
                            ? {
                                background: decorationOpt.ringCss,
                                padding: 3,
                                boxShadow: decorationOpt.glowCss,
                              }
                            : undefined
                        }
                      >
                        <Avatar
                          name={pvName}
                          src={pvAvatar}
                          size="xl"
                          status={pvStatus}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => isSelf && setView('edit-status')}
                      disabled={!isSelf}
                      className={`mb-2 flex items-center gap-1.5 text-left ${isSelf ? 'cursor-pointer group' : 'cursor-default'}`}
                    >
                      <div className="flex flex-col gap-1 -mt-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#1a1a22] block ml-1" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#1a1a22] block" />
                      </div>
                      <div className="rounded-2xl bg-[#1a1a22] border border-white/[0.06] px-3.5 py-2 text-xs text-white/90 group-hover:bg-[#23232e] transition-colors max-w-[190px] truncate">
                        {pvEmoji ? <span className="mr-1">{pvEmoji}</span> : null}
                        {pvCustomStatus || (isSelf ? 'Add status…' : getStatusLabel(pvStatus))}
                      </div>
                    </button>
                  </div>

                  {/* Name + Nameplate + Server Tag + Badges */}
                  <div className="mt-3.5">
                    <div
                      className={`rounded-xl inline-flex items-center flex-wrap gap-2 ${
                        nameplateOpt.id !== 'none' ? 'px-3 py-1.5 border border-white/10' : ''
                      }`}
                      style={nameplateOpt.id !== 'none' ? { background: nameplateOpt.background } : undefined}
                    >
                      <h2 className="text-2xl leading-tight" style={getDisplayNameInlineStyle(pvNameStyle)}>
                        {pvName}
                      </h2>
                    </div>

                    <div className="mt-1.5 flex items-center flex-wrap gap-2 text-sm text-white/75">
                      <span>@{targetUser.username}</span>
                      {pvPronouns && (
                        <>
                          <span className="text-white/30">·</span>
                          <span className="text-white/65">{pvPronouns}</span>
                        </>
                      )}
                      {pvServerTag && <ServerTagChip tag={pvServerTag} />}
                      {pvLegacyBadge && <LegacyUsernameBadge />}
                      <BadgeStrip badges={targetUser.badges} isPremium={targetUser.isPremium} />
                    </div>
                  </div>

                  {/* Two signature Discord iOS full-width pill buttons */}
                  <div className="mt-5 space-y-2.5">
                    {isSelf ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setView('edit-main')}
                          className="w-full min-h-[46px] rounded-full bg-[#3a3a42] hover:bg-[#484852] active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                          <span>Edit Main Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setView('edit-server')}
                          className="w-full min-h-[46px] rounded-full bg-[#3a3a42] hover:bg-[#484852] active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                          <span>Edit Server Profile</span>
                        </button>
                      </>
                    ) : (
                      onMessageUser && (
                        <button
                          type="button"
                          onClick={() => {
                            onMessageUser(targetUser.id);
                            onClose();
                          }}
                          className="w-full min-h-[46px] rounded-full text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                          style={{ backgroundColor: pvAccent }}
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Send Message</span>
                        </button>
                      )
                    )}
                  </div>

                  {/* About Me */}
                  <div className="mt-5 rounded-2xl bg-[#111116]/90 border border-white/[0.06] p-4">
                    <h3 className="text-xs font-semibold text-white/60 mb-2">About Me</h3>
                    <p className="text-sm text-white/90 leading-relaxed whitespace-pre-wrap">
                      {pvBio || 'No bio added yet.'}
                    </p>
                  </div>

                  {/* Member Since */}
                  <div className="mt-3 rounded-2xl bg-[#111116]/90 border border-white/[0.06] p-4">
                    <h3 className="text-xs font-semibold text-white/60 mb-2.5">Member Since</h3>
                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-2 text-sm text-white/85 tabular-nums">
                      <span className="inline-flex items-center gap-2">
                        <VexraLogo size={18} />
                        <span>{formatShortDate(targetUser.joinedAt)}</span>
                      </span>
                      {targetUser.isPremium && (
                        <>
                          <span className="text-white/30">·</span>
                          <span className="inline-flex items-center gap-1.5">
                            <Gem className="h-4 w-4 text-[#c4b5fd]" />
                            <span>{formatShortDate(targetUser.boostedAt || targetUser.joinedAt)}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* STATUS QUICK EDITOR */}
            {view === 'edit-status' && (
              <form onSubmit={handleSaveStatus} className="p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setView('profile')}
                    className="h-9 w-9 -ml-1.5 rounded-full flex items-center justify-center text-white/75 hover:bg-white/10 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <h2 className="font-display font-bold text-lg text-white">Update status</h2>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['online', 'idle', 'dnd', 'offline'] as PresenceStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`min-h-[42px] px-3 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                        status === st
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-white'
                          : 'bg-[#14141b] border-white/10 text-white/70'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: getStatusColor(st) }}
                      />
                      <span>{getStatusLabel(st)}</span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={statusEmoji}
                    onChange={(e) => setStatusEmoji(e.target.value)}
                    placeholder="✨"
                    aria-label="Status emoji"
                    className="w-16 text-center rounded-xl bg-[#14141b] border border-white/10 px-2 py-2.5 text-base text-white focus:outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="text"
                    value={customStatus}
                    onChange={(e) => setCustomStatus(e.target.value)}
                    placeholder="Set a custom status"
                    className="flex-1 min-w-0 rounded-xl bg-[#14141b] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save status'}
                </button>
              </form>
            )}

            {/* ============== TABBED EDITOR (Main Profile & Per-server Profiles) ============== */}
            {isEditing && (
              <>
                {activeTab === 'server' && joinedServers.length === 0 ? (
                  <div className="px-6 py-14 text-center space-y-2">
                    <p className="text-sm font-semibold text-white">No joined servers yet</p>
                    <p className="text-xs text-white/55">
                      Join a community server to customize a per-server nickname, banner, bio, and style.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Live Interactive Preview Header */}
                    <div
                      className="relative overflow-hidden border-b border-white/[0.06]"
                      style={{ background: cardBg, ...frameStyle }}
                    >
                      {effectOverlayStyle && (
                        <div className="pointer-events-none absolute inset-0 z-0" style={effectOverlayStyle} />
                      )}

                      {/* Editable Banner */}
                      <div className="relative h-28 w-full overflow-hidden">
                        {pvBanner ? (
                          <img
                            src={pvBanner}
                            alt="Profile banner preview"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover opacity-90"
                          />
                        ) : (
                          <div
                            className="h-full w-full"
                            style={{
                              background: `radial-gradient(circle at 20% 20%, ${pvAccent}55, transparent 60%), linear-gradient(135deg, ${pvPrimary}, #050507)`,
                            }}
                          />
                        )}
                        <div
                          className="absolute inset-0"
                          style={{
                            background: `linear-gradient(to top, ${pvPrimary} 0%, transparent 65%)`,
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setImageSheetKind('banner')}
                          aria-label="Edit profile banner"
                          className="absolute top-3 right-3 h-9 w-9 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-black/80 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Editable Avatar + Thought bubble + Name Preview */}
                      <div className="relative z-10 px-4 pb-4">
                        <div className="-mt-10 flex items-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => setImageSheetKind('avatar')}
                            aria-label="Edit profile avatar"
                            className="relative rounded-full p-1 cursor-pointer group shrink-0"
                            style={{ backgroundColor: pvPrimary }}
                          >
                            <div
                              className="rounded-full"
                              style={
                                decorationOpt.id !== 'none'
                                  ? {
                                      background: decorationOpt.ringCss,
                                      padding: 2.5,
                                      boxShadow: decorationOpt.glowCss,
                                    }
                                  : undefined
                              }
                            >
                              <Avatar name={pvName} src={pvAvatar} size="xl" status={pvStatus} />
                            </div>
                            <span className="absolute top-0 right-0 h-7 w-7 rounded-full bg-black/75 border border-white/20 flex items-center justify-center text-white group-hover:scale-105 transition-transform">
                              <Pencil className="h-3.5 w-3.5" />
                            </span>
                          </button>

                          <div className="mb-1.5 flex items-center gap-1 min-w-0">
                            <div className="flex flex-col gap-0.5 -mt-2 shrink-0">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#1a1a22] block ml-1" />
                              <span className="h-2 w-2 rounded-full bg-[#1a1a22] block" />
                            </div>
                            <div className="rounded-2xl bg-[#1a1a22] border border-white/[0.08] px-3 py-1.5 text-xs text-white/90 truncate max-w-[175px]">
                              {pvEmoji ? <span className="mr-1">{pvEmoji}</span> : null}
                              {pvCustomStatus || getStatusLabel(pvStatus)}
                            </div>
                          </div>
                        </div>

                        <div className="mt-2.5">
                          <div
                            className={`rounded-xl inline-flex items-center gap-2 ${
                              nameplateOpt.id !== 'none' ? 'px-2.5 py-1 border border-white/10' : ''
                            }`}
                            style={
                              nameplateOpt.id !== 'none' ? { background: nameplateOpt.background } : undefined
                            }
                          >
                            <span className="text-xl leading-tight" style={getDisplayNameInlineStyle(pvNameStyle)}>
                              {pvName}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center flex-wrap gap-2 text-xs text-white/75">
                            <span>@{currentUser.username}</span>
                            {pvServerTag && <ServerTagChip tag={pvServerTag} />}
                            {pvLegacyBadge && <LegacyUsernameBadge />}
                            <BadgeStrip badges={currentUser.badges} isPremium={currentUser.isPremium} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* FORM FIELDS GROUP */}
                    <div className="px-4 space-y-4">
                      {/* Card 1: Identity fields */}
                      <div className="rounded-2xl bg-[#111116] border border-white/[0.06] p-4 space-y-4">
                        {/* Display Name / Server Nickname */}
                        <div>
                          <label className="block text-xs font-semibold text-white/80 mb-1.5">
                            {activeTab === 'main' ? 'Display Name' : 'Server Nickname'}
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              maxLength={40}
                              value={activeTab === 'main' ? displayName : srvNickname}
                              onChange={(e) =>
                                activeTab === 'main'
                                  ? setDisplayName(e.target.value)
                                  : setSrvNickname(e.target.value)
                              }
                              placeholder={activeTab === 'server' ? currentUser.displayName : 'Your display name'}
                              className="w-full rounded-xl bg-[#09090d] border border-white/10 pl-3.5 pr-9 py-2.5 text-sm text-white focus:outline-none focus:border-[#818cf8]"
                            />
                            {(activeTab === 'main' ? displayName : srvNickname) && (
                              <button
                                type="button"
                                aria-label="Clear name"
                                onClick={() =>
                                  activeTab === 'main' ? setDisplayName('') : setSrvNickname('')
                                }
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Display Name Styles row */}
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-white/80 mb-1.5">
                            <span>Display Name Styles</span>
                            <Sparkles className="h-3.5 w-3.5 text-[#a78bfa]" />
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowNameStyleSheet(true)}
                            className="w-full rounded-xl bg-[#09090d] border border-white/10 px-3 py-2.5 flex items-center gap-3 hover:bg-white/[0.03] cursor-pointer"
                          >
                            <div
                              className="h-9 w-9 rounded-lg bg-[#1a1a23] border border-white/[0.06] flex items-center justify-center text-base shrink-0"
                              style={getDisplayNameInlineStyle(
                                activeTab === 'server' ? srvDisplayNameStyle || displayNameStyle : displayNameStyle
                              )}
                            >
                              Gg
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                              <div className="text-sm font-medium text-white truncate">
                                {formatDisplayNameStyleLabel(
                                  activeTab === 'server'
                                    ? srvDisplayNameStyle || displayNameStyle
                                    : displayNameStyle
                                )}
                                {activeTab === 'server' && !srvDisplayNameStyle ? ' (Default)' : ''}
                              </div>
                            </div>
                            <span
                              className="h-6 w-6 rounded-md border border-white/15 shrink-0"
                              style={{
                                backgroundColor: (activeTab === 'server'
                                  ? srvDisplayNameStyle || displayNameStyle
                                  : displayNameStyle
                                ).color,
                              }}
                            />
                            <ChevronRight className="h-4 w-4 text-white/40 shrink-0" />
                          </button>
                        </div>

                        {/* Pronouns */}
                        <div>
                          <label className="block text-xs font-semibold text-white/80 mb-1.5">Pronouns</label>
                          <input
                            type="text"
                            maxLength={32}
                            value={activeTab === 'main' ? pronouns : srvPronouns}
                            onChange={(e) =>
                              activeTab === 'main'
                                ? setPronouns(e.target.value)
                                : setSrvPronouns(e.target.value)
                            }
                            placeholder={activeTab === 'server' ? currentUser.pronouns || 'Optional' : 'Add your pronouns'}
                            className="w-full rounded-xl bg-[#09090d] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#818cf8]"
                          />
                          {activeTab === 'server' && (
                            <p className="text-[11px] text-white/50 mt-1.5">
                              If left blank, your default pronouns will be used.
                            </p>
                          )}
                        </div>

                        {/* Bio with live counter */}
                        <div>
                          <label className="block text-xs font-semibold text-white/80 mb-1.5">Bio</label>
                          <div className="relative rounded-xl bg-[#09090d] border border-white/10 focus-within:border-[#818cf8]">
                            <textarea
                              rows={4}
                              maxLength={300}
                              value={activeTab === 'main' ? bio : srvBio}
                              onChange={(e) =>
                                activeTab === 'main' ? setBio(e.target.value) : setSrvBio(e.target.value)
                              }
                              placeholder={
                                activeTab === 'server' ? currentUser.bio || 'Write a server bio…' : 'Tell people about yourself'
                              }
                              className="w-full h-[104px] min-h-[104px] max-h-[104px] overflow-y-auto bg-transparent px-3.5 pt-2.5 pb-7 text-sm text-white focus:outline-none resize-none leading-relaxed overscroll-contain"
                            />
                            <span className="absolute right-3 bottom-2 text-[11px] text-white/45 tabular-nums">
                              {300 - (activeTab === 'main' ? bio.length : srvBio.length)}
                            </span>
                          </div>
                          {activeTab === 'server' && (
                            <p className="text-[11px] text-white/50 mt-1.5">
                              If left blank, your default bio will be used.
                            </p>
                          )}
                        </div>

                        {/* Profile Theme: Primary | Accent swatches */}
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-white/80">Profile Theme</span>
                            {activeTab === 'server' && !srvThemePrimary && !srvThemeAccent && (
                              <span className="text-[11px] text-white/45">Default</span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setColorPickerTarget(activeTab === 'main' ? 'main-primary' : 'srv-primary')
                                }
                                aria-label="Pick Primary Theme Color"
                                className="relative h-14 w-full rounded-xl border border-white/15 overflow-hidden hover:border-white/35 transition-colors cursor-pointer"
                                style={{
                                  backgroundColor:
                                    activeTab === 'server' ? srvThemePrimary || themePrimary : themePrimary,
                                }}
                              >
                                <span className="absolute top-2 right-2 h-6 w-6 rounded-full bg-black/55 border border-white/15 flex items-center justify-center text-white">
                                  <Pencil className="h-3 w-3" />
                                </span>
                              </button>
                              <div className="text-center text-xs text-white/65 mt-1.5">Primary</div>
                            </div>

                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setColorPickerTarget(activeTab === 'main' ? 'main-accent' : 'srv-accent')
                                }
                                aria-label="Pick Accent Theme Color"
                                className="relative h-14 w-full rounded-xl border border-white/15 overflow-hidden hover:border-white/35 transition-colors cursor-pointer"
                                style={{
                                  backgroundColor:
                                    activeTab === 'server' ? srvThemeAccent || themeAccent : themeAccent,
                                }}
                              >
                                <span className="absolute top-2 right-2 h-6 w-6 rounded-full bg-black/55 border border-white/15 flex items-center justify-center text-white">
                                  <Pencil className="h-3 w-3" />
                                </span>
                              </button>
                              <div className="text-center text-xs text-white/65 mt-1.5">Accent</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Avatar Decoration */}
                      <div>
                        <div className="text-xs font-semibold text-white/80 mb-1.5 px-1">
                          Avatar Decoration
                        </div>
                        <button
                          type="button"
                          onClick={() => setPickerMode('decoration')}
                          className="w-full rounded-2xl bg-[#111116] border border-white/[0.06] px-4 py-3 flex items-center gap-3 hover:bg-[#171720] cursor-pointer"
                        >
                          <div
                            className="h-8 w-8 rounded-full flex items-center justify-center shrink-0"
                            style={
                              getAvatarDecorationOption(
                                activeTab === 'server' ? srvAvatarDecoration || avatarDecoration : avatarDecoration
                              ).id === 'none'
                                ? { border: '1px solid rgba(255,255,255,0.16)' }
                                : {
                                    background: getAvatarDecorationOption(
                                      activeTab === 'server'
                                        ? srvAvatarDecoration || avatarDecoration
                                        : avatarDecoration
                                    ).ringCss,
                                    padding: 2,
                                  }
                            }
                          >
                            <div className="h-full w-full rounded-full bg-[#14141b] flex items-center justify-center">
                              {getAvatarDecorationOption(
                                activeTab === 'server' ? srvAvatarDecoration || avatarDecoration : avatarDecoration
                              ).id === 'none' && <Ban className="h-4 w-4 text-white/45" />}
                            </div>
                          </div>
                          <span className="flex-1 text-left text-sm font-medium text-white truncate">
                            {effectiveRowDecorationLabel}
                          </span>
                          <ChevronRight className="h-4 w-4 text-white/40 shrink-0" />
                        </button>
                      </div>

                      {/* Profile Effect */}
                      <div>
                        <div className="text-xs font-semibold text-white/80 mb-1.5 px-1">Profile Effect</div>
                        <button
                          type="button"
                          onClick={() => setPickerMode('effect')}
                          className="w-full rounded-2xl bg-[#111116] border border-white/[0.06] px-4 py-3 flex items-center gap-3 hover:bg-[#171720] cursor-pointer"
                        >
                          <div className="h-8 w-8 rounded-lg border border-white/12 flex items-center justify-center overflow-hidden relative bg-[#09090d] shrink-0">
                            {(activeTab === 'server' ? srvProfileEffect || profileEffect : profileEffect) ===
                              'none' && <Ban className="h-4 w-4 text-white/45" />}
                            {(activeTab === 'server' ? srvProfileEffect || profileEffect : profileEffect) !==
                              'none' && (
                              <div
                                className="absolute inset-0"
                                style={
                                  getProfileEffectOverlayStyle(
                                    activeTab === 'server' ? srvProfileEffect || profileEffect : profileEffect
                                  ) || undefined
                                }
                              />
                            )}
                          </div>
                          <span className="flex-1 text-left text-sm font-medium text-white truncate">
                            {effectiveRowEffectLabel}
                          </span>
                          <ChevronRight className="h-4 w-4 text-white/40 shrink-0" />
                        </button>
                      </div>

                      {/* Profile Frame */}
                      <div>
                        <div className="text-xs font-semibold text-white/80 mb-1.5 px-1">Profile Frame</div>
                        <button
                          type="button"
                          onClick={() => setPickerMode('frame')}
                          className="w-full rounded-2xl bg-[#111116] border border-white/[0.06] px-4 py-3 flex items-center gap-3 hover:bg-[#171720] cursor-pointer"
                        >
                          <div
                            className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 bg-[#09090d] ${
                              (activeTab === 'server' ? srvProfileFrame || profileFrame : profileFrame) ===
                              'hairline-violet'
                                ? 'border-2 border-[#7C5CFF]'
                                : (activeTab === 'server'
                                      ? srvProfileFrame || profileFrame
                                      : profileFrame) === 'double-obsidian'
                                  ? 'border-2 border-zinc-400/50'
                                  : (activeTab === 'server'
                                        ? srvProfileFrame || profileFrame
                                        : profileFrame) === 'frosted-glass'
                                    ? 'border-2 border-white/45'
                                    : 'border border-white/12'
                            }`}
                          >
                            {(activeTab === 'server' ? srvProfileFrame || profileFrame : profileFrame) ===
                              'none' && <Ban className="h-4 w-4 text-white/45" />}
                          </div>
                          <span className="flex-1 text-left text-sm font-medium text-white truncate">
                            {effectiveRowFrameLabel}
                          </span>
                          <ChevronRight className="h-4 w-4 text-white/40 shrink-0" />
                        </button>
                      </div>

                      {/* Nameplate */}
                      <div>
                        <div className="text-xs font-semibold text-white/80 mb-1.5 px-1">Nameplate</div>
                        <button
                          type="button"
                          onClick={() => setPickerMode('nameplate')}
                          className="w-full rounded-2xl bg-[#111116] border border-white/[0.06] px-4 py-2.5 flex items-center gap-3 hover:bg-[#171720] cursor-pointer"
                        >
                          <div
                            className="h-10 w-12 rounded-xl border border-white/12 flex items-center justify-center shrink-0 overflow-hidden bg-[#09090d]"
                            style={
                              effectiveRowNameplateOpt.id !== 'none'
                                ? { background: effectiveRowNameplateOpt.background }
                                : undefined
                            }
                          >
                            {effectiveRowNameplateOpt.id === 'none' && (
                              <Ban className="h-4 w-4 text-white/45" />
                            )}
                          </div>
                          <span className="flex-1 text-left text-sm font-medium text-white truncate">
                            {effectiveRowNameplateLabel}
                          </span>
                          <ChevronRight className="h-4 w-4 text-white/40 shrink-0" />
                        </button>
                      </div>

                      {/* Main Profile Only: Server Tag & Legacy Username Badge */}
                      {activeTab === 'main' && (
                        <>
                          <div>
                            <div className="text-xs font-semibold text-white/80 mb-1.5 px-1">Server Tag</div>
                            <button
                              type="button"
                              onClick={() => setPickerMode('server-tag')}
                              className="w-full rounded-2xl bg-[#111116] border border-white/[0.06] px-4 py-3 flex items-center gap-3 hover:bg-[#171720] cursor-pointer"
                            >
                              {serverTag ? (
                                <>
                                  <div
                                    className="h-9 w-9 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
                                    style={{ backgroundColor: serverTag.color }}
                                  >
                                    /{serverTag.slug.slice(0, 1)}
                                  </div>
                                  <span className="flex-1 text-left text-sm font-medium text-white truncate">
                                    /{serverTag.slug}
                                  </span>
                                  <ServerTagChip tag={serverTag} />
                                </>
                              ) : (
                                <>
                                  <div className="h-9 w-9 rounded-xl border border-white/14 flex items-center justify-center shrink-0">
                                    <Ban className="h-4 w-4 text-white/45" />
                                  </div>
                                  <span className="flex-1 text-left text-sm font-medium text-white/75">
                                    None
                                  </span>
                                </>
                              )}
                              <ChevronRight className="h-4 w-4 text-white/40 shrink-0" />
                            </button>
                          </div>

                          <div>
                            <div className="text-xs font-semibold text-white/80 mb-1.5 px-1">
                              Legacy Username Badge
                            </div>
                            <div className="w-full rounded-2xl bg-[#111116] border border-white/[0.06] px-4 py-3.5 flex items-center justify-between gap-3">
                              <span className="text-sm text-white/80">Display on your profile.</span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={showLegacyBadge}
                                aria-label="Toggle legacy username badge"
                                onClick={() => setShowLegacyBadge((prev) => !prev)}
                                className={`relative h-7 w-12 rounded-full transition-colors cursor-pointer shrink-0 ${
                                  showLegacyBadge ? 'bg-[#5865F2]' : 'bg-[#2a2a35]'
                                }`}
                              >
                                <span
                                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                                    showLegacyBadge ? 'translate-x-5' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        </>
                      )}

                      {/* Reset Per-Server Profile button */}
                      {activeTab === 'server' && selectedServer && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleResetServer}
                          className="w-full min-h-[46px] rounded-2xl bg-[#171720] border border-white/[0.08] hover:bg-[#222230] text-sm font-semibold text-white/75 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <RotateCcw className="h-4 w-4" />
                          <span>Reset {selectedServer.name} Profile to Default</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sub-sheets */}
      <ColorPickerSheet
        open={colorPickerTarget !== null}
        title={colorPickerTitle}
        value={colorPickerValue}
        allowDefault={
          colorPickerTarget === 'srv-primary' || colorPickerTarget === 'srv-accent'
        }
        onResetDefault={() => {
          if (colorPickerTarget === 'srv-primary') setSrvThemePrimary(null);
          if (colorPickerTarget === 'srv-accent') setSrvThemeAccent(null);
        }}
        onSelect={handleColorSelect}
        onClose={() => setColorPickerTarget(null)}
      />

      <ImageActionSheet
        open={imageSheetKind !== null}
        kind={imageSheetKind || 'banner'}
        currentUrl={
          imageSheetKind === 'banner'
            ? activeTab === 'server'
              ? srvBannerUrl
              : bannerUrl
            : activeTab === 'server'
              ? srvAvatarUrl
              : avatarUrl
        }
        isServerOverride={activeTab === 'server'}
        onChangeUrl={(url) => {
          if (imageSheetKind === 'banner') {
            if (activeTab === 'server') setSrvBannerUrl(url);
            else setBannerUrl(url);
          } else if (imageSheetKind === 'avatar') {
            if (activeTab === 'server') setSrvAvatarUrl(url);
            else setAvatarUrl(url);
          }
        }}
        onRemove={() => {
          if (imageSheetKind === 'banner') {
            if (activeTab === 'server') setSrvBannerUrl('');
            else setBannerUrl('');
          } else if (imageSheetKind === 'avatar') {
            if (activeTab === 'server') setSrvAvatarUrl('');
            else setAvatarUrl('');
          }
        }}
        onClose={() => setImageSheetKind(null)}
        onError={(msg) => onNotify(msg, 'error')}
      />

      <DisplayNameStyleSheet
        open={showNameStyleSheet}
        sampleName={pvName}
        value={activeTab === 'server' ? srvDisplayNameStyle || displayNameStyle : displayNameStyle}
        allowDefault={activeTab === 'server'}
        onResetDefault={() => setSrvDisplayNameStyle(null)}
        onChange={(next) => {
          if (activeTab === 'server') setSrvDisplayNameStyle(next);
          else setDisplayNameStyle(next);
        }}
        onOpenColorPicker={() =>
          setColorPickerTarget(activeTab === 'server' ? 'srv-name' : 'main-name')
        }
        onClose={() => setShowNameStyleSheet(false)}
      />

      <CustomizationPickerSheet
        open={pickerMode !== null}
        mode={pickerMode}
        selectedId={
          pickerMode === 'decoration'
            ? activeTab === 'server'
              ? srvAvatarDecoration
              : avatarDecoration
            : pickerMode === 'effect'
              ? activeTab === 'server'
                ? srvProfileEffect
                : profileEffect
              : pickerMode === 'frame'
                ? activeTab === 'server'
                  ? srvProfileFrame
                  : profileFrame
                : pickerMode === 'nameplate'
                  ? activeTab === 'server'
                    ? srvNameplate
                    : nameplate
                  : undefined
        }
        allowDefault={activeTab === 'server' && pickerMode !== 'server-tag'}
        serverTagOptions={serverTagOptions}
        selectedServerTag={serverTag}
        onSelectDecoration={(id) => {
          if (activeTab === 'server') setSrvAvatarDecoration(id);
          else setAvatarDecoration(id || 'none');
        }}
        onSelectEffect={(id) => {
          if (activeTab === 'server') setSrvProfileEffect(id);
          else setProfileEffect(id || 'none');
        }}
        onSelectFrame={(id) => {
          if (activeTab === 'server') setSrvProfileFrame(id);
          else setProfileFrame(id || 'none');
        }}
        onSelectNameplate={(id) => {
          if (activeTab === 'server') setSrvNameplate(id);
          else setNameplate(id || 'none');
        }}
        onSelectServerTag={(tag) => setServerTag(tag)}
        onClose={() => setPickerMode(null)}
      />
    </>
  );
}
