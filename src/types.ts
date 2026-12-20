export type PresenceStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type AppTheme = 'obsidian' | 'midnight' | 'light';
export type ProfileCardStyle = 'obsidian' | 'violet-glass' | 'graphite' | 'minimal';
export type NavPage =
  | 'dashboard'
  | 'community'
  | 'friends'
  | 'messages'
  | 'notifications'
  | 'shop'
  | 'profile'
  | 'settings'
  | 'admin';

export interface BadgeItem {
  id: string;
  label: string;
  description: string;
  accent: string;
  icon?: 'gem' | 'shield' | 'sparkles' | 'crown' | 'music' | 'code' | 'award' | 'star';
}

export type DisplayNameFont = 'default' | 'vampyre' | 'modern' | 'mono' | 'editorial';
export type DisplayNameEffect = 'solid' | 'gradient' | 'glow';

export interface DisplayNameStyle {
  font: DisplayNameFont;
  effect: DisplayNameEffect;
  color: string;
}

export type AvatarDecorationId =
  | 'none'
  | 'amethyst-ring'
  | 'starlit-halo'
  | 'pulse-eclipse'
  | 'obsidian-crown';

export type ProfileEffectId = 'none' | 'subtle-shimmer' | 'noir-stardust' | 'violet-mist';

export type ProfileFrameId = 'none' | 'hairline-violet' | 'double-obsidian' | 'frosted-glass';

export type NameplateId =
  | 'none'
  | 'star-struck-noir'
  | 'violet-horizon'
  | 'graphite-drift'
  | 'midnight-ink';

export interface ServerTagOption {
  serverId: string;
  slug: string;
  code: string;
  color: string;
  icon: 'gem' | 'crown' | 'shield' | 'sparkles';
}

export interface ServerProfileOverride {
  nickname?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  bio?: string;
  pronouns?: string;
  displayNameStyle?: DisplayNameStyle | null;
  themePrimary?: string | null;
  themeAccent?: string | null;
  avatarDecoration?: AvatarDecorationId | null;
  profileEffect?: ProfileEffectId | null;
  profileFrame?: ProfileFrameId | null;
  nameplate?: NameplateId | null;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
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
  badges: BadgeItem[];
  ownedItems: string[];
  profileTheme: ProfileCardStyle;
  accentColor: string;
  displayNameStyle?: DisplayNameStyle;
  themePrimary?: string;
  themeAccent?: string;
  avatarDecoration?: AvatarDecorationId;
  profileEffect?: ProfileEffectId;
  profileFrame?: ProfileFrameId;
  nameplate?: NameplateId;
  serverTag?: ServerTagOption | null;
  showLegacyBadge?: boolean;
  privateNote?: string;
  wishlist?: string[];
  joinedAt: string;
  boostedAt?: string;
  serverProfiles: Record<string, ServerProfileOverride>;
  friendsCount: number;
  serversCount: number;
  messagesCount: number;
  streakDays: number;
  twoFactorEnabled: boolean;
  phone?: string;
  smsBackupEnabled?: boolean;
  securityKeys?: SecurityKeyItem[];
  backupCodesCount?: number;
  hasPassword?: boolean;
  ageGroup?: 'adult' | 'teen';
  accountStatus?: AccountStandingStatus;
  settings: UserSettings;
}

export interface SecurityKeyItem {
  id: string;
  label: string;
  addedAt: string;
}

export type AccountStandingStatus = 'all-good' | 'limited' | 'very-limited' | 'at-risk' | 'suspended';

export type DmSpamFilter = 'all' | 'non-friends' | 'none';
export type SensitiveMediaMode = 'show' | 'blur' | 'block';

export interface ContentSocialSettings {
  sensitiveMedia: {
    dmsFromFriends: SensitiveMediaMode;
    dmsFromOthers: SensitiveMediaMode;
    serverChannels: SensitiveMediaMode;
  };
  dmSpamFilter: DmSpamFilter;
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
}

export interface UserSettings {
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
  contentSocial?: ContentSocialSettings;
}

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bannerUrl?: string;
  bio?: string;
  pronouns?: string;
  status: PresenceStatus;
  customStatus: string;
  statusEmoji?: string;
  role: 'member' | 'moderator' | 'admin';
  isPremium: boolean;
  badges: BadgeItem[];
  accentColor?: string;
  displayNameStyle?: DisplayNameStyle;
  themePrimary?: string;
  themeAccent?: string;
  avatarDecoration?: AvatarDecorationId;
  profileEffect?: ProfileEffectId;
  profileFrame?: ProfileFrameId;
  nameplate?: NameplateId;
  serverTag?: ServerTagOption | null;
  showLegacyBadge?: boolean;
  joinedAt?: string;
  boostedAt?: string;
  activity?: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface MessageAttachment {
  id: string;
  name: string;
  type: 'image' | 'file';
  url: string;
  size: string;
}

export interface ChatMessage {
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
  attachments: MessageAttachment[];
  reactions: MessageReaction[];
  replyTo?: {
    authorName: string;
    content: string;
  };
}

export interface Channel {
  id: string;
  serverId: string;
  category: string;
  name: string;
  type: 'text' | 'announcement' | 'voice';
  topic: string;
  unreadCount: number;
  memberCount?: number;
}

export interface ServerRole {
  id: string;
  name: string;
  color: string;
  position: number;
}

export interface CommunityServer {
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
  joined: boolean;
  verified: boolean;
  unreadCount: number;
  channels: Channel[];
  roles: ServerRole[];
}

export interface FriendRequestItem {
  id: string;
  direction: 'incoming' | 'outgoing';
  user: PublicUser;
  note?: string;
  createdAt: string;
}

export interface ConversationPreview {
  id: string;
  participant: PublicUser;
  lastMessage: string;
  lastMessageAt: string;
  lastMessageAuthorId: string;
  unreadCount: number;
  pinned?: boolean;
}

export interface NotificationItem {
  id: string;
  type: 'mention' | 'dm' | 'friend' | 'server' | 'shop' | 'system';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  actorAvatar?: string;
  targetPage?: NavPage;
  targetId?: string;
}

export interface ShopProduct {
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
  badge?: BadgeItem;
  features: string[];
  featured?: boolean;
}

export interface PurchaseOrder {
  id: string;
  productId: string;
  productName: string;
  category: string;
  paymentMethod: 'stripe' | 'stripe_test' | 'tokens';
  amountDisplay: string;
  status: 'completed' | 'pending';
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  meta: string;
  createdAt: string;
  targetPage: NavPage;
}

export interface DashboardPayload {
  user: UserProfile;
  stats: {
    friendsOnline: number;
    friendsTotal: number;
    serversJoined: number;
    unreadMessages: number;
    unreadNotifications: number;
  };
  recentActivity: ActivityItem[];
  quickServers: Array<{
    id: string;
    name: string;
    acronym: string;
    iconUrl?: string;
    accentColor: string;
    unreadCount: number;
    onlineCount: number;
  }>;
  recentConversations: ConversationPreview[];
}

export interface SessionRecord {
  id: string;
  device: string;
  location: string;
  createdAt: string;
  lastActiveAt: string;
  current: boolean;
}

export interface AdminOverview {
  configured: boolean;
  verified: boolean;
  needsInitialClaim: boolean;
  metrics?: {
    totalUsers: number;
    premiumUsers: number;
    totalServers: number;
    totalMessages: number;
    totalOrders: number;
    tokensInCirculation: number;
  };
  users?: Array<{
    id: string;
    username: string;
    displayName: string;
    email: string;
    role: 'member' | 'moderator' | 'admin';
    isPremium: boolean;
    tokens: number;
    status: PresenceStatus;
    joinedAt: string;
  }>;
  recentOrders?: PurchaseOrder[];
}
