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

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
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
  const response = await fetch(path, {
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
  demoLogin: () =>
    request<{ token: string; user: UserProfile; stripeConfigured: boolean }>('/api/auth/demo', {
      method: 'POST',
    }),
  register: (payload: { username: string; displayName: string; email: string; password: string }) =>
    request<{ token: string; user: UserProfile; stripeConfigured: boolean }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: UserProfile; stripeConfigured: boolean }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => request<{ user: UserProfile; stripeConfigured: boolean }>('/api/auth/me'),

  // Dashboard
  getDashboard: () => request<DashboardPayload>('/api/dashboard'),

  // Profile & Settings
  updateProfile: (payload: Partial<UserProfile>) =>
    request<{ user: UserProfile }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateServerProfile: (serverId: string, payload: Partial<ServerProfileOverride>) =>
    request<{ user: UserProfile }>(`/api/profile/servers/${encodeURIComponent(serverId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  resetServerProfile: (serverId: string) =>
    request<{ user: UserProfile }>(`/api/profile/servers/${encodeURIComponent(serverId)}`, {
      method: 'DELETE',
    }),
  updateSettings: (payload: Partial<UserSettings>) =>
    request<{ user: UserProfile }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getSessions: () => request<{ sessions: SessionRecord[] }>('/api/sessions'),
  revokeSession: (id: string) =>
    request<{ ok: boolean; revokedCurrent: boolean }>(`/api/sessions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Account Settings
  updateUsername: (username: string) =>
    request<{ user: UserProfile }>('/api/account/username', {
      method: 'PATCH',
      body: JSON.stringify({ username }),
    }),
  updatePhone: (phone: string) =>
    request<{ user: UserProfile }>('/api/account/phone', {
      method: 'PATCH',
      body: JSON.stringify({ phone }),
    }),
  changePassword: (payload: { currentPassword?: string; newPassword: string }) =>
    request<{ ok: boolean; user: UserProfile }>('/api/account/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateAccountSecurity: (payload: { smsBackupEnabled?: boolean; twoFactorEnabled?: boolean }) =>
    request<{ user: UserProfile }>('/api/account/security', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  addSecurityKey: (label: string) =>
    request<{ user: UserProfile }>('/api/account/security-keys', {
      method: 'POST',
      body: JSON.stringify({ label }),
    }),
  removeSecurityKey: (keyId: string) =>
    request<{ user: UserProfile }>(`/api/account/security-keys/${encodeURIComponent(keyId)}`, {
      method: 'DELETE',
    }),
  generateBackupCodes: () =>
    request<{ codes: string[]; user: UserProfile }>('/api/account/backup-codes', {
      method: 'POST',
    }),
  disableAccount: () =>
    request<{ ok: boolean }>('/api/account/disable', {
      method: 'POST',
    }),
  deleteAccount: () =>
    request<{ ok: boolean }>('/api/account', {
      method: 'DELETE',
    }),
  getRestrictedAccounts: () =>
    request<{ blocked: PublicUser[]; ignored: PublicUser[] }>('/api/social/restricted'),
  updateRestrictedAccount: (payload: {
    userId: string;
    list: 'blocked' | 'ignored';
    action: 'add' | 'remove';
  }) =>
    request<{ blocked: PublicUser[]; ignored: PublicUser[]; user: UserProfile }>('/api/social/restricted', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getRestrictedAccounts: () =>
    request<{ blocked: PublicUser[]; ignored: PublicUser[] }>('/api/social/restricted'),
  updateRestrictedAccount: (payload: {
    userId: string;
    list: 'blocked' | 'ignored';
    action: 'add' | 'remove';
  }) =>
    request<{ blocked: PublicUser[]; ignored: PublicUser[]; user: UserProfile }>('/api/social/restricted', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Servers & Community
  getServers: () => request<{ servers: CommunityServer[] }>('/api/servers'),
  createServer: (payload: { name: string; description: string; category: string; accentColor: string }) =>
    request<{ server: CommunityServer }>('/api/servers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  joinServer: (serverId: string) =>
    request<{ server: CommunityServer }>(`/api/servers/${encodeURIComponent(serverId)}/join`, {
      method: 'POST',
    }),
  joinByCode: (inviteCode: string) =>
    request<{ server: CommunityServer }>('/api/servers/join-by-code', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    }),
  updateServer: (serverId: string, payload: { name?: string; description?: string; regenerateInvite?: boolean }) =>
    request<{ server: CommunityServer }>(`/api/servers/${encodeURIComponent(serverId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createChannel: (
    serverId: string,
    payload: { name: string; category: string; type: 'text' | 'announcement' | 'voice'; topic?: string }
  ) =>
    request<{ channel: CommunityServer['channels'][number] }>(
      `/api/servers/${encodeURIComponent(serverId)}/channels`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  getServerMembers: (serverId: string) =>
    request<{
      members: Array<PublicUser & { serverRole: { name: string; color: string } }>;
    }>(`/api/servers/${encodeURIComponent(serverId)}/members`),
  getChannelMessages: (serverId: string, channelId: string) =>
    request<{ messages: ChatMessage[] }>(
      `/api/servers/${encodeURIComponent(serverId)}/channels/${encodeURIComponent(channelId)}/messages`
    ),
  sendChannelMessage: (
    serverId: string,
    channelId: string,
    payload: {
      content: string;
      attachments?: Omit<MessageAttachment, 'id'>[];
      replyTo?: { authorName: string; content: string };
    }
  ) =>
    request<{ message: ChatMessage }>(
      `/api/servers/${encodeURIComponent(serverId)}/channels/${encodeURIComponent(channelId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  reactToMessage: (messageId: string, emoji: string) =>
    request<{ message: ChatMessage }>(`/api/messages/${encodeURIComponent(messageId)}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    }),

  // Friends
  getFriends: () =>
    request<{ friends: PublicUser[]; requests: FriendRequestItem[]; suggested: PublicUser[] }>('/api/friends'),
  sendFriendRequest: (username: string, note?: string) =>
    request<{ request: FriendRequestItem }>('/api/friends/request', {
      method: 'POST',
      body: JSON.stringify({ username, ...(note?.trim() ? { note: note.trim().slice(0, 120) } : {}) }),
    }),
  respondFriendRequest: (requestId: string, action: 'accept' | 'decline') =>
    request<{ ok: boolean }>(`/api/friends/${encodeURIComponent(requestId)}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),
  removeFriend: (friendId: string) =>
    request<{ ok: boolean }>(`/api/friends/${encodeURIComponent(friendId)}`, {
      method: 'DELETE',
    }),

  // Direct Messages
  getConversations: () => request<{ conversations: ConversationPreview[] }>('/api/conversations'),
  openConversation: (userId: string) =>
    request<{ conversation: ConversationPreview }>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),
  getDirectMessages: (conversationId: string) =>
    request<{ messages: ChatMessage[] }>(`/api/conversations/${encodeURIComponent(conversationId)}/messages`),
  sendDirectMessage: (
    conversationId: string,
    payload: { content: string; attachments?: Omit<MessageAttachment, 'id'>[] }
  ) =>
    request<{ message: ChatMessage }>(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Notifications
  getNotifications: () => request<{ notifications: NotificationItem[] }>('/api/notifications'),
  markAllNotificationsRead: () => request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),
  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),

  // Shop
  getShopCatalog: () => request<{ products: ShopProduct[]; stripeConfigured: boolean }>('/api/shop/catalog'),
  getShopHistory: () => request<{ orders: PurchaseOrder[] }>('/api/shop/history'),
  purchaseWithTokens: (productId: string) =>
    request<{ order: PurchaseOrder; user: UserProfile }>('/api/shop/purchase', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    }),
  createCheckoutSession: (productId: string) =>
    request<{
      mode: 'stripe' | 'stripe_test';
      checkoutUrl?: string;
      order?: PurchaseOrder;
      user?: UserProfile;
    }>('/api/shop/create-checkout-session', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    }),

  // Admin
  getAdminOverview: () => request<AdminOverview>('/api/admin/overview'),
  claimAdmin: (passcode: string) =>
    request<{ ok: boolean; verified: boolean }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  verifyAdmin: (passcode: string) =>
    request<{ ok: boolean; verified: boolean }>('/api/admin/verify', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  adminUpdateUser: (userId: string, payload: { isPremium?: boolean; tokenDelta?: number; role?: string }) =>
    request<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
