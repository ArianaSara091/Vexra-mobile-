import React, { useState } from 'react';
import { Award, Code2, Crown, Gem, Music, ShieldCheck, Sparkles, Star } from 'lucide-react';
import type { BadgeItem } from '../types';

function resolveBadgeIcon(badge: BadgeItem) {
  const id = badge.id.toLowerCase();
  if (badge.icon === 'gem' || id.includes('plus') || id.includes('pro')) return Gem;
  if (badge.icon === 'crown' || id.includes('founder') || id.includes('early')) return Crown;
  if (badge.icon === 'shield' || id.includes('staff') || id.includes('mod')) return ShieldCheck;
  if (badge.icon === 'music' || id.includes('audio')) return Music;
  if (badge.icon === 'code' || id.includes('architect')) return Code2;
  if (badge.icon === 'award' || id.includes('welcome')) return Award;
  if (badge.icon === 'star') return Star;
  return Sparkles;
}

export function BadgeStrip({
  badges,
  isPremium = false,
}: {
  badges: BadgeItem[];
  isPremium?: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const effectiveBadges: BadgeItem[] =
    badges.length > 0
      ? badges
      : isPremium
        ? [{ id: 'badge-plus', label: 'VEXRA Plus', description: 'Active subscriber.', accent: '#A78BFA', icon: 'gem' }]
        : [];

  if (effectiveBadges.length === 0) return null;

  const activeBadge = effectiveBadges.find((b) => b.id === activeId) || null;

  return (
    <div className="relative inline-flex flex-col items-start">
      <div className="inline-flex items-center gap-1.5 flex-wrap">
        {effectiveBadges.map((badge) => {
          const Icon = resolveBadgeIcon(badge);
          const selected = activeId === badge.id;
          return (
            <button
              key={badge.id}
              type="button"
              title={`${badge.label} — ${badge.description}`}
              aria-label={badge.label}
              onClick={(e) => {
                e.stopPropagation();
                setActiveId((prev) => (prev === badge.id ? null : badge.id));
              }}
              className={`h-6 w-6 rounded-md flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer ${
                selected ? 'bg-white/15 ring-1 ring-white/25' : 'bg-white/[0.06] hover:bg-white/[0.12]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" style={{ color: badge.accent || '#A78BFA' }} />
            </button>
          );
        })}
      </div>

      {activeBadge && (
        <div
          className="mt-2 rounded-xl bg-[#18181f] border border-white/12 px-3 py-2 shadow-xl animate-vexra-in max-w-[240px]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-xs font-semibold text-[var(--text-primary)]">{activeBadge.label}</div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
            {activeBadge.description}
          </div>
        </div>
      )}
    </div>
  );
}

export function ServerTagChip({
  tag,
}: {
  tag?: { code: string; color: string; icon?: 'gem' | 'crown' | 'shield' | 'sparkles' } | null;
}) {
  if (!tag || !tag.code) return null;
  const Icon =
    tag.icon === 'crown'
      ? Crown
      : tag.icon === 'shield'
        ? ShieldCheck
        : tag.icon === 'sparkles'
          ? Sparkles
          : Gem;
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.08] border border-white/[0.1] px-1.5 py-0.5 text-[11px] font-semibold text-white/95 leading-none whitespace-nowrap">
      <Icon className="h-3 w-3 shrink-0" style={{ color: tag.color || '#C4B5FD' }} />
      <span>{tag.code}</span>
    </span>
  );
}

export function LegacyUsernameBadge() {
  return (
    <span
      title="Originally known on VEXRA Legacy"
      aria-label="Legacy Username Badge"
      className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-[#22c55e]/15 text-[#4ade80] border border-[#22c55e]/25 shrink-0"
    >
      <Award className="h-3.5 w-3.5" />
    </span>
  );
}

