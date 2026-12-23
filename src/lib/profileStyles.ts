import type { CSSProperties } from 'react';
import type {
  AvatarDecorationId,
  CommunityServer,
  DisplayNameEffect,
  DisplayNameFont,
  DisplayNameStyle,
  NameplateId,
  ProfileEffectId,
  ProfileFrameId,
  ServerTagOption,
} from '../types';

export const DEFAULT_DISPLAY_NAME_STYLE: DisplayNameStyle = {
  font: 'default',
  effect: 'solid',
  color: '#FFFFFF',
};

export const DEFAULT_THEME_PRIMARY = '#08080B';
export const DEFAULT_THEME_ACCENT = '#7C5CFF';

export const COLOR_PICKER_PRESETS: string[] = [
  '#000000',
  '#1C1C26',
  '#3B3B4F',
  '#7C5CFF',
  '#5865F2',
  '#22C55E',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#FFFFFF',
];

export const DISPLAY_NAME_FONTS: Array<{
  id: DisplayNameFont;
  label: string;
  description: string;
  fontFamily: string;
  fontWeight: number;
  letterSpacing?: string;
  fontStyle?: 'normal' | 'italic';
}> = [
  {
    id: 'default',
    label: 'Default',
    description: 'Clean VEXRA geometric sans',
    fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif',
    fontWeight: 700,
    letterSpacing: '-0.02em',
  },
  {
    id: 'vampyre',
    label: 'Vampyre',
    description: 'Gothic serif display',
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 700,
    letterSpacing: '0.01em',
  },
  {
    id: 'modern',
    label: 'Modern',
    description: 'Wide high-contrast display',
    fontFamily: '"Cinzel", Georgia, serif',
    fontWeight: 700,
    letterSpacing: '0.06em',
  },
  {
    id: 'mono',
    label: 'Mono',
    description: 'Crisp terminal monospace',
    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
    fontWeight: 600,
    letterSpacing: '-0.03em',
  },
  {
    id: 'editorial',
    label: 'Editorial',
    description: 'Expressive italic serif',
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 600,
    fontStyle: 'italic',
    letterSpacing: '0.01em',
  },
];

export const DISPLAY_NAME_EFFECTS: Array<{
  id: DisplayNameEffect;
  label: string;
}> = [
  { id: 'solid', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'glow', label: 'Glow' },
];

export const AVATAR_DECORATIONS: Array<{
  id: AvatarDecorationId;
  label: string;
  description: string;
  ringCss: string;
  glowCss?: string;
}> = [
  {
    id: 'none',
    label: 'None',
    description: 'Clean unframed avatar',
    ringCss: 'none',
  },
  {
    id: 'amethyst-ring',
    label: 'Amethyst Ring',
    description: 'Luminous violet orbit border',
    ringCss: 'conic-gradient(from 0deg, #7C5CFF, #C4B5FD, #4F46E5, #7C5CFF)',
    glowCss: '0 0 18px rgba(124,92,255,0.45)',
  },
  {
    id: 'starlit-halo',
    label: 'Starlit Halo',
    description: 'Silver-white astral ring',
    ringCss: 'conic-gradient(from 40deg, #E2E8F0, #64748B, #FFFFFF, #94A3B8, #E2E8F0)',
    glowCss: '0 0 16px rgba(226,232,240,0.35)',
  },
  {
    id: 'pulse-eclipse',
    label: 'Pulse Eclipse',
    description: 'Midnight indigo & rose eclipse',
    ringCss: 'conic-gradient(from 120deg, #09090B, #7C5CFF, #EC4899, #09090B)',
    glowCss: '0 0 18px rgba(236,72,153,0.32)',
  },
  {
    id: 'obsidian-crown',
    label: 'Obsidian Crown',
    description: 'Brushed platinum double rim',
    ringCss: 'linear-gradient(135deg, #27272A, #A1A1AA, #18181B, #E4E4E7)',
    glowCss: '0 0 14px rgba(161,161,170,0.28)',
  },
];

export const PROFILE_EFFECTS: Array<{
  id: ProfileEffectId;
  label: string;
  description: string;
}> = [
  { id: 'none', label: 'None', description: 'No overlay effect' },
  { id: 'subtle-shimmer', label: 'Subtle Shimmer', description: 'Soft diagonal sheen across card' },
  { id: 'noir-stardust', label: 'Noir Stardust', description: 'Fine monochromatic stars' },
  { id: 'violet-mist', label: 'Violet Mist', description: 'Drifting twilight atmosphere' },
];

export const PROFILE_FRAMES: Array<{
  id: ProfileFrameId;
  label: string;
  description: string;
}> = [
  { id: 'none', label: 'None', description: 'Standard hairline edge' },
  { id: 'hairline-violet', label: 'Hairline Violet', description: 'Crisp amethyst border glow' },
  { id: 'double-obsidian', label: 'Double Obsidian', description: 'Layered metallic bevel' },
  { id: 'frosted-glass', label: 'Frosted Glass', description: 'High-contrast translucent edge' },
];

export const NAMEPLATES: Array<{
  id: NameplateId;
  label: string;
  description: string;
  background: string;
  accentDot?: string;
}> = [
  {
    id: 'none',
    label: 'None',
    description: 'No nameplate graphic',
    background: 'transparent',
  },
  {
    id: 'star-struck-noir',
    label: 'Star Struck Noir',
    description: 'Crescent moon over monochrome clouds',
    background:
      'radial-gradient(circle at 18% 35%, rgba(255,255,255,0.92) 0 4px, transparent 5px), radial-gradient(circle at 36% 68%, rgba(255,255,255,0.5) 0 1.5px, transparent 2px), radial-gradient(circle at 72% 28%, rgba(255,255,255,0.7) 0 1.5px, transparent 2px), radial-gradient(circle at 86% 60%, rgba(255,255,255,0.45) 0 2px, transparent 2.5px), radial-gradient(ellipse at 50% 105%, rgba(203,213,225,0.28) 0%, rgba(15,15,20,0.92) 56%, #050508 100%)',
  },
  {
    id: 'violet-horizon',
    label: 'Violet Horizon',
    description: 'Deep twilight amethyst gradient',
    background:
      'radial-gradient(circle at 85% 25%, rgba(196,181,253,0.42), transparent 46%), linear-gradient(120deg, #0D0B18 0%, #2D1B69 55%, #7C5CFF 100%)',
  },
  {
    id: 'graphite-drift',
    label: 'Graphite Drift',
    description: 'Brushed dark titanium strata',
    background:
      'repeating-linear-gradient(-28deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 10px), linear-gradient(135deg, #09090D 0%, #1F2430 65%, #0D0F14 100%)',
  },
  {
    id: 'midnight-ink',
    label: 'Midnight Ink',
    description: 'Minimal charcoal with nebula mist',
    background:
      'radial-gradient(circle at 20% 80%, rgba(99,102,241,0.34), transparent 55%), radial-gradient(circle at 80% 20%, rgba(236,72,153,0.22), transparent 48%), #07070C',
  },
];

export function formatDisplayNameStyleLabel(style?: DisplayNameStyle | null): string {
  const s = style || DEFAULT_DISPLAY_NAME_STYLE;
  const font = DISPLAY_NAME_FONTS.find((f) => f.id === s.font)?.label || 'Default';
  const effect = DISPLAY_NAME_EFFECTS.find((e) => e.id === s.effect)?.label || 'Solid';
  return `${font} + ${effect}`;
}

export function getDisplayNameInlineStyle(style?: DisplayNameStyle | null): CSSProperties {
  const s = style || DEFAULT_DISPLAY_NAME_STYLE;
  const fontMeta = DISPLAY_NAME_FONTS.find((f) => f.id === s.font) || DISPLAY_NAME_FONTS[0];
  const color = /^#[0-9a-fA-F]{6}$/.test(s.color || '') ? s.color : '#FFFFFF';
  const isVeryDark = isDarkHex(color);

  const base: CSSProperties = {
    fontFamily: fontMeta.fontFamily,
    fontWeight: fontMeta.fontWeight,
    fontStyle: fontMeta.fontStyle || 'normal',
    letterSpacing: fontMeta.letterSpacing,
  };

  if (s.effect === 'gradient') {
    const startColor = isVeryDark ? '#E2E8F0' : color;
    const endColor = isVeryDark ? '#7C5CFF' : shiftHexLightness(color, 35);
    return {
      ...base,
      backgroundImage: `linear-gradient(95deg, ${startColor} 0%, ${endColor} 100%)`,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
    };
  }

  if (s.effect === 'glow') {
    const glowTint = isVeryDark ? '#A78BFA' : color;
    return {
      ...base,
      color: isVeryDark ? '#F8FAFC' : color,
      textShadow: `0 0 12px ${glowTint}AA, 0 0 24px ${glowTint}55`,
    };
  }

  return {
    ...base,
    color: isVeryDark ? '#FFFFFF' : color,
  };
}

export function getProfileThemeBackground(primary?: string | null, accent?: string | null): string {
  const p = isValidHex(primary) ? (primary as string) : DEFAULT_THEME_PRIMARY;
  const a = isValidHex(accent) ? (accent as string) : DEFAULT_THEME_ACCENT;
  return `linear-gradient(180deg, ${p} 0%, ${mixHex(p, a, 0.22)} 42%, ${p} 100%)`;
}

export function getProfileFrameStyle(frameId?: ProfileFrameId | null, accent?: string | null): CSSProperties {
  const a = isValidHex(accent) ? (accent as string) : DEFAULT_THEME_ACCENT;
  switch (frameId) {
    case 'hairline-violet':
      return {
        borderColor: `${a}88`,
        boxShadow: `0 0 0 1px ${a}33, 0 20px 50px -20px ${a}44`,
      };
    case 'double-obsidian':
      return {
        borderColor: 'rgba(212,212,216,0.32)',
        boxShadow: 'inset 0 0 0 3px rgba(24,24,30,0.9), inset 0 0 0 4px rgba(255,255,255,0.14)',
      };
    case 'frosted-glass':
      return {
        borderColor: 'rgba(255,255,255,0.24)',
        boxShadow: '0 0 0 1px rgba(255,255,255,0.08), inset 0 1px 0 rgba(255,255,255,0.2)',
      };
    default:
      return {};
  }
}

export function getProfileEffectOverlayStyle(effectId?: ProfileEffectId | null): CSSProperties | null {
  switch (effectId) {
    case 'subtle-shimmer':
      return {
        background:
          'linear-gradient(125deg, transparent 22%, rgba(255,255,255,0.08) 44%, rgba(196,181,253,0.12) 50%, transparent 72%)',
      };
    case 'noir-stardust':
      return {
        backgroundImage:
          'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1.2px), radial-gradient(rgba(255,255,255,0.4) 0.8px, transparent 1px), radial-gradient(rgba(226,232,240,0.45) 1px, transparent 1.2px)',
        backgroundSize: '64px 64px, 46px 46px, 92px 92px',
        backgroundPosition: '8px 12px, 28px 34px, 50px 18px',
        opacity: 0.45,
      };
    case 'violet-mist':
      return {
        background:
          'radial-gradient(circle at 18% 12%, rgba(124,92,255,0.28), transparent 42%), radial-gradient(circle at 86% 24%, rgba(196,181,253,0.16), transparent 36%)',
      };
    default:
      return null;
  }
}

export function getNameplateOption(id?: NameplateId | null) {
  return NAMEPLATES.find((n) => n.id === id) || NAMEPLATES[0];
}

export function getAvatarDecorationOption(id?: AvatarDecorationId | null) {
  return AVATAR_DECORATIONS.find((d) => d.id === id) || AVATAR_DECORATIONS[0];
}

export function getProfileEffectOption(id?: ProfileEffectId | null) {
  return PROFILE_EFFECTS.find((e) => e.id === id) || PROFILE_EFFECTS[0];
}

export function getProfileFrameOption(id?: ProfileFrameId | null) {
  return PROFILE_FRAMES.find((f) => f.id === id) || PROFILE_FRAMES[0];
}

export function buildServerTagOptions(servers: CommunityServer[]): ServerTagOption[] {
  const icons: Array<'gem' | 'crown' | 'shield' | 'sparkles'> = ['gem', 'sparkles', 'shield', 'crown'];
  return servers
    .filter((s) => s.joined)
    .map((s, idx) => {
      const cleanSlug = s.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')
        .slice(0, 12);
      const words = s.name.trim().split(/\s+/);
      const rawCode =
        words.length > 1
          ? words.map((w) => w[0]).join('').slice(0, 3)
          : s.acronym || s.name.slice(0, 3);
      return {
        serverId: s.id,
        slug: cleanSlug || s.id.slice(0, 6),
        code: rawCode.toLowerCase().slice(0, 4),
        color: s.accentColor || '#5865F2',
        icon: icons[idx % icons.length],
      };
    });
}

// ---- Color helpers for interactive Pick a Color sheet ----
export function isValidHex(raw: unknown): raw is string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw);
}

export function normalizeHex(raw: string): string {
  const cleaned = raw.trim().replace(/[^0-9a-fA-F]/g, '');
  if (cleaned.length === 3) {
    return `#${cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()}`;
  }
  if (cleaned.length === 6) {
    return `#${cleaned.toUpperCase()}`;
  }
  return '#000000';
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

export function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h >= 0 && h < 60) {
    rp = c;
    gp = x;
  } else if (h < 120) {
    rp = x;
    gp = c;
  } else if (h < 180) {
    gp = c;
    bp = x;
  } else if (h < 240) {
    gp = x;
    bp = c;
  } else if (h < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }
  return rgbToHex((rp + m) * 255, (gp + m) * 255, (bp + m) * 255);
}

export function isDarkHex(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma < 45;
}

export function shiftHexLightness(hex: string, delta: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + delta, g + delta, b + delta);
}

export function mixHex(hexA: string, hexB: string, ratio: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * ratio,
    a.g + (b.g - a.g) * ratio,
    a.b + (b.b - a.b) * ratio
  );
}
