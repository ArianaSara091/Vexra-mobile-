import React, { useEffect, useState } from 'react';
import { Gem, MoreHorizontal, Pencil } from 'lucide-react';
import type { ProfileCardStyle, UserProfile } from '../types';
import { getStatusLabel } from '../lib/format';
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
import { Avatar, VexraLogo } from './ui';
import { BadgeStrip, LegacyUsernameBadge, ServerTagChip } from './BadgeStrip';

function formatShortDate(iso?: string): string {
  if (!iso) return 'Unknown';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProfileCardPreview({
  user,
  compact = false,
  onEdit,
  onEditServer,
  onEditStatus,
}: {
  user: UserProfile;
  compact?: boolean;
  onEdit?: () => void;
  onEditServer?: () => void;
  onEditStatus?: () => void;
}) {
  const [bannerFailed, setBannerFailed] = useState(false);

  useEffect(() => {
    setBannerFailed(false);
  }, [user.bannerUrl]);

  const cardSurfaceStyle: Record<ProfileCardStyle, string> = {
    obsidian: 'border-[var(--border-subtle)] text-white',
    'violet-glass': 'border-[#7C5CFF]/35 text-white',
    graphite: 'border-[#2c3140] text-white',
    minimal: 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)]',
  };

  const isLightMinimal = user.profileTheme === 'minimal';
  const primary = user.themePrimary || DEFAULT_THEME_PRIMARY;
  const accent = user.themeAccent || user.accentColor || DEFAULT_THEME_ACCENT;
  const decorationOpt = getAvatarDecorationOption(user.avatarDecoration);
  const effectOverlayStyle = getProfileEffectOverlayStyle(user.profileEffect);
  const frameStyle = getProfileFrameStyle(user.profileFrame, accent);
  const nameplateOpt = getNameplateOption(user.nameplate);

  return (
    <div
      className={`relative rounded-[26px] border overflow-hidden ${cardSurfaceStyle[user.profileTheme] || cardSurfaceStyle.obsidian}`}
      style={
        !isLightMinimal
          ? { background: getProfileThemeBackground(primary, accent), ...frameStyle }
          : frameStyle
      }
    >
      {!isLightMinimal && effectOverlayStyle && (
        <div className="pointer-events-none absolute inset-0 z-0" style={effectOverlayStyle} />
      )}

      <div className={`relative z-10 ${compact ? 'h-24' : 'h-32 sm:h-36'} w-full overflow-hidden`}>
        {user.bannerUrl && !bannerFailed ? (
          <img
            src={user.bannerUrl}
            alt={`${user.displayName} banner`}
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="h-full w-full object-cover object-center opacity-85"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background: `radial-gradient(circle at 20% 20%, ${accent}44, transparent 58%), linear-gradient(135deg, ${primary} 0%, #050507 100%)`,
            }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: isLightMinimal
              ? 'linear-gradient(to top, rgba(0,0,0,0.45), transparent)'
              : `linear-gradient(to top, ${primary} 0%, ${primary}2E 55%, transparent 100%)`,
          }}
        />
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 h-1 w-9 rounded-full bg-white/35" />
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label="Profile options"
            className="absolute top-3 right-3 h-8 w-8 rounded-full bg-black/50 backdrop-blur-md text-white border border-white/10 hover:bg-black/75 flex items-center justify-center transition-colors cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="relative z-10 px-4 sm:px-5 pb-5">
        {/* Avatar with decoration + status thought bubble */}
        <div className="-mt-10 flex items-end gap-2.5">
          <div
            className="relative rounded-full p-1 shrink-0"
            style={{ backgroundColor: isLightMinimal ? 'var(--bg-surface)' : primary }}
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
              <Avatar
                name={user.displayName}
                src={user.avatarUrl}
                size={compact ? 'lg' : 'xl'}
                status={user.status}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onEditStatus || onEdit}
            className="mb-1.5 flex items-center gap-1 text-left group cursor-pointer min-w-0"
          >
            <div className="flex flex-col gap-0.5 -mt-2 shrink-0">
              <span className={`h-1.5 w-1.5 rounded-full block ml-1 ${isLightMinimal ? 'bg-[var(--bg-elevated)]' : 'bg-[#1a1a22]'}`} />
              <span className={`h-2 w-2 rounded-full block ${isLightMinimal ? 'bg-[var(--bg-elevated)]' : 'bg-[#1a1a22]'}`} />
            </div>
            <div
              className={`rounded-2xl px-3 py-1.5 text-xs truncate max-w-[170px] border transition-colors ${
                isLightMinimal
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)]'
                  : 'bg-[#1a1a22] border-white/[0.06] text-white/90 group-hover:bg-[#24242f]'
              }`}
            >
              {user.statusEmoji ? <span className="mr-1">{user.statusEmoji}</span> : null}
              {user.customStatus || getStatusLabel(user.status)}
            </div>
          </button>
        </div>

        {/* Display Name + Nameplate + handle + tag + badges */}
        <div className="mt-3">
          <div
            className={`inline-flex items-center gap-2 rounded-xl ${
              nameplateOpt.id !== 'none' ? 'px-2.5 py-1 border border-white/10' : ''
            }`}
            style={nameplateOpt.id !== 'none' ? { background: nameplateOpt.background } : undefined}
          >
            <h3
              className="text-xl leading-tight"
              style={
                isLightMinimal
                  ? undefined
                  : getDisplayNameInlineStyle(user.displayNameStyle)
              }
            >
              {user.displayName}
            </h3>
          </div>
          <div className={`mt-1.5 flex items-center flex-wrap gap-2 text-xs ${isLightMinimal ? 'text-[var(--text-secondary)]' : 'text-white/75'}`}>
            <span>@{user.username}</span>
            {user.pronouns && (
              <>
                <span aria-hidden="true" className="opacity-40">·</span>
                <span>{user.pronouns}</span>
              </>
            )}
            {user.serverTag && <ServerTagChip tag={user.serverTag} />}
            {user.showLegacyBadge && <LegacyUsernameBadge />}
            <BadgeStrip badges={user.badges} isPremium={user.isPremium} />
          </div>
        </div>

        {/* Signature Discord iOS stacked Edit Main Profile / Edit Server Profile buttons */}
        {(onEdit || onEditServer) && (
          <div className="mt-4 space-y-2">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className={`w-full min-h-[42px] rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isLightMinimal
                    ? 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    : 'bg-[#383842] hover:bg-[#464652] text-white'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Main Profile</span>
              </button>
            )}
            {onEditServer && (
              <button
                type="button"
                onClick={onEditServer}
                className={`w-full min-h-[42px] rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isLightMinimal
                    ? 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    : 'bg-[#383842] hover:bg-[#464652] text-white'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Server Profile</span>
              </button>
            )}
          </div>
        )}

        {/* About Me card */}
        <div
          className={`mt-4 rounded-2xl p-3.5 border ${
            isLightMinimal
              ? 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
              : 'bg-[#121218]/90 border-white/[0.06]'
          }`}
        >
          <div className={`text-[11px] font-semibold mb-1.5 ${isLightMinimal ? 'text-[var(--text-muted)]' : 'text-white/60'}`}>
            About Me
          </div>
          <p className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${isLightMinimal ? 'text-[var(--text-secondary)]' : 'text-white/85'}`}>
            {user.bio || 'Add a bio to personalize your profile.'}
          </p>
        </div>

        {/* Member Since card */}
        <div
          className={`mt-2.5 rounded-2xl p-3.5 border ${
            isLightMinimal
              ? 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
              : 'bg-[#121218]/90 border-white/[0.06]'
          }`}
        >
          <div className={`text-[11px] font-semibold mb-2 ${isLightMinimal ? 'text-[var(--text-muted)]' : 'text-white/60'}`}>
            Member Since
          </div>
          <div className={`flex items-center flex-wrap gap-x-2 gap-y-1.5 text-xs tabular-nums ${isLightMinimal ? 'text-[var(--text-secondary)]' : 'text-white/85'}`}>
            <span className="inline-flex items-center gap-1.5">
              <VexraLogo size={16} />
              <span>{formatShortDate(user.joinedAt)}</span>
            </span>
            {user.isPremium && (
              <>
                <span className="opacity-40">·</span>
                <span className="inline-flex items-center gap-1">
                  <Gem className="h-3.5 w-3.5 text-[#c4b5fd]" />
                  <span>{formatShortDate(user.boostedAt || user.joinedAt)}</span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
