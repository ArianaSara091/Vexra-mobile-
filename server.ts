import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'vexra-store.json');

// Asset URLs generated in this session (referenced as public paths, never imported as binary)
const ASSETS = {
  userAvatar: '/src/assets/images/vexra_user_avatar_1797747831391.jpg',
  profileBanner: '/src/assets/images/vexra_profile_banner_1797747830788.jpg',
  friendKai: '/src/assets/images/vexra_friend_kai_1797747829747.jpg',
  friendSoren: '/src/assets/images/vexra_friend_soren_1797747831917.jpg',
  serverDesign: '/src/assets/images/vexra_server_design_1797747831763.jpg',
  shopNitro: '/src/assets/images/vexra_shop_nitro_1797747832220.jpg',
};

type PresenceStatus = 'online' | 'idle' | 'dnd' | 'offline';
type AppTheme = 'obsidian' | 'midnight' | 'light';
type ProfileCardStyle = 'obsidian' | 'violet-glass' | 'graphite' | 'minimal';

interface StoredBadge {
  id: string;
  label: string;
  description: string;
  accent: string;
}

interface StoredSettings {
  theme: AppTheme;
  compactMode: boolean;
  reducedMotion: boolean;
  privacy: {
    allowDMsFrom: 'everyone' | 'friends' | 'none';
    showOnlineStatus: boolean;
    allowFriendRequests: boolean;
    readReceipts: boolean;
  };
  notifications: {
    directMessages: boolean;
    mentions: boolean;
    serverAnnouncements: boolean;
    friendRequests: boolean;
    shopUpdates: boolean;
    soundEffects: boolean;
  };
  security: {
    loginAlerts: boolean;
    sessionTimeoutDays: number;
  };
  contentSocial?: {
    sensitiveMedia: {
      dmsFromFriends: 'show' | 'blur' | 'block';
      dmsFromOthers: 'show' | 'blur' | 'block';
      serverChannels: 'show' | 'blur' | 'block';
    };
    dmSpamFilter: 'all' | 'non-friends' | 'none';
    shareMyActivity: boolean;
    shareWhenOnline: boolean;
    serverDefaultDMs: boolean;
    serverMessageRequests: boolean;
    friendRequestsEveryone: boolean;
    friendRequestsFriendsOfFriends: boolean;
    friendRequestsServerMembers: boolean;
    previewFriendRequestNotes: boolean;
    syncContacts: boolean;
    discoveryName: string;
    discoverByPhone: boolean;
    discoverByEmail: boolean;
    iosConversationSuggestions: boolean;
    blockedUserIds: string[];
    ignoredUserIds: string[];
  };
}

interface StoredUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  passwordHash: string | null;
  avatarUrl: string;
  bannerUrl: string;
  bio: string;
  pronouns: string;
  status: PresenceStatus;
  customStatus: string;
  statusEmoji?: string;
  role: 'member' | 'moderator' | 'admin';
  isPremium: boolean;
  premiumTier: 'none' | 'plus' | 'pro';
  tokens: number;
  badges: StoredBadge[];
  ownedItems: string[];
  profileTheme: ProfileCardStyle;
  accentColor: string;
  displayNameStyle?: {
    font: 'default' | 'vampyre' | 'modern' | 'mono' | 'editorial';
    effect: 'solid' | 'gradient' | 'glow';
    color: string;
  };
  themePrimary?: string;
  themeAccent?: string;
  avatarDecoration?: 'none' | 'amethyst-ring' | 'starlit-halo' | 'pulse-eclipse' | 'obsidian-crown';
  profileEffect?: 'none' | 'subtle-shimmer' | 'noir-stardust' | 'violet-mist';
  profileFrame?: 'none' | 'hairline-violet' | 'double-obsidian' | 'frosted-glass';
  nameplate?: 'none' | 'star-struck-noir' | 'violet-horizon' | 'graphite-drift' | 'midnight-ink';
  serverTag?: {
    serverId: string;
    slug: string;
    code: string;
    color: string;
    icon: 'gem' | 'crown' | 'shield' | 'sparkles';
  } | null;
  showLegacyBadge?: boolean;
  privateNote?: string;
  wishlist?: string[];
  joinedAt: string;
  boostedAt?: string;
  serverProfiles?: Record<
    string,
    {
      nickname?: string;
      avatarUrl?: string;
      bannerUrl?: string;
      bio?: string;
      pronouns?: string;
      displayNameStyle?: {
        font: 'default' | 'vampyre' | 'modern' | 'mono' | 'editorial';
        effect: 'solid' | 'gradient' | 'glow';
        color: string;
      } | null;
      themePrimary?: string | null;
      themeAccent?: string | null;
      avatarDecoration?: 'none' | 'amethyst-ring' | 'starlit-halo' | 'pulse-eclipse' | 'obsidian-crown' | null;
      profileEffect?: 'none' | 'subtle-shimmer' | 'noir-stardust' | 'violet-mist' | null;
      profileFrame?: 'none' | 'hairline-violet' | 'double-obsidian' | 'frosted-glass' | null;
      nameplate?: 'none' | 'star-struck-noir' | 'violet-horizon' | 'graphite-drift' | 'midnight-ink' | null;
    }
  >;
  streakDays: number;
  twoFactorEnabled: boolean;
  phone?: string;
  smsBackupEnabled?: boolean;
  securityKeys?: Array<{ id: string; label: string; addedAt: string }>;
  backupCodeHashes?: string[];
  ageGroup?: 'adult' | 'teen';
  accountStatus?: 'all-good' | 'limited' | 'very-limited' | 'at-risk' | 'suspended';
  disabled?: boolean;
  settings: StoredSettings;
  isDemo?: boolean;
}

interface StoredSession {
  tokenHash: string;
  id: string;
  userId: string;
  device: string;
  location: string;
  createdAt: string;
  lastActiveAt: string;
  adminVerified: boolean;
}

interface StoredChannel {
  id: string;
  serverId: string;
  category: string;
  name: string;
  type: 'text' | 'announcement' | 'voice';
  topic: string;
  unreadCount: number;
  memberCount?: number;
}

interface StoredServer {
  id: string;
  name: string;
  acronym: string;
  description: string;
  category: string;
  iconUrl?: string;
  accentColor: string;
  memberCount: number;
  onlineCount: number;
  inviteCode: string;
  ownerId: string;
  memberIds: string[];
  verified: boolean;
  unreadCount: number;
  channels: StoredChannel[];
  roles: Array<{ id: string; name: string; color: string; position: number }>;
}

interface StoredMessage {
  id: string;
  targetType: 'channel' | 'dm';
  targetId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  authorRole: 'member' | 'moderator' | 'admin' | 'founder';
  authorRoleColor?: string;
  authorIsPremium?: boolean;
  content: string;
  createdAt: string;
  attachments: Array<{ id: string; name: string; type: 'image' | 'file'; url: string; size: string }>;
  reactions: Array<{ emoji: string; userIds: string[] }>;
  replyTo?: { authorName: string; content: string };
}

interface StoredFriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  note?: string;
  createdAt: string;
  status: 'pending' | 'accepted' | 'declined';
}

interface StoredConversation {
  id: string;
  participantIds: [string, string];
  lastMessage: string;
  lastMessageAt: string;
  lastMessageAuthorId: string;
  unreadBy: Record<string, number>;
  pinned?: boolean;
}

interface StoredNotification {
  id: string;
  userId: string;
  type: 'mention' | 'dm' | 'friend' | 'server' | 'shop' | 'system';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  actorAvatar?: string;
  targetPage?: string;
  targetId?: string;
}

interface StoredProduct {
  id: string;
  name: string;
  category: 'premium' | 'tokens' | 'theme' | 'badge';
  subtitle: string;
  description: string;
  priceUsd?: number;
  priceTokens?: number;
  tokenGrant?: number;
  premiumTier?: 'plus' | 'pro';
  themeStyle?: ProfileCardStyle;
  accentColor?: string;
  imageUrl?: string;
  badge?: StoredBadge;
  features: string[];
  featured?: boolean;
}

interface StoredOrder {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  category: string;
  paymentMethod: 'stripe' | 'stripe_test' | 'tokens';
  amountDisplay: string;
  status: 'completed' | 'pending';
  createdAt: string;
}

interface StoredActivity {
  id: string;
  userId: string;
  title: string;
  meta: string;
  createdAt: string;
  targetPage: string;
}

interface VexraStore {
  adminPasscodeHash: string | null;
  users: StoredUser[];
  sessions: StoredSession[];
  friendships: Array<[string, string]>;
  friendRequests: StoredFriendRequest[];
  servers: StoredServer[];
  messages: StoredMessage[];
  conversations: StoredConversation[];
  notifications: StoredNotification[];
  orders: StoredOrder[];
  activities: StoredActivity[];
}

const DEFAULT_SETTINGS: StoredSettings = {
  theme: 'obsidian',
  compactMode: false,
  reducedMotion: false,
  privacy: {
    allowDMsFrom: 'everyone',
    showOnlineStatus: true,
    allowFriendRequests: true,
    readReceipts: true,
  },
  notifications: {
    directMessages: true,
    mentions: true,
    serverAnnouncements: true,
    friendRequests: true,
    shopUpdates: false,
    soundEffects: true,
  },
  security: {
    loginAlerts: true,
    sessionTimeoutDays: 30,
  },
  contentSocial: {
    sensitiveMedia: {
      dmsFromFriends: 'show',
      dmsFromOthers: 'blur',
      serverChannels: 'blur',
    },
    dmSpamFilter: 'none',
    shareMyActivity: true,
    shareWhenOnline: true,
    serverDefaultDMs: true,
    serverMessageRequests: true,
    friendRequestsEveryone: true,
    friendRequestsFriendsOfFriends: true,
    friendRequestsServerMembers: true,
    previewFriendRequestNotes: true,
    syncContacts: true,
    discoveryName: '',
    discoverByPhone: true,
    discoverByEmail: true,
    iosConversationSuggestions: true,
    blockedUserIds: [],
    ignoredUserIds: [],
  },
};

const SHOP_CATALOG: StoredProduct[] = [
  {
    id: 'prod-vexra-plus',
    name: 'VEXRA Plus',
    category: 'premium',
    subtitle: 'Monthly membership',
    description: 'Unlock custom banners, animated profile accents, 100MB uploads, priority voice rooms, and a monthly token drop.',
    priceUsd: 9.99,
    premiumTier: 'plus',
    tokenGrant: 500,
    imageUrl: ASSETS.shopNitro,
    featured: true,
    badge: {
      id: 'badge-plus',
      label: 'VEXRA Plus',
      description: 'Active VEXRA Plus subscriber.',
      accent: '#7C5CFF',
    },
    features: [
      '500 bonus VEXRA Tokens every month',
      'Custom profile banners and violet glass cards',
      '100MB image and file attachments',
      'Priority support and early feature access',
    ],
  },
  {
    id: 'prod-vexra-pro',
    name: 'VEXRA Pro Studio',
    category: 'premium',
    subtitle: 'Annual creator pass',
    description: 'Everything in Plus with custom invite codes, elevated community roles, 1,500 bonus tokens, and creator profile themes.',
    priceUsd: 79.0,
    premiumTier: 'pro',
    tokenGrant: 1500,
    badge: {
      id: 'badge-pro',
      label: 'Pro Studio',
      description: 'Annual VEXRA Pro Studio member.',
      accent: '#A78BFA',
    },
    features: [
      '1,500 VEXRA Tokens included immediately',
      'Custom server vanity invites',
      'All premium profile card styles unlocked',
      'Exclusive Pro Studio badge',
    ],
  },
  {
    id: 'prod-tokens-500',
    name: '500 VEXRA Tokens',
    category: 'tokens',
    subtitle: 'Starter bundle',
    description: 'Top up your balance for profile themes, badges, and server boosts.',
    priceUsd: 4.99,
    tokenGrant: 500,
    features: ['Instant wallet delivery', 'Never expires', 'Usable across Shop items'],
  },
  {
    id: 'prod-tokens-1200',
    name: '1,200 VEXRA Tokens',
    category: 'tokens',
    subtitle: 'Most popular bundle',
    description: 'Includes 200 bonus tokens compared to the standard bundle.',
    priceUsd: 9.99,
    tokenGrant: 1200,
    features: ['+200 bonus tokens included', 'Instant wallet delivery', 'Works with profile customization'],
  },
  {
    id: 'prod-tokens-3000',
    name: '3,000 VEXRA Tokens',
    category: 'tokens',
    subtitle: 'Creator pack',
    description: 'Best value for collectors, community owners, and frequent gifts.',
    priceUsd: 21.99,
    tokenGrant: 3000,
    features: ['+600 bonus tokens included', 'Instant wallet delivery', 'Shareable gift readiness'],
  },
  {
    id: 'prod-theme-violet-glass',
    name: 'Violet Glass Card',
    category: 'theme',
    subtitle: 'Profile theme',
    description: 'Deep smoked glass surfaces with subtle amethyst light edge reflection on your profile card.',
    priceTokens: 450,
    themeStyle: 'violet-glass',
    accentColor: '#7C5CFF',
    features: ['Applies to Profile & Dashboard preview', 'Works in dark and midnight themes', 'Permanent unlock'],
  },
  {
    id: 'prod-theme-graphite',
    name: 'Monolith Graphite',
    category: 'theme',
    subtitle: 'Profile theme',
    description: 'Matte anodized slate finish tailored for minimal editorial profiles.',
    priceTokens: 320,
    themeStyle: 'graphite',
    accentColor: '#8B95B5',
    features: ['High-contrast neutral typography', 'Clean hairline framing', 'Permanent unlock'],
  },
  {
    id: 'prod-badge-architect',
    name: 'Community Architect',
    category: 'badge',
    subtitle: 'Profile badge',
    description: 'Honor badge displayed across your profile, member drawer, and community messages.',
    priceTokens: 600,
    badge: {
      id: 'badge-architect',
      label: 'Architect',
      description: 'Awarded to builders shaping VEXRA communities.',
      accent: '#9D7BFF',
    },
    features: ['Visible beside your profile details', 'Shows inside server member lists', 'Permanent unlock'],
  },
];

function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifySecret(plain: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(plain, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function isoAgo(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

function parseDeviceLabel(userAgent?: string): string {
  if (!userAgent) return 'iPhone · VEXRA Web';
  if (/iPhone/i.test(userAgent)) return 'iPhone · Safari Mobile';
  if (/iPad/i.test(userAgent)) return 'iPad · VEXRA Web';
  if (/Android/i.test(userAgent)) return 'Android · Mobile Web';
  if (/Macintosh/i.test(userAgent)) return 'macOS · Desktop Browser';
  if (/Windows/i.test(userAgent)) return 'Windows · Desktop Browser';
  return 'Web Session · VEXRA';
}

function sanitizeUser(user: StoredUser, stats?: { friendsCount: number; serversCount: number; messagesCount: number }) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    avatarUrl: user.avatarUrl,
    bannerUrl: user.bannerUrl,
    bio: user.bio,
    pronouns: user.pronouns,
    status: user.status,
    customStatus: user.customStatus,
    statusEmoji: user.statusEmoji || '',
    role: user.role,
    isPremium: user.isPremium,
    premiumTier: user.premiumTier,
    tokens: user.tokens,
    badges: user.badges,
    ownedItems: user.ownedItems,
    profileTheme: user.profileTheme,
    accentColor: user.accentColor,
    displayNameStyle: user.displayNameStyle || { font: 'default', effect: 'solid', color: '#FFFFFF' },
    themePrimary: user.themePrimary || '#08080B',
    themeAccent: user.themeAccent || user.accentColor || '#7C5CFF',
    avatarDecoration: user.avatarDecoration || 'none',
    profileEffect: user.profileEffect || 'none',
    profileFrame: user.profileFrame || 'none',
    nameplate: user.nameplate || 'none',
    serverTag: user.serverTag ?? null,
    showLegacyBadge: Boolean(user.showLegacyBadge),
    privateNote: user.privateNote || '',
    wishlist: Array.isArray(user.wishlist) ? user.wishlist : [],
    joinedAt: user.joinedAt,
    boostedAt: user.boostedAt || (user.isPremium ? user.joinedAt : undefined),
    serverProfiles: user.serverProfiles || {},
    friendsCount: stats?.friendsCount ?? 0,
    serversCount: stats?.serversCount ?? 0,
    messagesCount: stats?.messagesCount ?? 0,
    streakDays: user.streakDays,
    twoFactorEnabled: user.twoFactorEnabled,
    phone: user.phone || '',
    smsBackupEnabled: Boolean(user.smsBackupEnabled),
    securityKeys: Array.isArray(user.securityKeys) ? user.securityKeys : [],
    backupCodesCount: Array.isArray(user.backupCodeHashes) ? user.backupCodeHashes.length : 0,
    hasPassword: Boolean(user.passwordHash),
    ageGroup: user.ageGroup || 'adult',
    accountStatus: user.accountStatus || 'all-good',
    settings: {
      ...user.settings,
      contentSocial: {
        ...DEFAULT_SETTINGS.contentSocial!,
        ...(user.settings.contentSocial || {}),
        sensitiveMedia: {
          ...DEFAULT_SETTINGS.contentSocial!.sensitiveMedia,
          ...(user.settings.contentSocial?.sensitiveMedia || {}),
        },
        blockedUserIds: Array.isArray(user.settings.contentSocial?.blockedUserIds)
          ? user.settings.contentSocial!.blockedUserIds
          : [],
        ignoredUserIds: Array.isArray(user.settings.contentSocial?.ignoredUserIds)
          ? user.settings.contentSocial!.ignoredUserIds
          : [],
      },
    },
  };
}

function toPublicUser(user: StoredUser) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bannerUrl: user.bannerUrl,
    bio: user.bio,
    pronouns: user.pronouns,
    status: user.status,
    customStatus: user.customStatus,
    statusEmoji: user.statusEmoji || '',
    role: user.role,
    isPremium: user.isPremium,
    badges: user.badges,
    accentColor: user.accentColor,
    displayNameStyle: user.displayNameStyle || { font: 'default', effect: 'solid', color: '#FFFFFF' },
    themePrimary: user.themePrimary || '#08080B',
    themeAccent: user.themeAccent || user.accentColor || '#7C5CFF',
    avatarDecoration: user.avatarDecoration || 'none',
    profileEffect: user.profileEffect || 'none',
    profileFrame: user.profileFrame || 'none',
    nameplate: user.nameplate || 'none',
    serverTag: user.serverTag ?? null,
    showLegacyBadge: Boolean(user.showLegacyBadge),
    joinedAt: user.joinedAt,
    boostedAt: user.boostedAt || (user.isPremium ? user.joinedAt : undefined),
  };
}

const VALID_FONTS = new Set(['default', 'vampyre', 'modern', 'mono', 'editorial']);
const VALID_EFFECTS = new Set(['solid', 'gradient', 'glow']);
const VALID_DECORATIONS = new Set(['none', 'amethyst-ring', 'starlit-halo', 'pulse-eclipse', 'obsidian-crown']);
const VALID_PROFILE_EFFECTS = new Set(['none', 'subtle-shimmer', 'noir-stardust', 'violet-mist']);
const VALID_FRAMES = new Set(['none', 'hairline-violet', 'double-obsidian', 'frosted-glass']);
const VALID_NAMEPLATES = new Set(['none', 'star-struck-noir', 'violet-horizon', 'graphite-drift', 'midnight-ink']);
const VALID_TAG_ICONS = new Set(['gem', 'crown', 'shield', 'sparkles']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function sanitizeDisplayNameStyle(raw: unknown) {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const font = typeof obj.font === 'string' && VALID_FONTS.has(obj.font) ? obj.font : 'default';
  const effect = typeof obj.effect === 'string' && VALID_EFFECTS.has(obj.effect) ? obj.effect : 'solid';
  const color = typeof obj.color === 'string' && HEX_COLOR_RE.test(obj.color) ? obj.color.toUpperCase() : '#FFFFFF';
  return {
    font: font as 'default' | 'vampyre' | 'modern' | 'mono' | 'editorial',
    effect: effect as 'solid' | 'gradient' | 'glow',
    color,
  };
}

function sanitizeServerTag(raw: unknown) {
  if (raw === null) return null;
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.serverId !== 'string' || typeof obj.code !== 'string') return undefined;
  const slug = typeof obj.slug === 'string' ? obj.slug.trim().slice(0, 18) : obj.code.trim().slice(0, 12);
  const code = obj.code.trim().slice(0, 6);
  const color = typeof obj.color === 'string' && HEX_COLOR_RE.test(obj.color) ? obj.color.toUpperCase() : '#5865F2';
  const icon = typeof obj.icon === 'string' && VALID_TAG_ICONS.has(obj.icon) ? obj.icon : 'gem';
  if (!code) return null;
  return {
    serverId: obj.serverId.slice(0, 60),
    slug,
    code,
    color,
    icon: icon as 'gem' | 'crown' | 'shield' | 'sparkles',
  };
}

function isValidUrlOrEmpty(raw: unknown): boolean {
  if (typeof raw !== 'string' || raw.trim() === '') return true;
  if (raw.startsWith('/src/assets/')) return true;
  if (/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(raw)) {
    return raw.length <= 2_800_000;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function createInitialStore(): VexraStore {
  const alexId = 'usr-alex';
  const kaiId = 'usr-kai';
  const sorenId = 'usr-soren';
  const mayaId = 'usr-maya';
  const ninaId = 'usr-nina';
  const leoId = 'usr-leo';

  const users: StoredUser[] = [
    {
      id: alexId,
      username: 'alex.vex',
      displayName: 'Alex Mercer',
      email: 'alex@vexra.app',
      passwordHash: null,
      avatarUrl: ASSETS.userAvatar,
      bannerUrl: ASSETS.profileBanner,
      bio: 'Designing sound-first social spaces, mobile interfaces, and midnight product builds.',
      pronouns: 'he/him',
      status: 'online',
      customStatus: 'Building VEXRA Mobile',
      role: 'member',
      isPremium: true,
      premiumTier: 'plus',
      tokens: 1840,
      badges: [
        { id: 'badge-early', label: 'Founding Member', description: 'Joined during the VEXRA early wave.', accent: '#7C5CFF' },
        { id: 'badge-plus', label: 'VEXRA Plus', description: 'Active VEXRA Plus subscriber.', accent: '#9D7BFF' },
      ],
      ownedItems: ['prod-vexra-plus', 'prod-theme-violet-glass'],
      profileTheme: 'violet-glass',
      accentColor: '#7C5CFF',
      joinedAt: '2025-02-14T10:00:00.000Z',
      streakDays: 19,
      twoFactorEnabled: true,
      settings: structuredClone(DEFAULT_SETTINGS),
      isDemo: true,
    },
    {
      id: kaiId,
      username: 'kai.audio',
      displayName: 'Kai Sato',
      email: 'kai@vexra.app',
      passwordHash: null,
      avatarUrl: ASSETS.friendKai,
      bannerUrl: ASSETS.profileBanner,
      bio: 'Mastering late-night electronic sets and sharing modular synth patches.',
      pronouns: 'he/him',
      status: 'online',
      customStatus: 'In Studio · Logic Pro',
      role: 'moderator',
      isPremium: true,
      premiumTier: 'pro',
      tokens: 3420,
      badges: [
        { id: 'badge-audio', label: 'Sound Lead', description: 'Curates VEXRA audio lounges.', accent: '#A78BFA' },
      ],
      ownedItems: ['prod-vexra-pro'],
      profileTheme: 'graphite',
      accentColor: '#8B74FF',
      joinedAt: '2024-11-08T18:20:00.000Z',
      streakDays: 41,
      twoFactorEnabled: true,
      settings: structuredClone(DEFAULT_SETTINGS),
    },
    {
      id: sorenId,
      username: 'soren.dev',
      displayName: 'Soren Lind',
      email: 'soren@vexra.app',
      passwordHash: null,
      avatarUrl: ASSETS.friendSoren,
      bannerUrl: ASSETS.profileBanner,
      bio: 'TypeScript systems, design tokens, and responsive iOS ergonomics.',
      pronouns: 'he/him',
      status: 'idle',
      customStatus: 'Reviewing PRs',
      role: 'admin',
      isPremium: true,
      premiumTier: 'pro',
      tokens: 4910,
      badges: [
        { id: 'badge-staff', label: 'Core Team', description: 'VEXRA platform engineering.', accent: '#7C5CFF' },
      ],
      ownedItems: ['prod-vexra-pro', 'prod-badge-architect'],
      profileTheme: 'obsidian',
      accentColor: '#7C5CFF',
      joinedAt: '2024-09-01T08:00:00.000Z',
      streakDays: 67,
      twoFactorEnabled: true,
      settings: structuredClone(DEFAULT_SETTINGS),
    },
    {
      id: mayaId,
      username: 'maya.lin',
      displayName: 'Maya Lin',
      email: 'maya@vexra.app',
      passwordHash: null,
      avatarUrl: '',
      bannerUrl: '',
      bio: 'Motion director exploring calm dark UI choreography.',
      pronouns: 'she/her',
      status: 'dnd',
      customStatus: 'Recording reel',
      role: 'member',
      isPremium: false,
      premiumTier: 'none',
      tokens: 680,
      badges: [{ id: 'badge-early', label: 'Early Wave', description: 'Joined VEXRA early.', accent: '#8B95B5' }],
      ownedItems: [],
      profileTheme: 'minimal',
      accentColor: '#9078FF',
      joinedAt: '2025-04-20T14:30:00.000Z',
      streakDays: 8,
      twoFactorEnabled: false,
      settings: structuredClone(DEFAULT_SETTINGS),
    },
    {
      id: ninaId,
      username: 'nina.k',
      displayName: 'Nina Kowalski',
      email: 'nina@vexra.app',
      passwordHash: null,
      avatarUrl: '',
      bannerUrl: '',
      bio: 'Product researcher & coffee nerd in Berlin.',
      pronouns: 'she/her',
      status: 'offline',
      customStatus: 'Back tomorrow morning',
      role: 'member',
      isPremium: true,
      premiumTier: 'plus',
      tokens: 1210,
      badges: [],
      ownedItems: ['prod-vexra-plus'],
      profileTheme: 'obsidian',
      accentColor: '#7C5CFF',
      joinedAt: '2025-05-11T09:15:00.000Z',
      streakDays: 14,
      twoFactorEnabled: true,
      settings: structuredClone(DEFAULT_SETTINGS),
    },
    {
      id: leoId,
      username: 'leo.frames',
      displayName: 'Leo Vance',
      email: 'leo@vexra.app',
      passwordHash: null,
      avatarUrl: '',
      bannerUrl: '',
      bio: 'Street photographer shooting 35mm monochrome at night.',
      pronouns: 'he/him',
      status: 'online',
      customStatus: 'Editing Lisbon frames',
      role: 'member',
      isPremium: false,
      premiumTier: 'none',
      tokens: 420,
      badges: [],
      ownedItems: [],
      profileTheme: 'graphite',
      accentColor: '#7C5CFF',
      joinedAt: '2025-06-03T20:00:00.000Z',
      streakDays: 5,
      twoFactorEnabled: false,
      settings: structuredClone(DEFAULT_SETTINGS),
    },
  ];

  const servers: StoredServer[] = [
    {
      id: 'srv-vexra-hq',
      name: 'VEXRA Design Lab',
      acronym: 'VD',
      description: 'Official community for mobile craft, feedback, dark-mode critiques, and weekly drops.',
      category: 'Design',
      iconUrl: ASSETS.serverDesign,
      accentColor: '#7C5CFF',
      memberCount: 2840,
      onlineCount: 412,
      inviteCode: 'VEXRA-LAB',
      ownerId: sorenId,
      memberIds: [alexId, kaiId, sorenId, mayaId, ninaId],
      verified: true,
      unreadCount: 3,
      roles: [
        { id: 'role-founder', name: 'Core Team', color: '#A78BFA', position: 1 },
        { id: 'role-mod', name: 'Moderator', color: '#818CF8', position: 2 },
        { id: 'role-member', name: 'Member', color: '#9CA3AF', position: 3 },
      ],
      channels: [
        { id: 'ch-announcements', serverId: 'srv-vexra-hq', category: 'Overview', name: 'announcements', type: 'announcement', topic: 'Release updates, community spotlights, and mobile roadmap notes.', unreadCount: 1 },
        { id: 'ch-general', serverId: 'srv-vexra-hq', category: 'Overview', name: 'general', type: 'text', topic: 'Everyday conversations, check-ins, and quick thoughts.', unreadCount: 2 },
        { id: 'ch-showcase', serverId: 'srv-vexra-hq', category: 'Craft & Feedback', name: 'mobile-showcase', type: 'text', topic: 'Share iOS screens, prototypes, and dark-mode studies.', unreadCount: 0 },
        { id: 'ch-critique', serverId: 'srv-vexra-hq', category: 'Craft & Feedback', name: 'ui-critique', type: 'text', topic: 'Honest, focused feedback on typography, spacing, and flow.', unreadCount: 0 },
        { id: 'ch-audio-lounge', serverId: 'srv-vexra-hq', category: 'Live Rooms', name: 'Late Night Lounge', type: 'voice', topic: 'Open audio room for coworkers and builders.', unreadCount: 0, memberCount: 6 },
      ],
    },
    {
      id: 'srv-night-audio',
      name: 'Midnight Sessions',
      acronym: 'MS',
      description: 'Ambient producers, synth nerds, and listening parties every Friday night.',
      category: 'Music',
      accentColor: '#5B4BDB',
      memberCount: 940,
      onlineCount: 128,
      inviteCode: 'NIGHT-FM',
      ownerId: kaiId,
      memberIds: [alexId, kaiId, mayaId],
      verified: true,
      unreadCount: 1,
      roles: [
        { id: 'role-host', name: 'Host', color: '#C4B5FD', position: 1 },
        { id: 'role-member', name: 'Listener', color: '#9CA3AF', position: 2 },
      ],
      channels: [
        { id: 'ch-ms-lounge', serverId: 'srv-night-audio', category: 'Listening', name: 'lounge', type: 'text', topic: 'Drop what you are spinning tonight.', unreadCount: 1 },
        { id: 'ch-ms-stems', serverId: 'srv-night-audio', category: 'Production', name: 'work-in-progress', type: 'text', topic: 'Share demos and mix notes.', unreadCount: 0 },
        { id: 'ch-ms-stage', serverId: 'srv-night-audio', category: 'Listening', name: 'Listening Room', type: 'voice', topic: 'Synced track sessions.', unreadCount: 0, memberCount: 4 },
      ],
    },
    {
      id: 'srv-ship-club',
      name: 'Build & Ship',
      acronym: 'BS',
      description: 'Independent engineers and product designers shipping weekly releases.',
      category: 'Technology',
      accentColor: '#4F46E5',
      memberCount: 1520,
      onlineCount: 205,
      inviteCode: 'SHIP-2026',
      ownerId: sorenId,
      memberIds: [alexId, sorenId, ninaId],
      verified: false,
      unreadCount: 0,
      roles: [
        { id: 'role-builder', name: 'Maintainer', color: '#93C5FD', position: 1 },
        { id: 'role-member', name: 'Builder', color: '#9CA3AF', position: 2 },
      ],
      channels: [
        { id: 'ch-bs-changelog', serverId: 'srv-ship-club', category: 'Shipping', name: 'changelog', type: 'announcement', topic: 'Post what you shipped this week.', unreadCount: 0 },
        { id: 'ch-bs-stack', serverId: 'srv-ship-club', category: 'Engineering', name: 'frontend-stack', type: 'text', topic: 'React 19, TypeScript, Tailwind, and mobile performance.', unreadCount: 0 },
      ],
    },
    {
      id: 'srv-mono-photo',
      name: 'Monochrome Guild',
      acronym: 'MG',
      description: 'Dark-room analog shoots, Leica frames, and nocturnal city photography.',
      category: 'Photography',
      accentColor: '#6D28D9',
      memberCount: 680,
      onlineCount: 74,
      inviteCode: 'MONO-35',
      ownerId: leoId,
      memberIds: [leoId, mayaId],
      verified: true,
      unreadCount: 0,
      roles: [{ id: 'role-member', name: 'Photographer', color: '#9CA3AF', position: 1 }],
      channels: [
        { id: 'ch-mg-frames', serverId: 'srv-mono-photo', category: 'Gallery', name: 'daily-frames', type: 'text', topic: 'One crisp frame every day.', unreadCount: 0 },
      ],
    },
  ];

  const messages: StoredMessage[] = [
    {
      id: 'msg-1',
      targetType: 'channel',
      targetId: 'ch-announcements',
      authorId: sorenId,
      authorName: 'Soren Lind',
      authorUsername: 'soren.dev',
      authorAvatar: ASSETS.friendSoren,
      authorRole: 'founder',
      authorRoleColor: '#A78BFA',
      authorIsPremium: true,
      content: 'Welcome to the redesigned VEXRA Mobile experience. Bottom navigation, the server drawer, direct messages, and profile themes are all live with smooth iOS transitions.',
      createdAt: isoAgo(180),
      attachments: [],
      reactions: [
        { emoji: '🔥', userIds: [kaiId, mayaId, alexId] },
        { emoji: '💜', userIds: [kaiId, ninaId] },
      ],
    },
    {
      id: 'msg-2',
      targetType: 'channel',
      targetId: 'ch-general',
      authorId: kaiId,
      authorName: 'Kai Sato',
      authorUsername: 'kai.audio',
      authorAvatar: ASSETS.friendKai,
      authorRole: 'moderator',
      authorRoleColor: '#818CF8',
      authorIsPremium: true,
      content: 'Just tested the new obsidian dark theme on iPhone 15 Pro — the spacing around the bottom tab bar and channel drawer feels super native.',
      createdAt: isoAgo(42),
      attachments: [],
      reactions: [{ emoji: '👍', userIds: [sorenId, alexId] }],
    },
    {
      id: 'msg-3',
      targetType: 'channel',
      targetId: 'ch-general',
      authorId: mayaId,
      authorName: 'Maya Lin',
      authorUsername: 'maya.lin',
      authorAvatar: '',
      authorRole: 'member',
      authorRoleColor: '#9CA3AF',
      authorIsPremium: false,
      content: 'Agreed! Here is the lighting pass we explored for the VEXRA Plus crystal card in the Shop.',
      createdAt: isoAgo(18),
      attachments: [
        {
          id: 'att-1',
          name: 'obsidian-prism-pass.jpg',
          type: 'image',
          url: ASSETS.shopNitro,
          size: '1.8 MB',
        },
      ],
      reactions: [
        { emoji: '✨', userIds: [kaiId, sorenId] },
        { emoji: '💜', userIds: [alexId] },
      ],
    },
    {
      id: 'msg-4',
      targetType: 'channel',
      targetId: 'ch-general',
      authorId: sorenId,
      authorName: 'Soren Lind',
      authorUsername: 'soren.dev',
      authorAvatar: ASSETS.friendSoren,
      authorRole: 'founder',
      authorRoleColor: '#A78BFA',
      authorIsPremium: true,
      content: 'That refraction reads cleanly even on dimmed OLED brightness. Let us lock the violet glass finish for this week’s drop.',
      createdAt: isoAgo(7),
      attachments: [],
      reactions: [],
      replyTo: {
        authorName: 'Maya Lin',
        content: 'Here is the lighting pass we explored for the VEXRA Plus crystal card in the Shop.',
      },
    },
    {
      id: 'msg-5',
      targetType: 'channel',
      targetId: 'ch-showcase',
      authorId: alexId,
      authorName: 'Alex Mercer',
      authorUsername: 'alex.vex',
      authorAvatar: ASSETS.userAvatar,
      authorRole: 'member',
      authorRoleColor: '#9CA3AF',
      authorIsPremium: true,
      content: 'Shared an updated banner study for dark-mode profile cards. Feedback welcome on contrast levels.',
      createdAt: isoAgo(95),
      attachments: [
        {
          id: 'att-2',
          name: 'vexra-ribbon-banner.jpg',
          type: 'image',
          url: ASSETS.profileBanner,
          size: '2.1 MB',
        },
      ],
      reactions: [{ emoji: '🔥', userIds: [sorenId, kaiId] }],
    },
    {
      id: 'msg-6',
      targetType: 'channel',
      targetId: 'ch-ms-lounge',
      authorId: kaiId,
      authorName: 'Kai Sato',
      authorUsername: 'kai.audio',
      authorAvatar: ASSETS.friendKai,
      authorRole: 'moderator',
      authorRoleColor: '#C4B5FD',
      authorIsPremium: true,
      content: 'Friday listening session starts at 21:00 UTC. Drop ambient or synthwave tracks you want in the queue.',
      createdAt: isoAgo(65),
      attachments: [],
      reactions: [{ emoji: '🎧', userIds: [alexId, mayaId] }],
    },
    {
      id: 'msg-dm-1',
      targetType: 'dm',
      targetId: 'conv-alex-kai',
      authorId: kaiId,
      authorName: 'Kai Sato',
      authorUsername: 'kai.audio',
      authorAvatar: ASSETS.friendKai,
      authorRole: 'moderator',
      content: 'Hey Alex, I uploaded the new listening room cover. Let me know if the purple tint matches the redesign.',
      createdAt: isoAgo(26),
      attachments: [],
      reactions: [],
    },
    {
      id: 'msg-dm-2',
      targetType: 'dm',
      targetId: 'conv-alex-kai',
      authorId: alexId,
      authorName: 'Alex Mercer',
      authorUsername: 'alex.vex',
      authorAvatar: ASSETS.userAvatar,
      authorRole: 'member',
      content: 'Checking it right now from my phone — looks crisp against the deep charcoal header.',
      createdAt: isoAgo(19),
      attachments: [],
      reactions: [{ emoji: '🙌', userIds: [kaiId] }],
    },
    {
      id: 'msg-dm-3',
      targetType: 'dm',
      targetId: 'conv-alex-kai',
      authorId: kaiId,
      authorName: 'Kai Sato',
      authorUsername: 'kai.audio',
      authorAvatar: ASSETS.friendKai,
      authorRole: 'moderator',
      content: 'Awesome! Hop into the lounge whenever you finish polishing the profile card.',
      createdAt: isoAgo(4),
      attachments: [],
      reactions: [],
    },
    {
      id: 'msg-dm-4',
      targetType: 'dm',
      targetId: 'conv-alex-soren',
      authorId: sorenId,
      authorName: 'Soren Lind',
      authorUsername: 'soren.dev',
      authorAvatar: ASSETS.friendSoren,
      authorRole: 'admin',
      content: 'Stripe checkout route is wired to STRIPE_SECRET_KEY. When the key is unset, the Shop stays usable in labeled test mode.',
      createdAt: isoAgo(110),
      attachments: [],
      reactions: [{ emoji: '👍', userIds: [alexId] }],
    },
    {
      id: 'msg-dm-5',
      targetType: 'dm',
      targetId: 'conv-alex-maya',
      authorId: mayaId,
      authorName: 'Maya Lin',
      authorUsername: 'maya.lin',
      authorAvatar: '',
      authorRole: 'member',
      content: 'Did you get a chance to try the reduced-motion setting on iOS Safari?',
      createdAt: isoAgo(240),
      attachments: [],
      reactions: [],
    },
  ];

  const conversations: StoredConversation[] = [
    {
      id: 'conv-alex-kai',
      participantIds: [alexId, kaiId],
      lastMessage: 'Awesome! Hop into the lounge whenever you finish polishing the profile card.',
      lastMessageAt: isoAgo(4),
      lastMessageAuthorId: kaiId,
      unreadBy: { [alexId]: 1, [kaiId]: 0 },
      pinned: true,
    },
    {
      id: 'conv-alex-soren',
      participantIds: [alexId, sorenId],
      lastMessage: 'Stripe checkout route is wired to STRIPE_SECRET_KEY. When the key is unset, the Shop stays usable in labeled test mode.',
      lastMessageAt: isoAgo(110),
      lastMessageAuthorId: sorenId,
      unreadBy: { [alexId]: 0, [sorenId]: 0 },
    },
    {
      id: 'conv-alex-maya',
      participantIds: [alexId, mayaId],
      lastMessage: 'Did you get a chance to try the reduced-motion setting on iOS Safari?',
      lastMessageAt: isoAgo(240),
      lastMessageAuthorId: mayaId,
      unreadBy: { [alexId]: 0, [mayaId]: 0 },
    },
  ];

  const notifications: StoredNotification[] = [
    {
      id: 'ntf-1',
      userId: alexId,
      type: 'dm',
      title: 'Kai Sato sent a message',
      body: 'Awesome! Hop into the lounge whenever you finish polishing the profile card.',
      createdAt: isoAgo(4),
      read: false,
      actorAvatar: ASSETS.friendKai,
      targetPage: 'messages',
      targetId: 'conv-alex-kai',
    },
    {
      id: 'ntf-2',
      userId: alexId,
      type: 'mention',
      title: 'Mentioned in VEXRA Design Lab',
      body: 'Soren Lind shared a rollout update in #announcements.',
      createdAt: isoAgo(18),
      read: false,
      actorAvatar: ASSETS.friendSoren,
      targetPage: 'community',
      targetId: 'srv-vexra-hq',
    },
    {
      id: 'ntf-3',
      userId: alexId,
      type: 'friend',
      title: 'New friend request',
      body: 'Leo Vance (@leo.frames) wants to connect with you.',
      createdAt: isoAgo(52),
      read: false,
      targetPage: 'friends',
    },
    {
      id: 'ntf-4',
      userId: alexId,
      type: 'shop',
      title: 'Monthly token bonus added',
      body: '500 VEXRA Tokens were credited with your VEXRA Plus membership.',
      createdAt: isoAgo(1440),
      read: true,
      targetPage: 'shop',
    },
  ];

  const orders: StoredOrder[] = [
    {
      id: 'ord-1001',
      userId: alexId,
      productId: 'prod-vexra-plus',
      productName: 'VEXRA Plus',
      category: 'premium',
      paymentMethod: 'stripe_test',
      amountDisplay: '$9.99',
      status: 'completed',
      createdAt: isoAgo(1440 * 12),
    },
    {
      id: 'ord-1002',
      userId: alexId,
      productId: 'prod-theme-violet-glass',
      productName: 'Violet Glass Card',
      category: 'theme',
      paymentMethod: 'tokens',
      amountDisplay: '450 Tokens',
      status: 'completed',
      createdAt: isoAgo(1440 * 5),
    },
  ];

  const activities: StoredActivity[] = [
    {
      id: 'act-1',
      userId: alexId,
      title: 'Replied to Kai Sato in Direct Messages',
      meta: 'Messages',
      createdAt: isoAgo(19),
      targetPage: 'messages',
    },
    {
      id: 'act-2',
      userId: alexId,
      title: 'Shared banner study in #mobile-showcase',
      meta: 'VEXRA Design Lab',
      createdAt: isoAgo(95),
      targetPage: 'community',
    },
    {
      id: 'act-3',
      userId: alexId,
      title: 'Unlocked Violet Glass Card profile theme',
      meta: 'Shop · 450 Tokens',
      createdAt: isoAgo(1440 * 5),
      targetPage: 'profile',
    },
    {
      id: 'act-4',
      userId: alexId,
      title: 'Renewed VEXRA Plus membership',
      meta: 'Billing · +500 Tokens',
      createdAt: isoAgo(1440 * 12),
      targetPage: 'shop',
    },
  ];

  return {
    adminPasscodeHash: null,
    users,
    sessions: [],
    friendships: [
      [alexId, kaiId],
      [alexId, sorenId],
      [alexId, mayaId],
      [alexId, ninaId],
      [kaiId, sorenId],
    ],
    friendRequests: [
      {
        id: 'fr-1',
        fromUserId: leoId,
        toUserId: alexId,
        createdAt: isoAgo(52),
        status: 'pending',
      },
    ],
    servers,
    messages,
    conversations,
    notifications,
    orders,
    activities,
  };
}

function loadStore(): VexraStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as VexraStore;
      if (Array.isArray(parsed.users) && Array.isArray(parsed.servers)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read existing store, initializing fresh data:', err);
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(next: VexraStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

let store = loadStore();

function persist(): void {
  saveStore(store);
}

function getEffectiveAdminHash(): { mode: 'env' | 'claimed' | 'none' } {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
    return { mode: 'env' };
  }
  if (store.adminPasscodeHash) {
    return { mode: 'claimed' };
  }
  return { mode: 'none' };
}

function verifyAdminPasscode(passcode: string): boolean {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(process.env.ADMIN_PASSCODE.trim());
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  return verifySecret(passcode, store.adminPasscodeHash);
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authSession?: StoredSession;
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const hashed = hashToken(token);
  const session = store.sessions.find((s) => s.tokenHash === hashed);
  if (!session) {
    res.status(401).json({ error: 'Session expired or revoked' });
    return;
  }
  const user = store.users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found' });
    return;
  }
  session.lastActiveAt = new Date().toISOString();
  req.authUser = user;
  req.authSession = session;
  next();
}

function createSessionForUser(user: StoredUser, req: Request): string {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  const session: StoredSession = {
    id: `ses-${crypto.randomUUID().slice(0, 8)}`,
    tokenHash: hashToken(rawToken),
    userId: user.id,
    device: parseDeviceLabel(req.headers['user-agent']),
    location: 'Active Session',
    createdAt: now,
    lastActiveAt: now,
    adminVerified: false,
  };
  store.sessions.unshift(session);
  // Keep at most 12 sessions per user
  const userSessions = store.sessions.filter((s) => s.userId === user.id);
  if (userSessions.length > 12) {
    const dropIds = new Set(userSessions.slice(12).map((s) => s.id));
    store.sessions = store.sessions.filter((s) => !dropIds.has(s.id));
  }
  persist();
  return rawToken;
}

function userStats(userId: string) {
  const friendsCount = store.friendships.filter(([a, b]) => a === userId || b === userId).length;
  const serversCount = store.servers.filter((s) => s.memberIds.includes(userId)).length;
  const messagesCount = store.messages.filter((m) => m.authorId === userId).length;
  return { friendsCount, serversCount, messagesCount };
}

function areFriends(a: string, b: string): boolean {
  return store.friendships.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

function formatMessageForUser(msg: StoredMessage, currentUserId: string) {
  return {
    id: msg.id,
    targetType: msg.targetType,
    targetId: msg.targetId,
    authorId: msg.authorId,
    authorName: msg.authorName,
    authorUsername: msg.authorUsername,
    authorAvatar: msg.authorAvatar,
    authorRole: msg.authorRole,
    authorRoleColor: msg.authorRoleColor,
    authorIsPremium: msg.authorIsPremium,
    content: msg.content,
    createdAt: msg.createdAt,
    attachments: msg.attachments,
    reactions: msg.reactions.map((r) => ({
      emoji: r.emoji,
      count: r.userIds.length,
      reactedByMe: r.userIds.includes(currentUserId),
    })),
    replyTo: msg.replyTo,
  };
}

function recordActivity(userId: string, title: string, meta: string, targetPage: string): void {
  store.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    title,
    meta,
    createdAt: new Date().toISOString(),
    targetPage,
  });
  if (store.activities.length > 200) {
    store.activities = store.activities.slice(0, 200);
  }
}

function pushNotification(
  userId: string,
  payload: Omit<StoredNotification, 'id' | 'userId' | 'createdAt' | 'read'>
): void {
  store.notifications.unshift({
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    createdAt: new Date().toISOString(),
    read: false,
    ...payload,
  });
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    });
  });

  // ---- Authentication ----
  app.post('/api/auth/demo', (req, res) => {
    const demoUser = store.users.find((u) => u.id === 'usr-alex') || store.users[0];
    if (!demoUser) {
      res.status(404).json({ error: 'Demo profile unavailable' });
      return;
    }
    const token = createSessionForUser(demoUser, req);
    res.json({
      token,
      user: sanitizeUser(demoUser, userStats(demoUser.id)),
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '') : '';
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 40) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (username.length < 3 || username.length > 24) {
      res.status(400).json({ error: 'Username must be 3–24 characters (letters, numbers, dot, underscore).' });
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (store.users.some((u) => u.username === username)) {
      res.status(409).json({ error: 'That username is already taken.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      username,
      displayName: displayName || username,
      email,
      passwordHash: hashSecret(password),
      avatarUrl: '',
      bannerUrl: ASSETS.profileBanner,
      bio: 'New on VEXRA.',
      pronouns: '',
      status: 'online',
      customStatus: '',
      role: 'member',
      isPremium: false,
      premiumTier: 'none',
      tokens: 250,
      badges: [
        { id: 'badge-welcome', label: 'New Member', description: 'Welcome to VEXRA.', accent: '#7C5CFF' },
        { id: 'badge-community', label: 'Early Wave', description: 'Joined VEXRA communities.', accent: '#A78BFA' },
      ],
      ownedItems: [],
      profileTheme: 'obsidian',
      accentColor: '#7C5CFF',
      joinedAt: new Date().toISOString(),
      serverProfiles: {},
      streakDays: 1,
      twoFactorEnabled: false,
      settings: structuredClone(DEFAULT_SETTINGS),
    };
    store.users.push(newUser);
    // Join default design server so the user lands in an active community
    const defaultServer = store.servers.find((s) => s.id === 'srv-vexra-hq');
    if (defaultServer && !defaultServer.memberIds.includes(newUser.id)) {
      defaultServer.memberIds.push(newUser.id);
      defaultServer.memberCount += 1;
    }
    pushNotification(newUser.id, {
      type: 'system',
      title: 'Welcome to VEXRA',
      body: 'Your account starts with 250 VEXRA Tokens to customize your profile.',
      targetPage: 'shop',
    });
    recordActivity(newUser.id, 'Created VEXRA account', 'Welcome bonus · +250 Tokens', 'profile');

    const token = createSessionForUser(newUser, req);
    res.status(201).json({
      token,
      user: sanitizeUser(newUser, userStats(newUser.id)),
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = store.users.find((u) => u.email === email || u.username === email);
    if (!user || !verifySecret(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }
    if (user.disabled) {
      user.disabled = false;
      persist();
    }
    const token = createSessionForUser(user, req);
    res.json({
      token,
      user: sanitizeUser(user, userStats(user.id)),
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    store.sessions = store.sessions.filter((s) => s.id !== req.authSession!.id);
    persist();
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    res.json({
      user: sanitizeUser(user, userStats(user.id)),
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    });
  });

  // ---- Dashboard ----
  app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const friendIds = store.friendships
      .filter(([a, b]) => a === user.id || b === user.id)
      .map(([a, b]) => (a === user.id ? b : a));
    const friends = store.users.filter((u) => friendIds.includes(u.id));
    const friendsOnline = friends.filter((f) => f.status !== 'offline').length;
    const joinedServers = store.servers.filter((s) => s.memberIds.includes(user.id));
    const unreadMessages = store.conversations
      .filter((c) => c.participantIds.includes(user.id))
      .reduce((sum, c) => sum + (c.unreadBy[user.id] || 0), 0);
    const unreadNotifications = store.notifications.filter((n) => n.userId === user.id && !n.read).length;

    const recentConversations = store.conversations
      .filter((c) => c.participantIds.includes(user.id))
      .map((c) => {
        const otherId = c.participantIds.find((id) => id !== user.id) || user.id;
        const other = store.users.find((u) => u.id === otherId);
        if (!other) return null;
        return {
          id: c.id,
          participant: toPublicUser(other),
          lastMessage: c.lastMessage,
          lastMessageAt: c.lastMessageAt,
          lastMessageAuthorId: c.lastMessageAuthorId,
          unreadCount: c.unreadBy[user.id] || 0,
          pinned: c.pinned,
        };
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b!.lastMessageAt).getTime() - new Date(a!.lastMessageAt).getTime())
      .slice(0, 4);

    res.json({
      user: sanitizeUser(user, userStats(user.id)),
      stats: {
        friendsOnline,
        friendsTotal: friends.length,
        serversJoined: joinedServers.length,
        unreadMessages,
        unreadNotifications,
      },
      recentActivity: store.activities.filter((a) => a.userId === user.id).slice(0, 6),
      quickServers: joinedServers.slice(0, 6).map((s) => ({
        id: s.id,
        name: s.name,
        acronym: s.acronym,
        iconUrl: s.iconUrl,
        accentColor: s.accentColor,
        unreadCount: s.unreadCount,
        onlineCount: s.onlineCount,
      })),
      recentConversations,
    });
  });

  // ---- Profile & Settings ----
  app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const body = req.body || {};

    if (typeof body.displayName === 'string' && body.displayName.trim().length > 0) {
      user.displayName = body.displayName.trim().slice(0, 40);
    }
    if (typeof body.bio === 'string') {
      user.bio = body.bio.trim().slice(0, 300);
    }
    if (typeof body.pronouns === 'string') {
      user.pronouns = body.pronouns.trim().slice(0, 32);
    }
    if (typeof body.customStatus === 'string') {
      user.customStatus = body.customStatus.trim().slice(0, 60);
    }
    if (typeof body.statusEmoji === 'string') {
      user.statusEmoji = body.statusEmoji.trim().slice(0, 8);
    }
    if (['online', 'idle', 'dnd', 'offline'].includes(body.status)) {
      user.status = body.status;
    }
    if (['obsidian', 'violet-glass', 'graphite', 'minimal'].includes(body.profileTheme)) {
      const requested: ProfileCardStyle = body.profileTheme;
      const unlocked =
        requested === 'obsidian' ||
        requested === 'minimal' ||
        user.isPremium ||
        (requested === 'violet-glass' && user.ownedItems.includes('prod-theme-violet-glass')) ||
        (requested === 'graphite' && user.ownedItems.includes('prod-theme-graphite'));
      if (!unlocked) {
        res.status(403).json({ error: 'Unlock this profile theme in the Shop or with VEXRA Plus.' });
        return;
      }
      user.profileTheme = requested;
    }
    if (typeof body.accentColor === 'string' && HEX_COLOR_RE.test(body.accentColor)) {
      user.accentColor = body.accentColor.toUpperCase();
    }
    if (body.displayNameStyle !== undefined) {
      const cleanStyle = sanitizeDisplayNameStyle(body.displayNameStyle);
      if (cleanStyle) user.displayNameStyle = cleanStyle;
    }
    if (typeof body.themePrimary === 'string' && HEX_COLOR_RE.test(body.themePrimary)) {
      user.themePrimary = body.themePrimary.toUpperCase();
    }
    if (typeof body.themeAccent === 'string' && HEX_COLOR_RE.test(body.themeAccent)) {
      user.themeAccent = body.themeAccent.toUpperCase();
      user.accentColor = body.themeAccent.toUpperCase();
    }
    if (typeof body.avatarDecoration === 'string' && VALID_DECORATIONS.has(body.avatarDecoration)) {
      user.avatarDecoration = body.avatarDecoration as StoredUser['avatarDecoration'];
    }
    if (typeof body.profileEffect === 'string' && VALID_PROFILE_EFFECTS.has(body.profileEffect)) {
      user.profileEffect = body.profileEffect as StoredUser['profileEffect'];
    }
    if (typeof body.profileFrame === 'string' && VALID_FRAMES.has(body.profileFrame)) {
      user.profileFrame = body.profileFrame as StoredUser['profileFrame'];
    }
    if (typeof body.nameplate === 'string' && VALID_NAMEPLATES.has(body.nameplate)) {
      user.nameplate = body.nameplate as StoredUser['nameplate'];
    }
    if (body.serverTag !== undefined) {
      const cleanTag = sanitizeServerTag(body.serverTag);
      if (cleanTag !== undefined) user.serverTag = cleanTag;
    }
    if (typeof body.showLegacyBadge === 'boolean') {
      user.showLegacyBadge = body.showLegacyBadge;
    }
    if (typeof body.privateNote === 'string') {
      user.privateNote = body.privateNote.slice(0, 500);
    }
    if (Array.isArray(body.wishlist)) {
      const validIds = new Set(SHOP_CATALOG.map((p) => p.id));
      user.wishlist = Array.from(
        new Set<string>(body.wishlist.filter((id: unknown): id is string => typeof id === 'string' && validIds.has(id)))
      ).slice(0, 50);
    }
    if (typeof body.avatarUrl === 'string') {
      if (!isValidUrlOrEmpty(body.avatarUrl)) {
        res.status(400).json({ error: 'Avatar must be a valid image URL or PNG/JPG/GIF upload under 2MB.' });
        return;
      }
      user.avatarUrl = body.avatarUrl.trim();
    }
    if (typeof body.bannerUrl === 'string') {
      if (!isValidUrlOrEmpty(body.bannerUrl)) {
        res.status(400).json({ error: 'Banner must be a valid image URL or PNG/JPG/GIF upload under 2MB.' });
        return;
      }
      user.bannerUrl = body.bannerUrl.trim();
    }
    if (typeof body.twoFactorEnabled === 'boolean') {
      user.twoFactorEnabled = body.twoFactorEnabled;
    }

    // Keep cached author info aligned inside messages
    store.messages.forEach((m) => {
      if (m.authorId === user.id && m.targetType === 'dm') {
        m.authorName = user.displayName;
        m.authorAvatar = user.avatarUrl;
        m.authorIsPremium = user.isPremium;
      } else if (m.authorId === user.id && m.targetType === 'channel') {
        const srv = store.servers.find((s) => s.channels.some((c) => c.id === m.targetId));
        const override = srv ? user.serverProfiles?.[srv.id] : undefined;
        m.authorName = override?.nickname || user.displayName;
        m.authorAvatar = override?.avatarUrl || user.avatarUrl;
        m.authorIsPremium = user.isPremium;
      }
    });

    recordActivity(user.id, 'Updated profile customization', 'Profile', 'profile');
    persist();
    res.json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  // ---- Account Settings ----
  app.patch('/api/account/username', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const raw = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const normalized = raw.toLowerCase();
    if (!/^[a-zA-Z0-9_.]{2,32}$/.test(raw)) {
      res.status(400).json({ error: 'Please only use 2–32 numbers, letters, underscores _, or periods.' });
      return;
    }
    if (store.users.some((u) => u.id !== user.id && u.username.toLowerCase() === normalized)) {
      res.status(409).json({ error: 'That username is already taken.' });
      return;
    }
    user.username = normalized;
    store.messages.forEach((m) => {
      if (m.authorId === user.id) {
        m.authorUsername = user.username;
      }
    });
    recordActivity(user.id, 'Updated account username', `@${user.username}`, 'settings');
    persist();
    res.json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  app.patch('/api/account/phone', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const raw = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    if (!raw) {
      user.phone = '';
      persist();
      res.json({ user: sanitizeUser(user, userStats(user.id)) });
      return;
    }
    const cleaned = raw.replace(/[\s()-]/g, '');
    if (!/^\+?[0-9]{7,15}$/.test(cleaned)) {
      res.status(400).json({ error: 'Enter a valid phone number (7–15 digits, optional leading +).' });
      return;
    }
    user.phone = cleaned;
    recordActivity(user.id, 'Updated phone number', 'Account Security', 'settings');
    persist();
    res.json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  app.patch('/api/account/password', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword.length > 128) {
      res.status(400).json({ error: 'New password is too long.' });
      return;
    }
    if (user.passwordHash) {
      if (!currentPassword || !verifySecret(currentPassword, user.passwordHash)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
    }
    user.passwordHash = hashSecret(newPassword);
    recordActivity(user.id, 'Changed account password', 'Account Security', 'settings');
    persist();
    res.json({ ok: true, user: sanitizeUser(user, userStats(user.id)) });
  });

  app.patch('/api/account/security', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (typeof req.body?.smsBackupEnabled === 'boolean') {
      user.smsBackupEnabled = req.body.smsBackupEnabled;
    }
    if (typeof req.body?.twoFactorEnabled === 'boolean') {
      user.twoFactorEnabled = req.body.twoFactorEnabled;
    }
    persist();
    res.json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  app.post('/api/account/security-keys', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const label = typeof req.body?.label === 'string' ? req.body.label.trim().slice(0, 48) : '';
    if (!label) {
      res.status(400).json({ error: 'Enter a name for this security key or passkey.' });
      return;
    }
    if (!Array.isArray(user.securityKeys)) user.securityKeys = [];
    if (user.securityKeys.length >= 10) {
      res.status(400).json({ error: 'You can add up to 10 security keys.' });
      return;
    }
    user.securityKeys.push({
      id: `key-${crypto.randomUUID().slice(0, 8)}`,
      label,
      addedAt: new Date().toISOString(),
    });
    recordActivity(user.id, 'Added a security key label', label, 'settings');
    persist();
    res.status(201).json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  app.delete('/api/account/security-keys/:keyId', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const keyId = String(req.params.keyId || '');
    if (!Array.isArray(user.securityKeys)) user.securityKeys = [];
    user.securityKeys = user.securityKeys.filter((k) => k.id !== keyId);
    persist();
    res.json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  app.post('/api/account/backup-codes', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const codes: string[] = [];
    const hashes: string[] = [];
    for (let i = 0; i < 8; i += 1) {
      const partA = crypto.randomBytes(2).toString('hex');
      const partB = crypto.randomBytes(2).toString('hex');
      const code = `${partA}-${partB}`;
      codes.push(code);
      hashes.push(hashToken(code));
    }
    user.backupCodeHashes = hashes;
    recordActivity(user.id, 'Generated backup recovery codes', '8 single-use codes', 'settings');
    persist();
    res.json({ codes, user: sanitizeUser(user, userStats(user.id)) });
  });

  app.post('/api/account/disable', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.isDemo || user.id === 'usr-alex') {
      res.status(400).json({ error: 'The built-in demo account cannot be disabled. Create a personal account to test this.' });
      return;
    }
    user.disabled = true;
    user.status = 'offline';
    store.sessions = store.sessions.filter((s) => s.userId !== user.id);
    persist();
    res.json({ ok: true });
  });

  app.delete('/api/account', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.isDemo || user.id === 'usr-alex') {
      res.status(400).json({ error: 'The built-in demo account cannot be deleted. Create a personal account to test this.' });
      return;
    }
    const uid = user.id;
    store.sessions = store.sessions.filter((s) => s.userId !== uid);
    store.friendships = store.friendships.filter(([a, b]) => a !== uid && b !== uid);
    store.friendRequests = store.friendRequests.filter((r) => r.fromUserId !== uid && r.toUserId !== uid);
    store.servers.forEach((s) => {
      if (s.memberIds.includes(uid)) {
        s.memberIds = s.memberIds.filter((id) => id !== uid);
        s.memberCount = Math.max(0, s.memberCount - 1);
      }
    });
    store.notifications = store.notifications.filter((n) => n.userId !== uid);
    store.activities = store.activities.filter((a) => a.userId !== uid);
    store.users = store.users.filter((u) => u.id !== uid);
    persist();
    res.json({ ok: true });
  });

  app.patch('/api/profile/servers/:serverId', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const server = store.servers.find((s) => s.id === req.params.serverId);
    if (!server) {
      res.status(404).json({ error: 'Server not found' });
      return;
    }
    if (!server.memberIds.includes(user.id)) {
      res.status(403).json({ error: 'Join this server to customize your server profile.' });
      return;
    }
    const body = req.body || {};
    if (!user.serverProfiles) user.serverProfiles = {};
    const existing = user.serverProfiles[server.id] || {};
    const next = { ...existing };

    if (typeof body.nickname === 'string') next.nickname = body.nickname.trim().slice(0, 40);
    if (typeof body.bio === 'string') next.bio = body.bio.trim().slice(0, 300);
    if (typeof body.pronouns === 'string') next.pronouns = body.pronouns.trim().slice(0, 32);
    if (body.displayNameStyle !== undefined) {
      next.displayNameStyle = body.displayNameStyle === null ? null : sanitizeDisplayNameStyle(body.displayNameStyle);
    }
    if (body.themePrimary !== undefined) {
      next.themePrimary =
        body.themePrimary === null
          ? null
          : typeof body.themePrimary === 'string' && HEX_COLOR_RE.test(body.themePrimary)
            ? body.themePrimary.toUpperCase()
            : existing.themePrimary ?? null;
    }
    if (body.themeAccent !== undefined) {
      next.themeAccent =
        body.themeAccent === null
          ? null
          : typeof body.themeAccent === 'string' && HEX_COLOR_RE.test(body.themeAccent)
            ? body.themeAccent.toUpperCase()
            : existing.themeAccent ?? null;
    }
    if (body.avatarDecoration !== undefined) {
      next.avatarDecoration =
        body.avatarDecoration === null
          ? null
          : typeof body.avatarDecoration === 'string' && VALID_DECORATIONS.has(body.avatarDecoration)
            ? (body.avatarDecoration as StoredUser['avatarDecoration'])
            : existing.avatarDecoration ?? null;
    }
    if (body.profileEffect !== undefined) {
      next.profileEffect =
        body.profileEffect === null
          ? null
          : typeof body.profileEffect === 'string' && VALID_PROFILE_EFFECTS.has(body.profileEffect)
            ? (body.profileEffect as StoredUser['profileEffect'])
            : existing.profileEffect ?? null;
    }
    if (body.profileFrame !== undefined) {
      next.profileFrame =
        body.profileFrame === null
          ? null
          : typeof body.profileFrame === 'string' && VALID_FRAMES.has(body.profileFrame)
            ? (body.profileFrame as StoredUser['profileFrame'])
            : existing.profileFrame ?? null;
    }
    if (body.nameplate !== undefined) {
      next.nameplate =
        body.nameplate === null
          ? null
          : typeof body.nameplate === 'string' && VALID_NAMEPLATES.has(body.nameplate)
            ? (body.nameplate as StoredUser['nameplate'])
            : existing.nameplate ?? null;
    }
    if (typeof body.avatarUrl === 'string') {
      if (!isValidUrlOrEmpty(body.avatarUrl)) {
        res.status(400).json({ error: 'Server avatar must be a valid image URL or PNG/JPG/GIF upload under 2MB.' });
        return;
      }
      next.avatarUrl = body.avatarUrl.trim();
    }
    if (typeof body.bannerUrl === 'string') {
      if (!isValidUrlOrEmpty(body.bannerUrl)) {
        res.status(400).json({ error: 'Server banner must be a valid image URL or PNG/JPG/GIF upload under 2MB.' });
        return;
      }
      next.bannerUrl = body.bannerUrl.trim();
    }

    user.serverProfiles[server.id] = next;

    // Reflect updated server nickname/avatar in that server's channel messages
    const channelIds = new Set(server.channels.map((c) => c.id));
    store.messages.forEach((m) => {
      if (m.authorId === user.id && m.targetType === 'channel' && channelIds.has(m.targetId)) {
        m.authorName = next.nickname || user.displayName;
        m.authorAvatar = next.avatarUrl || user.avatarUrl;
      }
    });

    recordActivity(user.id, `Updated server profile in ${server.name}`, 'Server Profile', 'profile');
    persist();
    res.json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  app.delete('/api/profile/servers/:serverId', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const server = store.servers.find((s) => s.id === req.params.serverId);
    if (user.serverProfiles && req.params.serverId in user.serverProfiles) {
      delete user.serverProfiles[req.params.serverId];
    }
    if (server) {
      const channelIds = new Set(server.channels.map((c) => c.id));
      store.messages.forEach((m) => {
        if (m.authorId === user.id && m.targetType === 'channel' && channelIds.has(m.targetId)) {
          m.authorName = user.displayName;
          m.authorAvatar = user.avatarUrl;
        }
      });
    }
    persist();
    res.json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  app.patch('/api/settings', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const body = req.body || {};
    if (['obsidian', 'midnight', 'light'].includes(body.theme)) {
      user.settings.theme = body.theme;
    }
    if (typeof body.compactMode === 'boolean') {
      user.settings.compactMode = body.compactMode;
    }
    if (typeof body.reducedMotion === 'boolean') {
      user.settings.reducedMotion = body.reducedMotion;
    }
    if (body.privacy && typeof body.privacy === 'object') {
      if (['everyone', 'friends', 'none'].includes(body.privacy.allowDMsFrom)) {
        user.settings.privacy.allowDMsFrom = body.privacy.allowDMsFrom;
      }
      for (const key of ['showOnlineStatus', 'allowFriendRequests', 'readReceipts'] as const) {
        if (typeof body.privacy[key] === 'boolean') {
          user.settings.privacy[key] = body.privacy[key];
        }
      }
    }
    if (body.notifications && typeof body.notifications === 'object') {
      for (const key of [
        'directMessages',
        'mentions',
        'serverAnnouncements',
        'friendRequests',
        'shopUpdates',
        'soundEffects',
      ] as const) {
        if (typeof body.notifications[key] === 'boolean') {
          user.settings.notifications[key] = body.notifications[key];
        }
      }
    }
    if (body.security && typeof body.security === 'object') {
      if (typeof body.security.loginAlerts === 'boolean') {
        user.settings.security.loginAlerts = body.security.loginAlerts;
      }
      if (typeof body.security.sessionTimeoutDays === 'number') {
        user.settings.security.sessionTimeoutDays = Math.min(90, Math.max(1, Math.round(body.security.sessionTimeoutDays)));
      }
    }
    if (body.contentSocial && typeof body.contentSocial === 'object') {
      const cs = (user.settings.contentSocial = {
        ...DEFAULT_SETTINGS.contentSocial!,
        ...(user.settings.contentSocial || {}),
        sensitiveMedia: {
          ...DEFAULT_SETTINGS.contentSocial!.sensitiveMedia,
          ...(user.settings.contentSocial?.sensitiveMedia || {}),
        },
      });
      const incoming = body.contentSocial;
      if (['all', 'non-friends', 'none'].includes(incoming.dmSpamFilter)) {
        cs.dmSpamFilter = incoming.dmSpamFilter;
      }
      if (incoming.sensitiveMedia && typeof incoming.sensitiveMedia === 'object') {
        for (const k of ['dmsFromFriends', 'dmsFromOthers', 'serverChannels'] as const) {
          if (['show', 'blur', 'block'].includes(incoming.sensitiveMedia[k])) {
            cs.sensitiveMedia[k] = incoming.sensitiveMedia[k];
          }
        }
      }
      for (const k of [
        'shareMyActivity',
        'shareWhenOnline',
        'serverDefaultDMs',
        'serverMessageRequests',
        'friendRequestsEveryone',
        'friendRequestsFriendsOfFriends',
        'friendRequestsServerMembers',
        'previewFriendRequestNotes',
        'syncContacts',
        'discoverByPhone',
        'discoverByEmail',
        'iosConversationSuggestions',
      ] as const) {
        if (typeof incoming[k] === 'boolean') {
          cs[k] = incoming[k];
        }
      }
      if (typeof incoming.discoveryName === 'string') {
        cs.discoveryName = incoming.discoveryName.trim().slice(0, 40);
      }
      if (typeof incoming.serverDefaultDMs === 'boolean') {
        user.settings.privacy.allowDMsFrom = incoming.serverDefaultDMs ? 'everyone' : 'friends';
      }
      if (typeof incoming.friendRequestsEveryone === 'boolean') {
        user.settings.privacy.allowFriendRequests = incoming.friendRequestsEveryone;
      }
    }
    persist();
    res.json({ user: sanitizeUser(user, userStats(user.id)) });
  });

  app.get('/api/social/restricted', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const cs = user.settings.contentSocial;
    const blockedIds = Array.isArray(cs?.blockedUserIds) ? cs!.blockedUserIds : [];
    const ignoredIds = Array.isArray(cs?.ignoredUserIds) ? cs!.ignoredUserIds : [];
    res.json({
      blocked: store.users.filter((u) => blockedIds.includes(u.id)).map(toPublicUser),
      ignored: store.users.filter((u) => ignoredIds.includes(u.id)).map(toPublicUser),
    });
  });

  app.patch('/api/social/restricted', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const targetId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const list = req.body?.list;
    const action = req.body?.action;
    if (!targetId || targetId === user.id || !['blocked', 'ignored'].includes(list) || !['add', 'remove'].includes(action)) {
      res.status(400).json({ error: 'Invalid request.' });
      return;
    }
    if (action === 'add' && !store.users.some((u) => u.id === targetId)) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const cs = (user.settings.contentSocial = {
      ...DEFAULT_SETTINGS.contentSocial!,
      ...(user.settings.contentSocial || {}),
      sensitiveMedia: {
        ...DEFAULT_SETTINGS.contentSocial!.sensitiveMedia,
        ...(user.settings.contentSocial?.sensitiveMedia || {}),
      },
      blockedUserIds: Array.isArray(user.settings.contentSocial?.blockedUserIds)
        ? [...user.settings.contentSocial!.blockedUserIds]
        : [],
      ignoredUserIds: Array.isArray(user.settings.contentSocial?.ignoredUserIds)
        ? [...user.settings.contentSocial!.ignoredUserIds]
        : [],
    });
    const arrKey = list === 'blocked' ? 'blockedUserIds' : 'ignoredUserIds';
    if (action === 'add') {
      if (!cs[arrKey].includes(targetId)) cs[arrKey].push(targetId);
    } else {
      cs[arrKey] = cs[arrKey].filter((id) => id !== targetId);
    }
    persist();
    res.json({
      blocked: store.users.filter((u) => cs.blockedUserIds.includes(u.id)).map(toPublicUser),
      ignored: store.users.filter((u) => cs.ignoredUserIds.includes(u.id)).map(toPublicUser),
      user: sanitizeUser(user, userStats(user.id)),
    });
  });

  app.get('/api/sessions', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const list = store.sessions
      .filter((s) => s.userId === user.id)
      .map((s) => ({
        id: s.id,
        device: s.device,
        location: s.location,
        createdAt: s.createdAt,
        lastActiveAt: s.lastActiveAt,
        current: s.id === req.authSession!.id,
      }));
    res.json({ sessions: list });
  });

  app.delete('/api/sessions/:id', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const target = store.sessions.find((s) => s.id === req.params.id && s.userId === user.id);
    if (!target) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    store.sessions = store.sessions.filter((s) => s.id !== target.id);
    persist();
    res.json({ ok: true, revokedCurrent: target.id === req.authSession!.id });
  });

  // ---- Servers & Community ----
  app.get('/api/servers', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const servers = store.servers.map((s) => ({
      id: s.id,
      name: s.name,
      acronym: s.acronym,
      description: s.description,
      category: s.category,
      iconUrl: s.iconUrl,
      accentColor: s.accentColor,
      memberCount: s.memberCount,
      onlineCount: s.onlineCount,
      inviteCode: s.inviteCode,
      ownerId: s.ownerId,
      joined: s.memberIds.includes(userId),
      verified: s.verified,
      unreadCount: s.memberIds.includes(userId) ? s.unreadCount : 0,
      channels: s.channels,
      roles: s.roles,
    }));
    res.json({ servers });
  });

  app.post('/api/servers', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 40) : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 160) : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 24) : 'Community';
    const accentColor = typeof req.body?.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.accentColor)
      ? req.body.accentColor
      : '#7C5CFF';

    if (name.length < 2) {
      res.status(400).json({ error: 'Server name must be at least 2 characters.' });
      return;
    }

    const serverId = `srv-${crypto.randomUUID().slice(0, 8)}`;
    const acronym = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w: string) => w[0]?.toUpperCase() || '')
      .join('') || 'VX';
    const inviteCode = `${acronym}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const newServer: StoredServer = {
      id: serverId,
      name,
      acronym,
      description: description || `Community space created by ${user.displayName}.`,
      category,
      accentColor,
      memberCount: 1,
      onlineCount: 1,
      inviteCode,
      ownerId: user.id,
      memberIds: [user.id],
      verified: false,
      unreadCount: 0,
      roles: [
        { id: 'role-owner', name: 'Owner', color: '#A78BFA', position: 1 },
        { id: 'role-member', name: 'Member', color: '#9CA3AF', position: 2 },
      ],
      channels: [
        { id: `ch-${crypto.randomUUID().slice(0, 6)}`, serverId, category: 'General', name: 'welcome', type: 'announcement', topic: `Welcome to ${name}.`, unreadCount: 0 },
        { id: `ch-${crypto.randomUUID().slice(0, 6)}`, serverId, category: 'General', name: 'general', type: 'text', topic: 'Start the conversation.', unreadCount: 0 },
      ],
    };

    store.servers.push(newServer);
    store.messages.push({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      targetType: 'channel',
      targetId: newServer.channels[1].id,
      authorId: user.id,
      authorName: user.displayName,
      authorUsername: user.username,
      authorAvatar: user.avatarUrl,
      authorRole: 'founder',
      authorRoleColor: '#A78BFA',
      authorIsPremium: user.isPremium,
      content: `Created ${name}. Share invite code ${inviteCode} to bring members in.`,
      createdAt: new Date().toISOString(),
      attachments: [],
      reactions: [],
    });

    recordActivity(user.id, `Created server ${name}`, 'Community', 'community');
    persist();
    res.status(201).json({ server: { ...newServer, joined: true } });
  });

  app.post('/api/servers/join-by-code', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const code = typeof req.body?.inviteCode === 'string' ? req.body.inviteCode.trim().toUpperCase() : '';
    const server = store.servers.find((s) => s.inviteCode.toUpperCase() === code);
    if (!server) {
      res.status(404).json({ error: 'No server found for that invite code.' });
      return;
    }
    if (!server.memberIds.includes(user.id)) {
      server.memberIds.push(user.id);
      server.memberCount += 1;
      server.onlineCount += 1;
      recordActivity(user.id, `Joined ${server.name}`, 'Invite code', 'community');
      persist();
    }
    res.json({ server: { ...server, joined: true } });
  });

  app.post('/api/servers/:serverId/join', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const server = store.servers.find((s) => s.id === req.params.serverId);
    if (!server) {
      res.status(404).json({ error: 'Server not found' });
      return;
    }
    if (!server.memberIds.includes(user.id)) {
      server.memberIds.push(user.id);
      server.memberCount += 1;
      server.onlineCount += 1;
      recordActivity(user.id, `Joined ${server.name}`, 'Community Discovery', 'community');
      persist();
    }
    res.json({ server: { ...server, joined: true } });
  });

  app.patch('/api/servers/:serverId', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const server = store.servers.find((s) => s.id === req.params.serverId);
    if (!server) {
      res.status(404).json({ error: 'Server not found' });
      return;
    }
    if (server.ownerId !== user.id && user.role !== 'admin') {
      // Allow members in demo server only to regenerate invite code? No, keep strict ownership!
      res.status(403).json({ error: 'Only the server owner can update server settings.' });
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
      server.name = req.body.name.trim().slice(0, 40);
    }
    if (typeof req.body?.description === 'string') {
      server.description = req.body.description.trim().slice(0, 160);
    }
    if (req.body?.regenerateInvite === true) {
      server.inviteCode = `${server.acronym}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    }
    persist();
    res.json({ server: { ...server, joined: server.memberIds.includes(user.id) } });
  });

  app.post('/api/servers/:serverId/channels', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const server = store.servers.find((s) => s.id === req.params.serverId);
    if (!server) {
      res.status(404).json({ error: 'Server not found' });
      return;
    }
    if (!server.memberIds.includes(user.id)) {
      res.status(403).json({ error: 'Join this server to create channels.' });
      return;
    }
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const type: 'text' | 'announcement' | 'voice' = ['text', 'announcement', 'voice'].includes(req.body?.type) ? req.body.type : 'text';
    const name = type === 'voice'
      ? rawName.slice(0, 32)
      : rawName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 32);
    if (name.length < 2) {
      res.status(400).json({ error: 'Channel name must be at least 2 characters.' });
      return;
    }
    const category = typeof req.body?.category === 'string' && req.body.category.trim() ? req.body.category.trim().slice(0, 24) : 'Channels';
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim().slice(0, 120) : '';
    const channel: StoredChannel = {
      id: `ch-${crypto.randomUUID().slice(0, 6)}`,
      serverId: server.id,
      category,
      name,
      type,
      topic,
      unreadCount: 0,
      ...(type === 'voice' ? { memberCount: 0 } : {}),
    };
    server.channels.push(channel);
    persist();
    res.status(201).json({ channel });
  });

  app.get('/api/servers/:serverId/members', requireAuth, (req: AuthedRequest, res) => {
    const server = store.servers.find((s) => s.id === req.params.serverId);
    if (!server) {
      res.status(404).json({ error: 'Server not found' });
      return;
    }
    const members = store.users
      .filter((u) => server.memberIds.includes(u.id))
      .map((u) => {
        const override = u.serverProfiles?.[server.id];
        return {
          ...toPublicUser(u),
          displayName: override?.nickname || u.displayName,
          avatarUrl: override?.avatarUrl || u.avatarUrl,
          bannerUrl: override?.bannerUrl || u.bannerUrl,
          bio: override?.bio || u.bio,
          pronouns: override?.pronouns || u.pronouns,
          displayNameStyle: override?.displayNameStyle || u.displayNameStyle || { font: 'default', effect: 'solid', color: '#FFFFFF' },
          themePrimary: override?.themePrimary || u.themePrimary || '#08080B',
          themeAccent: override?.themeAccent || u.themeAccent || u.accentColor || '#7C5CFF',
          avatarDecoration: override?.avatarDecoration || u.avatarDecoration || 'none',
          profileEffect: override?.profileEffect || u.profileEffect || 'none',
          profileFrame: override?.profileFrame || u.profileFrame || 'none',
          nameplate: override?.nameplate || u.nameplate || 'none',
          serverRole:
            server.ownerId === u.id
              ? { name: 'Core Team', color: '#A78BFA' }
              : u.role === 'moderator'
                ? { name: 'Moderator', color: '#818CF8' }
                : { name: 'Member', color: '#9CA3AF' },
        };
      });
    res.json({ members });
  });

  app.get('/api/servers/:serverId/channels/:channelId/messages', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const server = store.servers.find((s) => s.id === req.params.serverId);
    const channel = server?.channels.find((c) => c.id === req.params.channelId);
    if (!server || !channel) {
      res.status(404).json({ error: 'Channel not found' });
      return;
    }
    if (channel.unreadCount > 0) {
      server.unreadCount = Math.max(0, server.unreadCount - channel.unreadCount);
      channel.unreadCount = 0;
      persist();
    }
    const msgs = store.messages
      .filter((m) => m.targetType === 'channel' && m.targetId === channel.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((m) => formatMessageForUser(m, userId));
    res.json({ messages: msgs });
  });

  app.post('/api/servers/:serverId/channels/:channelId/messages', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const server = store.servers.find((s) => s.id === req.params.serverId);
    const channel = server?.channels.find((c) => c.id === req.params.channelId);
    if (!server || !channel) {
      res.status(404).json({ error: 'Channel not found' });
      return;
    }
    if (!server.memberIds.includes(user.id)) {
      res.status(403).json({ error: 'Join this server before posting.' });
      return;
    }
    const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 2000) : '';
    const attachmentsInput = Array.isArray(req.body?.attachments) ? req.body.attachments.slice(0, 3) : [];
    const attachments = attachmentsInput
      .filter((a: any) => a && typeof a.name === 'string' && typeof a.url === 'string' && isValidUrlOrEmpty(a.url))
      .map((a: any) => ({
        id: `att-${crypto.randomUUID().slice(0, 6)}`,
        name: a.name.slice(0, 80),
        type: a.type === 'image' ? 'image' : 'file',
        url: a.url,
        size: typeof a.size === 'string' ? a.size.slice(0, 20) : '120 KB',
      }));

    if (!content && attachments.length === 0) {
      res.status(400).json({ error: 'Message content or attachment is required.' });
      return;
    }

    const srvOverride = user.serverProfiles?.[server.id];
    const msg: StoredMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      targetType: 'channel',
      targetId: channel.id,
      authorId: user.id,
      authorName: srvOverride?.nickname || user.displayName,
      authorUsername: user.username,
      authorAvatar: srvOverride?.avatarUrl || user.avatarUrl,
      authorRole: server.ownerId === user.id ? 'founder' : user.role,
      authorRoleColor: server.ownerId === user.id ? '#A78BFA' : user.role === 'moderator' ? '#818CF8' : '#9CA3AF',
      authorIsPremium: user.isPremium,
      content,
      createdAt: new Date().toISOString(),
      attachments,
      reactions: [],
      replyTo:
        req.body?.replyTo && typeof req.body.replyTo.authorName === 'string' && typeof req.body.replyTo.content === 'string'
          ? {
              authorName: req.body.replyTo.authorName.slice(0, 40),
              content: req.body.replyTo.content.slice(0, 120),
            }
          : undefined,
    };

    store.messages.push(msg);
    recordActivity(user.id, `Posted in #${channel.name}`, server.name, 'community');
    persist();
    res.status(201).json({ message: formatMessageForUser(msg, user.id) });
  });

  app.post('/api/messages/:messageId/react', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const emoji = typeof req.body?.emoji === 'string' ? req.body.emoji.trim().slice(0, 8) : '';
    if (!emoji) {
      res.status(400).json({ error: 'Emoji is required.' });
      return;
    }
    const msg = store.messages.find((m) => m.id === req.params.messageId);
    if (!msg) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    let reaction = msg.reactions.find((r) => r.emoji === emoji);
    if (!reaction) {
      reaction = { emoji, userIds: [userId] };
      msg.reactions.push(reaction);
    } else if (reaction.userIds.includes(userId)) {
      reaction.userIds = reaction.userIds.filter((id) => id !== userId);
      if (reaction.userIds.length === 0) {
        msg.reactions = msg.reactions.filter((r) => r.emoji !== emoji);
      }
    } else {
      reaction.userIds.push(userId);
    }
    persist();
    res.json({ message: formatMessageForUser(msg, userId) });
  });

  // ---- Friends ----
  app.get('/api/friends', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const friendIds = store.friendships
      .filter(([a, b]) => a === userId || b === userId)
      .map(([a, b]) => (a === userId ? b : a));
    const friends = store.users.filter((u) => friendIds.includes(u.id)).map(toPublicUser);

    const requests = store.friendRequests
      .filter((r) => r.status === 'pending' && (r.fromUserId === userId || r.toUserId === userId))
      .map((r) => {
        const direction = r.toUserId === userId ? 'incoming' : 'outgoing';
        const otherId = direction === 'incoming' ? r.fromUserId : r.toUserId;
        const other = store.users.find((u) => u.id === otherId);
        if (!other) return null;
        return {
          id: r.id,
          direction,
          user: toPublicUser(other),
          note: r.note || undefined,
          createdAt: r.createdAt,
        };
      })
      .filter(Boolean);

    const pendingIds = new Set(
      store.friendRequests
        .filter((r) => r.status === 'pending' && (r.fromUserId === userId || r.toUserId === userId))
        .flatMap((r) => [r.fromUserId, r.toUserId])
    );
    const suggested = store.users
      .filter((u) => u.id !== userId && !friendIds.includes(u.id) && !pendingIds.has(u.id))
      .map(toPublicUser);

    res.json({ friends, requests, suggested });
  });

  app.post('/api/friends/request', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase().replace(/^@/, '') : '';
    if (!rawUsername) {
      res.status(400).json({ error: 'Enter a VEXRA username.' });
      return;
    }
    const target = store.users.find((u) => u.username.toLowerCase() === rawUsername || u.id === rawUsername);
    if (!target) {
      res.status(404).json({ error: 'No user found with that username.' });
      return;
    }
    if (target.id === user.id) {
      res.status(400).json({ error: 'You cannot send a request to yourself.' });
      return;
    }
    if (areFriends(user.id, target.id)) {
      res.status(409).json({ error: `${target.displayName} is already on your friends list.` });
      return;
    }
    const existing = store.friendRequests.find(
      (r) =>
        r.status === 'pending' &&
        ((r.fromUserId === user.id && r.toUserId === target.id) || (r.fromUserId === target.id && r.toUserId === user.id))
    );
    if (existing) {
      res.status(409).json({ error: 'A friend request is already pending.' });
      return;
    }
    const rawNote = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 120) : '';
    const request: StoredFriendRequest = {
      id: `fr-${crypto.randomUUID().slice(0, 8)}`,
      fromUserId: user.id,
      toUserId: target.id,
      ...(rawNote ? { note: rawNote } : {}),
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    store.friendRequests.unshift(request);
    pushNotification(target.id, {
      type: 'friend',
      title: 'New friend request',
      body: rawNote
        ? `${user.displayName} (@${user.username}): "${rawNote}"`
        : `${user.displayName} (@${user.username}) wants to connect with you.`,
      actorAvatar: user.avatarUrl || undefined,
      targetPage: 'friends',
    });
    recordActivity(user.id, `Sent friend request to ${target.displayName}`, 'Friends', 'friends');
    persist();
    res.status(201).json({
      request: {
        id: request.id,
        direction: 'outgoing',
        user: toPublicUser(target),
        note: request.note,
        createdAt: request.createdAt,
      },
    });
  });

  app.post('/api/friends/:requestId/respond', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const action = req.body?.action;
    const request = store.friendRequests.find((r) => r.id === req.params.requestId && r.status === 'pending');
    if (!request) {
      res.status(404).json({ error: 'Friend request not found.' });
      return;
    }
    if (request.toUserId !== user.id && request.fromUserId !== user.id) {
      res.status(403).json({ error: 'Not authorized to respond to this request.' });
      return;
    }
    if (action === 'accept' && request.toUserId === user.id) {
      request.status = 'accepted';
      if (!areFriends(request.fromUserId, request.toUserId)) {
        store.friendships.push([request.fromUserId, request.toUserId]);
      }
      const other = store.users.find((u) => u.id === request.fromUserId);
      if (other) {
        // If requester left a personalized note, deliver it into their DM automatically
        if (request.note && request.note.trim()) {
          let conv = store.conversations.find(
            (c) =>
              (c.participantIds[0] === other.id && c.participantIds[1] === user.id) ||
              (c.participantIds[0] === user.id && c.participantIds[1] === other.id)
          );
          const nowIso = new Date().toISOString();
          if (!conv) {
            conv = {
              id: `dm-${crypto.randomUUID().slice(0, 8)}`,
              participantIds: [other.id, user.id],
              lastMessage: request.note,
              lastMessageAt: nowIso,
              lastMessageAuthorId: other.id,
              unreadBy: { [user.id]: 1, [other.id]: 0 },
            };
            store.conversations.unshift(conv);
          } else {
            conv.lastMessage = request.note;
            conv.lastMessageAt = nowIso;
            conv.lastMessageAuthorId = other.id;
            conv.unreadBy[user.id] = (conv.unreadBy[user.id] || 0) + 1;
          }
          store.messages.push({
            id: `msg-${crypto.randomUUID().slice(0, 8)}`,
            targetType: 'dm',
            targetId: conv.id,
            authorId: other.id,
            authorName: other.displayName,
            authorUsername: other.username,
            authorAvatar: other.avatarUrl,
            authorRole: other.role,
            authorIsPremium: other.isPremium,
            content: request.note,
            createdAt: nowIso,
            attachments: [],
            reactions: [],
          });
        }
        recordActivity(user.id, `Connected with ${other.displayName}`, 'Friends', 'friends');
        pushNotification(other.id, {
          type: 'friend',
          title: 'Friend request accepted',
          body: `${user.displayName} accepted your friend request.`,
          targetPage: 'friends',
        });
      }
    } else {
      request.status = 'declined';
    }
    persist();
    res.json({ ok: true });
  });

  app.delete('/api/friends/:friendId', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const friendId = req.params.friendId;
    store.friendships = store.friendships.filter(
      ([a, b]) => !((a === userId && b === friendId) || (a === friendId && b === userId))
    );
    persist();
    res.json({ ok: true });
  });

  // ---- Direct Messages ----
  app.get('/api/conversations', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const list = store.conversations
      .filter((c) => c.participantIds.includes(userId))
      .map((c) => {
        const otherId = c.participantIds.find((id) => id !== userId) || userId;
        const other = store.users.find((u) => u.id === otherId);
        if (!other) return null;
        return {
          id: c.id,
          participant: toPublicUser(other),
          lastMessage: c.lastMessage,
          lastMessageAt: c.lastMessageAt,
          lastMessageAuthorId: c.lastMessageAuthorId,
          unreadCount: c.unreadBy[userId] || 0,
          pinned: c.pinned,
        };
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b!.lastMessageAt).getTime() - new Date(a!.lastMessageAt).getTime());
    res.json({ conversations: list });
  });

  app.post('/api/conversations', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const targetUserId = typeof req.body?.userId === 'string' ? req.body.userId : '';
    const target = store.users.find((u) => u.id === targetUserId);
    if (!target || target.id === userId) {
      res.status(404).json({ error: 'Recipient not found.' });
      return;
    }
    let conv = store.conversations.find(
      (c) => c.participantIds.includes(userId) && c.participantIds.includes(target.id)
    );
    if (!conv) {
      conv = {
        id: `conv-${crypto.randomUUID().slice(0, 8)}`,
        participantIds: [userId, target.id],
        lastMessage: 'Conversation started',
        lastMessageAt: new Date().toISOString(),
        lastMessageAuthorId: userId,
        unreadBy: { [userId]: 0, [target.id]: 0 },
      };
      store.conversations.unshift(conv);
      persist();
    }
    res.json({
      conversation: {
        id: conv.id,
        participant: toPublicUser(target),
        lastMessage: conv.lastMessage,
        lastMessageAt: conv.lastMessageAt,
        lastMessageAuthorId: conv.lastMessageAuthorId,
        unreadCount: conv.unreadBy[userId] || 0,
        pinned: conv.pinned,
      },
    });
  });

  app.get('/api/conversations/:id/messages', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const conv = store.conversations.find((c) => c.id === req.params.id && c.participantIds.includes(userId));
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    if ((conv.unreadBy[userId] || 0) > 0) {
      conv.unreadBy[userId] = 0;
      persist();
    }
    const msgs = store.messages
      .filter((m) => m.targetType === 'dm' && m.targetId === conv.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((m) => formatMessageForUser(m, userId));
    res.json({ messages: msgs });
  });

  app.post('/api/conversations/:id/messages', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const conv = store.conversations.find((c) => c.id === req.params.id && c.participantIds.includes(user.id));
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 2000) : '';
    const attachmentsInput = Array.isArray(req.body?.attachments) ? req.body.attachments.slice(0, 3) : [];
    const attachments = attachmentsInput
      .filter((a: any) => a && typeof a.name === 'string' && typeof a.url === 'string' && isValidUrlOrEmpty(a.url))
      .map((a: any) => ({
        id: `att-${crypto.randomUUID().slice(0, 6)}`,
        name: a.name.slice(0, 80),
        type: a.type === 'image' ? 'image' : 'file',
        url: a.url,
        size: typeof a.size === 'string' ? a.size.slice(0, 20) : '120 KB',
      }));
    if (!content && attachments.length === 0) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }
    const msg: StoredMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      targetType: 'dm',
      targetId: conv.id,
      authorId: user.id,
      authorName: user.displayName,
      authorUsername: user.username,
      authorAvatar: user.avatarUrl,
      authorRole: user.role,
      authorIsPremium: user.isPremium,
      content,
      createdAt: new Date().toISOString(),
      attachments,
      reactions: [],
    };
    store.messages.push(msg);
    conv.lastMessage = content || `Sent ${attachments[0]?.name || 'an attachment'}`;
    conv.lastMessageAt = msg.createdAt;
    conv.lastMessageAuthorId = user.id;
    const otherId = conv.participantIds.find((id) => id !== user.id);
    if (otherId) {
      conv.unreadBy[otherId] = (conv.unreadBy[otherId] || 0) + 1;
      pushNotification(otherId, {
        type: 'dm',
        title: `${user.displayName} sent a message`,
        body: conv.lastMessage.slice(0, 110),
        actorAvatar: user.avatarUrl || undefined,
        targetPage: 'messages',
        targetId: conv.id,
      });
    }
    persist();
    res.status(201).json({ message: formatMessageForUser(msg, user.id) });
  });

  // ---- Notifications ----
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const notifications = store.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ notifications });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    store.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    persist();
    res.json({ ok: true });
  });

  app.post('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const item = store.notifications.find((n) => n.id === req.params.id && n.userId === userId);
    if (!item) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    item.read = true;
    persist();
    res.json({ ok: true });
  });

  // ---- Shop & VEXRA Tokens / Stripe ----
  app.get('/api/shop/catalog', requireAuth, (_req, res) => {
    res.json({
      products: SHOP_CATALOG,
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    });
  });

  app.get('/api/shop/history', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const orders = store.orders
      .filter((o) => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ orders });
  });

  function applyProductFulfillment(user: StoredUser, product: StoredProduct): void {
    if (!user.ownedItems.includes(product.id)) {
      user.ownedItems.push(product.id);
    }
    if (product.tokenGrant) {
      user.tokens += product.tokenGrant;
    }
    if (product.premiumTier) {
      user.isPremium = true;
      user.premiumTier = product.premiumTier;
    }
    if (product.badge && !user.badges.some((b) => b.id === product.badge!.id)) {
      user.badges.push(product.badge);
    }
    if (product.themeStyle) {
      user.profileTheme = product.themeStyle;
    }
  }

  app.post('/api/shop/purchase', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const product = SHOP_CATALOG.find((p) => p.id === req.body?.productId);
    if (!product || !product.priceTokens) {
      res.status(400).json({ error: 'This item cannot be purchased with VEXRA Tokens.' });
      return;
    }
    if (user.ownedItems.includes(product.id) && (product.category === 'theme' || product.category === 'badge')) {
      res.status(409).json({ error: 'You already own this item.' });
      return;
    }
    if (user.tokens < product.priceTokens) {
      res.status(400).json({ error: 'Insufficient VEXRA Tokens balance.' });
      return;
    }
    user.tokens -= product.priceTokens;
    applyProductFulfillment(user, product);
    const order: StoredOrder = {
      id: `ord-${crypto.randomUUID().slice(0, 6)}`,
      userId: user.id,
      productId: product.id,
      productName: product.name,
      category: product.category,
      paymentMethod: 'tokens',
      amountDisplay: `${product.priceTokens.toLocaleString()} Tokens`,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };
    store.orders.unshift(order);
    pushNotification(user.id, {
      type: 'shop',
      title: `Unlocked ${product.name}`,
      body: `Spent ${product.priceTokens.toLocaleString()} VEXRA Tokens. Applied to your profile.`,
      targetPage: 'profile',
    });
    recordActivity(user.id, `Purchased ${product.name}`, `Shop · ${product.priceTokens} Tokens`, 'shop');
    persist();
    res.json({
      order,
      user: sanitizeUser(user, userStats(user.id)),
    });
  });

  app.post('/api/shop/create-checkout-session', requireAuth, async (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const product = SHOP_CATALOG.find((p) => p.id === req.body?.productId);
    if (!product || !product.priceUsd) {
      res.status(400).json({ error: 'Select a valid card/Stripe product.' });
      return;
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (stripeKey) {
      try {
        const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
        const params = new URLSearchParams({
          mode: product.category === 'premium' ? 'subscription' : 'payment',
          success_url: `${origin}/?checkout=success&product=${encodeURIComponent(product.id)}`,
          cancel_url: `${origin}/?checkout=cancelled`,
          customer_email: user.email,
          'line_items[0][quantity]': '1',
          'line_items[0][price_data][currency]': 'usd',
          'line_items[0][price_data][unit_amount]': String(Math.round(product.priceUsd * 100)),
          'line_items[0][price_data][product_data][name]': product.name,
          'line_items[0][price_data][product_data][description]': product.description,
        });
        if (product.category === 'premium') {
          params.set('line_items[0][price_data][recurring][interval]', product.premiumTier === 'pro' ? 'year' : 'month');
        }
        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });
        const stripeData = (await stripeRes.json()) as { url?: string; id?: string; error?: { message?: string } };
        if (!stripeRes.ok || !stripeData.url) {
          res.status(502).json({ error: stripeData.error?.message || 'Stripe could not create checkout session.' });
          return;
        }
        res.json({
          mode: 'stripe',
          checkoutUrl: stripeData.url,
          sessionId: stripeData.id,
        });
        return;
      } catch (err) {
        console.error('Stripe checkout error:', err);
        res.status(502).json({ error: 'Unable to reach Stripe right now.' });
        return;
      }
    }

    // Clearly labeled test-mode fulfillment when STRIPE_SECRET_KEY is not configured
    applyProductFulfillment(user, product);
    const order: StoredOrder = {
      id: `ord-${crypto.randomUUID().slice(0, 6)}`,
      userId: user.id,
      productId: product.id,
      productName: product.name,
      category: product.category,
      paymentMethod: 'stripe_test',
      amountDisplay: `$${product.priceUsd.toFixed(2)}`,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };
    store.orders.unshift(order);
    pushNotification(user.id, {
      type: 'shop',
      title: `${product.name} activated (Test mode)`,
      body: product.tokenGrant
        ? `+${product.tokenGrant.toLocaleString()} VEXRA Tokens added to your wallet.`
        : 'Added to your account.',
      targetPage: 'shop',
    });
    recordActivity(user.id, `Completed test checkout for ${product.name}`, `Shop · $${product.priceUsd.toFixed(2)}`, 'shop');
    persist();

    res.json({
      mode: 'stripe_test',
      order,
      user: sanitizeUser(user, userStats(user.id)),
    });
  });

  // ---- Admin Controls (Protected by claim/env passcode) ----
  app.get('/api/admin/overview', requireAuth, (req: AuthedRequest, res) => {
    const adminMode = getEffectiveAdminHash().mode;
    const isVerified = Boolean(req.authSession?.adminVerified);
    if (!isVerified) {
      res.json({
        configured: adminMode !== 'none',
        verified: false,
        needsInitialClaim: adminMode === 'none',
      });
      return;
    }

    const totalTokens = store.users.reduce((sum, u) => sum + u.tokens, 0);
    res.json({
      configured: true,
      verified: true,
      needsInitialClaim: false,
      metrics: {
        totalUsers: store.users.length,
        premiumUsers: store.users.filter((u) => u.isPremium).length,
        totalServers: store.servers.length,
        totalMessages: store.messages.length,
        totalOrders: store.orders.length,
        tokensInCirculation: totalTokens,
      },
      users: store.users.map((u) => ({
        id: u.id,
        username: u.username,
        displayName: u.displayName,
        email: u.email,
        role: u.role,
        isPremium: u.isPremium,
        tokens: u.tokens,
        status: u.status,
        joinedAt: u.joinedAt,
      })),
      recentOrders: store.orders.slice(0, 10),
    });
  });

  app.post('/api/admin/claim', requireAuth, (req: AuthedRequest, res) => {
    if (getEffectiveAdminHash().mode !== 'none') {
      res.status(409).json({ error: 'Admin passcode is already configured.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 8) {
      res.status(400).json({ error: 'Choose an admin passcode of at least 8 characters.' });
      return;
    }
    store.adminPasscodeHash = hashSecret(passcode);
    req.authSession!.adminVerified = true;
    persist();
    res.json({ ok: true, verified: true });
  });

  app.post('/api/admin/verify', requireAuth, (req: AuthedRequest, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!verifyAdminPasscode(passcode)) {
      res.status(403).json({ error: 'Incorrect admin passcode.' });
      return;
    }
    req.authSession!.adminVerified = true;
    persist();
    res.json({ ok: true, verified: true });
  });

  app.patch('/api/admin/users/:id', requireAuth, (req: AuthedRequest, res) => {
    if (!req.authSession?.adminVerified) {
      res.status(403).json({ error: 'Admin verification required.' });
      return;
    }
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (typeof req.body?.isPremium === 'boolean') {
      target.isPremium = req.body.isPremium;
      target.premiumTier = req.body.isPremium ? 'plus' : 'none';
    }
    if (typeof req.body?.tokenDelta === 'number' && Number.isFinite(req.body.tokenDelta)) {
      target.tokens = Math.max(0, Math.round(target.tokens + req.body.tokenDelta));
    }
    if (['member', 'moderator', 'admin'].includes(req.body?.role)) {
      target.role = req.body.role;
    }
    persist();
    res.json({ ok: true });
  });

  // ---- Mount Vite dev middleware or static dist ----
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VEXRA server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start VEXRA server:', err);
  process.exit(1);
});
