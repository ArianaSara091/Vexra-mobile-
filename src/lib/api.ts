import { Capacitor } from '@capacitor/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import type {
  AdminOverview,
  ChatMessage,
  CommunityServer,
  ConversationPreview,
  DashboardPayload,
  FriendRequestItem,
  MessageAttachment,
  NotificationItem,
  PublicUser,
  PurchaseOrder,
  ServerProfileOverride,
  SessionRecord,
  ShopProduct,
  UserProfile,
  UserSettings,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_VEXRA_API_URL || 'https://vexra.wtf').replace(/\/+$/, '');

const AUTH_TOKEN_STORAGE_KEY = 'vexra.mobile.auth-token';
const LEGACY_AUTH_TOKEN_STORAGE_KEY = AUTH_TOKEN_STORAGE_KEY;
let authToken: string | null = null;

export async function initializeAuthToken(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    try { authToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY); } catch { authToken = null; }
    return;
  }

  try {
    const stored = await SecureStoragePlugin.get({ key: AUTH_TOKEN_STORAGE_KEY });
    authToken = stored.value || null;
  } catch (error) {
    // Migrate the previous WebView token only when the Keychain item is absent.
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes('Item with given key does not exist')) throw error;
    let legacyToken: string | null = null;
    try { legacyToken = localStorage.getItem(LEGACY_AUTH_TOKEN_STORAGE_KEY); } catch { /* storage unavailable */ }
    if (legacyToken) {
      await SecureStoragePlugin.set({ key: AUTH_TOKEN_STORAGE_KEY, value: legacyToken });
      authToken = legacyToken;
      try { localStorage.removeItem(LEGACY_AUTH_TOKEN_STORAGE_KEY); } catch { /* migration succeeded */ }
    } else {
      authToken = null;
    }
  }
}
const messageCache = new Map<string, ChatMessage>();

const defaultSettings: UserSettings = {
  theme: 'obsidian',
  compactMode: false,
  reducedMotion: false,
  privacy: { allowDMsFrom: 'friends', showOnlineStatus: true, allowFriendRequests: true, readReceipts: true },
  notifications: { directMessages: true, mentions: true, serverAnnouncements: true, friendRequests: true, shopUpdates: true, soundEffects: true },
  security: { loginAlerts: true, sessionTimeoutDays: 7 },
};

const SETTINGS_STORAGE_KEY = 'vexra.mobile.settings';
const WISHLIST_STORAGE_KEY = 'vexra.mobile.wishlist';
function readLocalSettings(): UserSettings {
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
  } catch { return defaultSettings; }
}

const PROFILE_CUSTOMIZATION_STORAGE_KEY = 'vexra.mobile.profile.customization';
const LOCAL_PROFILE_FIELDS = [
  'displayNameStyle', 'pronouns', 'customStatus', 'statusEmoji', 'status',
  'themePrimary', 'themeAccent', 'avatarDecoration', 'profileEffect',
  'profileFrame', 'nameplate', 'serverTag', 'showLegacyBadge', 'privateNote',
  'avatarUrl', 'bannerUrl',
] as const;

function readLocalProfileCustomizations(): Record<string, unknown> {
  try {
    const saved = localStorage.getItem(PROFILE_CUSTOMIZATION_STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch { return {}; }
}

function mapVexraUser(auth: any, profile: any = {}, entitlements: any = {}, wallet: any = {}, badgeData: any[] = []): UserProfile {
  const role = auth?.role === 'owner' || auth?.role === 'admin' ? 'admin' : auth?.role === 'staff' ? 'moderator' : 'member';
  const localCustomizations = readLocalProfileCustomizations();
  return {
    id: auth?.id || '',
    username: auth?.username || profile?.username || '',
    displayName: profile?.displayName || auth?.username || '',
    email: auth?.email || '',
    avatarUrl: profile?.avatarUrl || '',
    bannerUrl: profile?.bannerUrl || profile?.backgroundUrl || '',
    bio: profile?.bio || '',
    pronouns: '',
    status: 'offline',
    customStatus: '',
    role,
    isPremium: Boolean(entitlements?.hasPremium),
    premiumTier: entitlements?.hasPremium ? 'plus' : 'none',
    tokens: Number(wallet?.balance || 0),
    badges: badgeData.filter((b: any) => b.earned).map((b: any) => ({ id: b.id, label: b.name || b.label || b.id, description: b.description || '', accent: b.color || '#8b5cf6' })),
    ownedItems: Array.isArray(wallet?.ownedItems) ? wallet.ownedItems : [],
    wishlist: (() => { try { return JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || '[]'); } catch { return []; } })(),
    profileTheme: 'obsidian',
    accentColor: profile?.accentColor || '#8b5cf6',
    joinedAt: auth?.createdAt || profile?.createdAt || new Date().toISOString(),
    serverProfiles: {},
    friendsCount: 0,
    serversCount: 0,
    messagesCount: 0,
    streakDays: 0,
    twoFactorEnabled: false,
    hasPassword: true,
    accountStatus: auth?.accountStatus === 'suspended' ? 'suspended' : 'all-good',
    settings: readLocalSettings(),
    ...localCustomizations,
  } as UserProfile;
}

async function loadMainProfile(): Promise<any> {
  const [profile, badgeResult, wallet] = await Promise.all([
    request<any>('/api/dashboard/profile'),
    request<any>('/api/badges').catch(() => ({ entitlements: {}, badges: [] })),
    Promise.all([
      request<any>('/api/shop/tokens').catch(() => ({ balance: 0 })),
      request<any>('/api/shop/orders/history').catch(() => ({ orders: [] })),
    ]),
  ]);
  const walletData = wallet[0] || { balance: 0 };
  const ownedItems = (wallet[1]?.orders || []).filter((o: any) => o.status === 'completed' || o.status === 'paid').map((o: any) => o.productId).filter(Boolean);
  return { ...profile, entitlements: badgeResult.entitlements || {}, badges: badgeResult.badges || [], wallet: { ...walletData, ownedItems } };
}

async function completeAuthResponse(response: any): Promise<{ token: string; user: UserProfile; stripeConfigured: boolean }> {
  if (!response?.token) throw new ApiError('The VEXRA server did not return a session token.', 502);
  await setAuthToken(response.token);
  try {
    const dashboard = await loadMainProfile();
    return { token: response.token, user: mapVexraUser(dashboard.user || response.user, dashboard.profile, dashboard.entitlements, dashboard.wallet, dashboard.badges), stripeConfigured: false };
  } catch (error) {
    await setAuthToken(null);
    throw error;
  }
}

export async function setAuthToken(token: string | null): Promise<void> {
  authToken = token;
  if (Capacitor.isNativePlatform()) {
    if (token) {
      await SecureStoragePlugin.set({ key: AUTH_TOKEN_STORAGE_KEY, value: token });
    } else {
      try { await SecureStoragePlugin.remove({ key: AUTH_TOKEN_STORAGE_KEY }); } catch { /* The in-memory session is still cleared. */ }
    }
    try { localStorage.removeItem(LEGACY_AUTH_TOKEN_STORAGE_KEY); } catch { /* ignore legacy cleanup errors */ }
    return;
  }
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch { /* Keep the in-memory session if storage is unavailable. */ }
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed (${response.status})`, response.status);
  }
  return data as T;
}

export const api = {
  // Auth
  demoLogin: async () => { throw new ApiError('Demo accounts are disabled. Sign in with your VEXRA account.', 403); },
  register: async (payload: { username: string; displayName: string; email: string; password: string }) => {
    const response = await request<any>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    return completeAuthResponse(response);
  },
  login: async (payload: { email: string; password: string }) => {
    const response = await request<any>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: payload.email, password: payload.password }),
    });
    return completeAuthResponse(response);
  },
  logout: async () => {
    try { return await request<{ success: boolean }>('/api/auth/logout', { method: 'POST' }); }
    finally { await setAuthToken(null); messageCache.clear(); }
  },
  me: async () => {
    const response = await request<any>('/api/auth/me');
    const dashboard = await loadMainProfile();
    return { user: mapVexraUser(response.user, dashboard.profile, dashboard.entitlements, dashboard.wallet, dashboard.badges), stripeConfigured: false };
  },

  // Dashboard
  getDashboard: async (): Promise<DashboardPayload> => {
    const [response, friendsData, serversData, conversationsData] = await Promise.all([
      loadMainProfile(), api.getFriends(), api.getServers(), api.getConversations(),
    ]);
    const friendsOnline = friendsData.friends.filter((friend: PublicUser) => friend.status === 'online').length;
    const user = mapVexraUser(response.user, response.profile, response.entitlements, response.wallet, response.badges);
    user.friendsCount = friendsData.friends.length;
    user.serversCount = serversData.servers.length;
    return {
      user,
      stats: { friendsOnline, friendsTotal: friendsData.friends.length, serversJoined: serversData.servers.length, unreadMessages: 0, unreadNotifications: 0 },
      recentActivity: [],
      quickServers: serversData.servers.slice(0, 4).map(server => ({ id: server.id, name: server.name, acronym: server.acronym, iconUrl: server.iconUrl, accentColor: server.accentColor, unreadCount: 0, onlineCount: 0 })),
      recentConversations: conversationsData.conversations.slice(0, 5),
    };
  },

  // Profile & Settings
  updateProfile: async (payload: Partial<UserProfile>) => {
    const supported = new Set(['username', 'displayName', 'bio', 'avatarUrl', 'bannerUrl', 'accentColor', 'wishlist']);
    const body: Record<string, unknown> = {};
    if (payload.username !== undefined) body.username = payload.username;
    if (payload.displayName !== undefined) body.displayName = payload.displayName;
    if (payload.bio !== undefined) body.bio = payload.bio;
    // The live profile API accepts hosted HTTP(S) media URLs, not data: URLs
    // produced by the native image picker. Keep uploaded image data locally.
    const avatarIsLocal = typeof payload.avatarUrl === 'string' && payload.avatarUrl.startsWith('data:');
    const bannerIsLocal = typeof payload.bannerUrl === 'string' && payload.bannerUrl.startsWith('data:');
    const avatarCleared = payload.avatarUrl === '';
    const bannerCleared = payload.bannerUrl === '';
    if (payload.avatarUrl !== undefined && !avatarIsLocal) body.avatarUrl = payload.avatarUrl;
    if (payload.bannerUrl !== undefined && !bannerIsLocal) {
      // The current profile API uses bannerUrl; backgroundUrl remains a read fallback for older responses.
      body.bannerUrl = payload.bannerUrl;
      body.backgroundUrl = payload.bannerUrl;
    }
    if (payload.accentColor !== undefined) body.accentColor = payload.accentColor;
    if (payload.wishlist !== undefined) localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(payload.wishlist));

    const localFields = Object.keys(payload).filter(key =>
      !supported.has(key) ||
      (key === 'avatarUrl' && (avatarIsLocal || avatarCleared)) ||
      (key === 'bannerUrl' && (bannerIsLocal || bannerCleared))
    );
    const currentLocal = readLocalProfileCustomizations();
    const nextLocal = { ...currentLocal };
    for (const key of localFields) nextLocal[key] = (payload as Record<string, unknown>)[key];

    // A hosted URL replaces any older locally-uploaded image. An empty value is
    // kept locally as an explicit removal so stale data URLs cannot reappear.
    if (payload.avatarUrl !== undefined && !avatarIsLocal && !avatarCleared) delete nextLocal.avatarUrl;
    if (payload.bannerUrl !== undefined && !bannerIsLocal && !bannerCleared) delete nextLocal.bannerUrl;

    if (localFields.length || (payload.avatarUrl !== undefined && !avatarIsLocal && !avatarCleared) ||
        (payload.bannerUrl !== undefined && !bannerIsLocal && !bannerCleared)) {
      localStorage.setItem(PROFILE_CUSTOMIZATION_STORAGE_KEY, JSON.stringify(nextLocal));
    }

    let response: any = {};
    if (Object.keys(body).length) {
      response = await request<any>('/api/dashboard/profile', { method: 'PUT', body: JSON.stringify(body) });
    }
    const current = await loadMainProfile();
    return { user: mapVexraUser(response.user || current.user || {}, current.profile, current.entitlements, current.wallet, current.badges) };
  },
  updateServerProfile: async (_serverId: string, _payload: Partial<ServerProfileOverride>): Promise<{ user: UserProfile }> => { throw new ApiError('Per-community profile overrides are not available in the live VEXRA API.', 501); },
  resetServerProfile: async (_serverId: string): Promise<{ user: UserProfile }> => { throw new ApiError('Per-community profile overrides are not available in the live VEXRA API.', 501); },
  updateSettings: async (payload: Partial<UserSettings>) => {
    const next = { ...readLocalSettings(), ...payload };
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    const user = (await api.me()).user;
    return { user: { ...user, settings: next } };
  },
  getSessions: () => request<{ sessions: SessionRecord[] }>('/api/auth/sessions'),
  revokeSession: (id: string) => request<{ ok: boolean; revokedCurrent: boolean }>('/api/auth/sessions/' + encodeURIComponent(id), { method: 'DELETE' }),

  // Account Settings
  updateUsername: async (username: string) => {
    const data = await request<any>('/api/dashboard/profile', { method: 'PUT', body: JSON.stringify({ username }) });
    const current = await loadMainProfile();
    return { user: mapVexraUser(data.user, current.profile, current.entitlements, current.wallet, current.badges) };
  },
  updatePhone: async (_phone: string): Promise<{ user: UserProfile }> => { throw new ApiError('Phone number updates are not supported by the live VEXRA API.', 501); },
  changePassword: async (payload: { currentPassword?: string; newPassword: string }) => {
    if (!payload.currentPassword) throw new ApiError('Enter your current password.', 400);
    await request<any>('/api/auth/change-password', { method: 'POST', body: JSON.stringify(payload) });
    return { ok: true, user: (await api.me()).user };
  },
  updateAccountSecurity: async (_payload: { smsBackupEnabled?: boolean; twoFactorEnabled?: boolean }): Promise<{ user: UserProfile }> => { throw new ApiError('Two-factor and SMS backup settings are not exposed by the live VEXRA API yet.', 501); },
  addSecurityKey: async (_label: string): Promise<{ user: UserProfile }> => { throw new ApiError('Security keys are not supported by the live VEXRA API yet.', 501); },
  removeSecurityKey: async (_keyId: string): Promise<{ user: UserProfile }> => { throw new ApiError('Security keys are not supported by the live VEXRA API yet.', 501); },
  generateBackupCodes: async (): Promise<{ user: UserProfile; codes: string[] }> => { throw new ApiError('Backup codes are not supported by the live VEXRA API yet.', 501); },
  disableAccount: async () => { throw new ApiError('Account deactivation is not exposed by the live VEXRA API yet.', 501); },
  deleteAccount: async () => { throw new ApiError('Account deletion requires a password confirmation in VEXRA. Use the website account settings.', 501); },
  getRestrictedAccounts: async () => {
    const data = await request<any>('/api/friends');
    const blocked = (data.blocked || []).map((u: any) => ({ id: u.userId, username: u.username, displayName: u.username, avatarUrl: '', status: 'offline', customStatus: '', role: 'member', isPremium: false, badges: [] }));
    return { blocked, ignored: [] as PublicUser[] };
  },
  updateRestrictedAccount: async (payload: { userId: string; list: 'blocked' | 'ignored'; action: 'add' | 'remove' }) => {
    if (payload.list === 'ignored') throw new ApiError('Ignore lists are not supported by the VEXRA website yet.', 501);
    await request<any>('/api/friends/blocks/' + encodeURIComponent(payload.userId), { method: payload.action === 'add' ? 'POST' : 'DELETE' });
    return api.getRestrictedAccounts();
  },

  // Servers & Community
  getServers: async (): Promise<{ servers: CommunityServer[] }> => {
    const data = await request<any>('/api/community/servers');
    const servers = await Promise.all((data.servers || []).map(async (s: any) => {
      const [ch, members] = await Promise.all([
        request<any>('/api/community/servers/' + encodeURIComponent(s.id) + '/channels'),
        request<any>('/api/community/servers/' + encodeURIComponent(s.id) + '/members'),
      ]);
      const channels = (ch.channels || []).map((x: any) => ({ id: x.id, serverId: s.id, category: 'general', name: x.name, type: 'text' as const, topic: '', unreadCount: 0 }));
      return { id: s.id, name: s.name, acronym: String(s.name).slice(0, 2).toUpperCase(), description: s.description || '', category: 'community', accentColor: '#8b5cf6', memberCount: (members.members || []).length, onlineCount: 0, inviteCode: '', ownerId: s.ownerUserId, joined: true, verified: false, unreadCount: 0, channels, roles: [] };
    }));
    return { servers };
  },
  createServer: async (payload: { name: string; description: string; category: string; accentColor: string }): Promise<{ server: CommunityServer }> => {
    const data = await request<any>('/api/community/servers', { method: 'POST', body: JSON.stringify(payload) });
    const s = data.server;
    const ch = data.channels?.[0];
    const inviteResult = await request<any>('/api/community/servers/' + encodeURIComponent(s.id) + '/invites', { method: 'POST' });
    return { server: { id: s.id, name: s.name, acronym: s.name.slice(0, 2).toUpperCase(), description: s.description, category: 'community', accentColor: payload.accentColor || '#8b5cf6', memberCount: 1, onlineCount: 1, inviteCode: inviteResult.invite?.code || '', ownerId: s.ownerUserId, joined: true, verified: false, unreadCount: 0, channels: ch ? [{ id: ch.id, serverId: s.id, category: 'general', name: ch.name, type: 'text', topic: '', unreadCount: 0 }] : [], roles: [] } };
  },
  joinServer: async (_serverId: string): Promise<{ server: CommunityServer }> => { throw new ApiError('Join using a VEXRA community invite code.', 501); },
  joinByCode: async (inviteCode: string): Promise<{ server: CommunityServer }> => {
    const data = await request<any>('/api/community/invites/' + encodeURIComponent(inviteCode) + '/redeem', { method: 'POST' });
    const s = data.server;
    return { server: { id: s.id, name: s.name, acronym: String(s.name).slice(0, 2).toUpperCase(), description: s.description || '', category: 'community', accentColor: '#8b5cf6', memberCount: 0, onlineCount: 0, inviteCode: '', ownerId: s.ownerUserId, joined: true, verified: false, unreadCount: 0, channels: [], roles: [] } };
  },
  updateServer: async (serverId: string, payload: { name?: string; description?: string; regenerateInvite?: boolean }) => {
    const data = await request<any>('/api/community/servers/' + encodeURIComponent(serverId), {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const existing = (await api.getServers()).servers.find(server => server.id === serverId);
    if (!existing) throw new ApiError('Updated community server could not be reloaded.', 502);
    return {
      server: {
        ...existing,
        name: data.server?.name || existing.name,
        acronym: String(data.server?.name || existing.name).slice(0, 2).toUpperCase(),
        description: data.server?.description ?? existing.description,
        inviteCode: data.invite?.code || existing.inviteCode,
      },
    };
  },
  createChannel: async (serverId: string, payload: { name: string; category: string; type: 'text' | 'announcement' | 'voice'; topic?: string }): Promise<{ channel: import('../types').Channel }> => {
    if (payload.type !== 'text') throw new ApiError('The live VEXRA community API currently supports text channels only.', 501);
    const data = await request<any>('/api/community/servers/' + encodeURIComponent(serverId) + '/channels', { method: 'POST', body: JSON.stringify({ name: payload.name }) });
    return { channel: { id: data.channel.id, serverId, category: 'general', name: data.channel.name, type: 'text' as const, topic: '', unreadCount: 0 } };
  },
  getServerMembers: async (serverId: string): Promise<{ members: Array<PublicUser & { serverRole: { name: string; color: string } }> }> => {
    const data = await request<any>('/api/community/servers/' + encodeURIComponent(serverId) + '/members');
    return { members: (data.members || []).map((m: any) => ({ id: m.id, username: m.username, displayName: m.username, avatarUrl: '', status: 'offline' as const, customStatus: '', role: 'member' as const, isPremium: false, badges: [], serverRole: { name: m.role, color: '#8b5cf6' } })) };
  },
  getChannelMessages: async (_serverId: string, channelId: string) => {
    const data = await request<any>('/api/community/channels/' + encodeURIComponent(channelId) + '/messages');
    const messages: ChatMessage[] = (data.messages || []).map((m: any) => ({ id: m.id, targetType: 'channel', targetId: channelId, authorId: m.author.id, authorName: m.author.username, authorUsername: m.author.username, authorAvatar: '', authorRole: 'member', content: m.content, createdAt: m.createdAt, attachments: [], reactions: [] }));
    messages.forEach(m => messageCache.set(m.id, m));
    return { messages };
  },
  sendChannelMessage: async (_serverId: string, channelId: string, payload: { content: string; attachments?: Omit<MessageAttachment, 'id'>[]; replyTo?: { authorName: string; content: string } }): Promise<{ message: ChatMessage }> => {
    if (payload.attachments?.length || payload.replyTo) throw new ApiError('Attachments and replies are not supported by the live VEXRA community API yet.', 501);
    const data = await request<any>('/api/community/channels/' + encodeURIComponent(channelId) + '/messages', { method: 'POST', body: JSON.stringify({ content: payload.content }) });
    const m = data.message;
    const message: ChatMessage = { id: m.id, targetType: 'channel', targetId: channelId, authorId: m.author.id, authorName: m.author.username, authorUsername: m.author.username, authorAvatar: '', authorRole: 'member', content: m.content, createdAt: m.createdAt, attachments: [], reactions: [] };
    messageCache.set(message.id, message);
    return { message };
  },
  reactToMessage: async (messageId: string, emoji: string) => {
    const cached = messageCache.get(messageId);
    if (!cached || cached.targetType !== 'channel') throw new ApiError('Reactions are available for community channel messages only.', 501);
    await request<any>('/api/community/messages/' + encodeURIComponent(messageId) + '/reactions', { method: 'POST', body: JSON.stringify({ emoji }) });
    const data = await request<any>('/api/community/channels/' + encodeURIComponent(cached.targetId) + '/reactions');
    const reactions = (data.reactions || []).filter((r: any) => r.message_id === messageId).map((r: any) => ({ emoji: r.emoji, count: Number(r.count), reactedByMe: Boolean(r.mine) }));
    const message = { ...cached, reactions };
    messageCache.set(messageId, message);
    return { message };
  },

  // Friends
  getFriends: async () => {
    const data = await request<any>('/api/friends');
    const toPublic = (u: any): PublicUser => ({ id: u.userId, username: u.username, displayName: u.username, avatarUrl: '', status: u.online ? 'online' : 'offline', customStatus: '', role: 'member', isPremium: false, badges: [] });
    const friends = (data.friends || []).map(toPublic);
    const requests: FriendRequestItem[] = [
      ...(data.incoming || []).map((r: any) => ({ id: r.id, direction: 'incoming' as const, user: toPublic(r), createdAt: r.createdAt })),
      ...(data.outgoing || []).map((r: any) => ({ id: r.id, direction: 'outgoing' as const, user: toPublic(r), createdAt: r.createdAt })),
    ];
    return { friends, requests, suggested: [] };
  },
  sendFriendRequest: async (username: string, _note?: string) => {
    const query = username.replace(/^@/, '');
    const found = await request<any>('/api/friends/search?q=' + encodeURIComponent(query));
    const target = (found.users || []).find((u: any) => u.username.toLowerCase() === query.toLowerCase());
    if (!target) throw new ApiError('VEXRA user not found.', 404);
    await request<any>('/api/friends/requests', { method: 'POST', body: JSON.stringify({ userId: target.userId }) });
    return { request: { id: '', direction: 'outgoing' as const, user: { id: target.userId, username: target.username, displayName: target.username, avatarUrl: '', status: 'offline' as const, customStatus: '', role: 'member' as const, isPremium: false, badges: [] }, createdAt: new Date().toISOString() } as { id: string; direction: 'incoming' | 'outgoing'; user: PublicUser; createdAt: string } };
  },
  respondFriendRequest: (requestId: string, action: 'accept' | 'decline') =>
    request<any>('/api/friends/requests/' + encodeURIComponent(requestId), { method: 'PATCH', body: JSON.stringify({ decision: action === 'accept' ? 'accepted' : 'rejected' }) }),
  removeFriend: (friendId: string) =>
    request<any>('/api/friends/' + encodeURIComponent(friendId), { method: 'DELETE' }),

  // Direct Messages
  getConversations: async (): Promise<{ conversations: ConversationPreview[] }> => {
    const data = await request<any>('/api/community/dms');
    return { conversations: (data.conversations || []).map((c: any) => ({ id: c.id, participant: { id: c.user.id, username: c.user.username, displayName: c.user.username, avatarUrl: '', status: 'offline', customStatus: '', role: 'member', isPremium: false, badges: [] }, lastMessage: c.lastMessage || '', lastMessageAt: c.updatedAt, lastMessageAuthorId: '', unreadCount: 0 })) };
  },
  openConversation: async (userId: string) => {
    const friends = await api.getFriends();
    const target = friends.friends.find((u: PublicUser) => u.id === userId);
    if (!target) throw new ApiError('Start a conversation with a VEXRA friend first.', 404);
    return request<any>('/api/community/dms', { method: 'POST', body: JSON.stringify({ username: target.username }) });
  },
  getDirectMessages: async (conversationId: string) => {
    const data = await request<any>('/api/community/dms/' + encodeURIComponent(conversationId) + '/messages');
    const messages: ChatMessage[] = (data.messages || []).map((m: any) => ({ id: m.id, targetType: 'dm', targetId: conversationId, authorId: m.author.id, authorName: m.author.username, authorUsername: m.author.username, authorAvatar: '', authorRole: 'member', content: m.content, createdAt: m.createdAt, attachments: [], reactions: [] }));
    messages.forEach(m => messageCache.set(m.id, m));
    return { messages };
  },
  sendDirectMessage: async (conversationId: string, payload: { content: string; attachments?: Omit<MessageAttachment, 'id'>[] }): Promise<{ message: ChatMessage }> => {
    if (payload.attachments?.length) throw new ApiError('File attachments are not supported by VEXRA DMs yet.', 501);
    const data = await request<any>('/api/community/dms/' + encodeURIComponent(conversationId) + '/messages', { method: 'POST', body: JSON.stringify({ content: payload.content }) });
    const m = data.message;
    const message: ChatMessage = { id: m.id, targetType: 'dm', targetId: conversationId, authorId: m.author.id, authorName: m.author.username, authorUsername: m.author.username, authorAvatar: '', authorRole: 'member', content: m.content, createdAt: m.createdAt, attachments: [], reactions: [] };
    messageCache.set(message.id, message);
    return { message };
  },

  // Notifications
  getNotifications: async () => ({ notifications: [] as NotificationItem[] }),
  markAllNotificationsRead: async () => ({ ok: true }),
  markNotificationRead: async (_id: string) => ({ ok: true }),

  // Shop
  getShopCatalog: async () => {
    const data = await request<any>('/api/shop/products');
    const products: ShopProduct[] = (data.products || []).map((p: any) => ({
      id: p.id, name: p.name, category: p.rewardType === 'premium' ? 'premium' : p.rewardType === 'tokens' ? 'tokens' : p.rewardType === 'badge' ? 'badge' : 'theme',
      subtitle: p.category || 'VEXRA', description: p.description || '', priceUsd: p.stripeEnabled ? Number(p.stripePriceCents || 0) / 100 : undefined,
      priceTokens: p.tokenEnabled ? Number(p.tokenPrice || 0) : undefined, imageUrl: p.imageUrl || '', features: [],
    }));
    return { products, stripeConfigured: products.some(p => p.priceUsd !== undefined) };
  },
  getShopHistory: async () => {
    const data = await request<any>('/api/shop/orders/history');
    return { orders: (data.orders || []).map((o: any) => ({ id: o.id, productId: o.productId || '', productName: o.productName, category: o.category, paymentMethod: o.paymentMethod, amountDisplay: o.amountDisplay, status: o.status, createdAt: o.createdAt })) as PurchaseOrder[] };
  },
  purchaseWithTokens: async (productId: string) => {
    const result = await request<any>('/api/shop/products/' + encodeURIComponent(productId) + '/purchase', { method: 'POST' });
    const user = (await api.me()).user;
    const catalog = await api.getShopCatalog();
    const product = catalog.products.find(item => item.id === productId);
    return { order: { id: result.orderId, productId, productName: product?.name || '', category: product?.category || '', paymentMethod: 'tokens' as const, amountDisplay: (product?.priceTokens || 0).toLocaleString('en-US') + ' Tokens', status: (result.status === 'completed' ? 'completed' : 'pending') as 'completed' | 'pending', createdAt: new Date().toISOString() } as PurchaseOrder, user };
  },
  createCheckoutSession: async (productId: string): Promise<{ mode: 'stripe'; checkoutUrl: string; user?: UserProfile; order?: PurchaseOrder }> => {
    const result = await request<any>('/api/shop/products/' + encodeURIComponent(productId) + '/checkout', { method: 'POST' });
    return { mode: 'stripe', checkoutUrl: result.url };
  },

  // Admin
  getAdminOverview: async (): Promise<AdminOverview> => {
    const [status, overview, directory] = await Promise.all([
      request<any>('/api/admin/status'),
      request<any>('/api/admin/overview'),
      request<any>('/api/admin/users'),
    ]);
    const m = overview.metrics || {};
    const users = (directory.users || []).map((u: any) => ({
      id: u.id, username: u.username, displayName: u.displayName || u.username, email: u.email || '',
      role: (u.role === 'owner' || u.role === 'admin' ? 'admin' : u.role === 'staff' ? 'moderator' : 'member') as 'member' | 'moderator' | 'admin',
      isPremium: Boolean(u.entitlements?.hasPremium), tokens: 0, status: 'offline' as const, joinedAt: u.createdAt,
    }));
    return {
      configured: true, verified: Boolean(status.isAdmin), needsInitialClaim: false,
      metrics: { totalUsers: Number(m.totalUsers || 0), premiumUsers: Number(m.activePremiumUsers || 0), totalServers: 0, totalMessages: 0, totalOrders: 0, tokensInCirculation: 0 },
      users,
    };
  },
  claimAdmin: async (_passcode: string) => { throw new ApiError('VEXRA owner access is assigned through the Owner badge; self-claim is disabled.', 403); },
  verifyAdmin: async (_passcode: string) => { const s = await request<any>('/api/admin/status'); if (!s.isAdmin) throw new ApiError('Owner access is required.', 403); return { ok: true, verified: true }; },
  adminUpdateUser: async (userId: string, payload: { isPremium?: boolean; tokenDelta?: number; role?: string }) => {
    if (payload.tokenDelta !== undefined) await request<any>('/api/admin/tokens/users/' + encodeURIComponent(userId), { method: 'POST', body: JSON.stringify({ amount: payload.tokenDelta, reason: 'Mobile admin adjustment' }) });
    if (payload.isPremium !== undefined || payload.role !== undefined) await request<any>('/api/admin/users/' + encodeURIComponent(userId) + '/entitlements', { method: 'PATCH', body: JSON.stringify({ ...(payload.isPremium !== undefined ? { hasPremium: payload.isPremium } : {}), ...(payload.role !== undefined ? { staffRole: payload.role === 'moderator' } : {}), reason: 'Mobile admin update' }) });
    return { ok: true };
  },
};
