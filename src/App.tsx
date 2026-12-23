import { useCallback, useEffect, useState } from 'react';
import { Bell, Coins, Menu } from 'lucide-react';
import type { DashboardPayload, NavPage, UserProfile } from './types';
import { api, getAuthToken, initializeAuthToken, setAuthToken } from './lib/api';
import { ToastStack, type ToastItem, VexraLogo } from './components/ui';
import { DesktopNavRail, GlobalAppDrawer, MobileBottomNav } from './components/AppNavigation';
import { DashboardPage } from './pages/DashboardPage';
import { CommunityPage } from './pages/CommunityPage';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ShopPage } from './pages/ShopPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(null);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const syncTheme = useCallback((profile: UserProfile | null) => {
    const root = document.documentElement;
    root.classList.remove('theme-midnight', 'theme-light', 'reduced-motion');
    const theme = profile?.settings?.theme || 'obsidian';
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('theme-light');
    } else {
      root.classList.add('dark');
      if (theme === 'midnight') {
        root.classList.add('theme-midnight');
      }
    }
    if (profile?.settings?.reducedMotion) {
      root.classList.add('reduced-motion');
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.getDashboard();
      setDashboard(res);
      setUser(res.user);
      setUnreadMessages(res.stats.unreadMessages);
      setUnreadNotifications(res.stats.unreadNotifications);
      syncTheme(res.user);
    } catch {
      // handled on boot/user action
    }
  }, [syncTheme]);

  useEffect(() => {
    // Restore only a previously authenticated VEXRA session. This never creates a demo account.
    let active = true;
    const restoreSession = async () => {
      try { await initializeAuthToken(); } catch { /* Fail closed if secure storage cannot be read. */ }
      if (!getAuthToken()) { if (active) setBooting(false); return; }
      try {
        const session = await api.me();
        if (!active) return;
        setUser(session.user);
        syncTheme(session.user);
        const data = await api.getDashboard();
        if (!active) return;
        setDashboard(data);
        setUser(data.user);
        setUnreadMessages(data.stats.unreadMessages);
        setUnreadNotifications(data.stats.unreadNotifications);
      } catch {
        await setAuthToken(null);
        if (active) { setUser(null); setDashboard(null); }
      } finally { if (active) setBooting(false); }
    };
    void restoreSession();
    return () => { active = false; };
  }, [syncTheme]);

  useEffect(() => {
    if (!user) return;
    syncTheme(user);
  }, [user, syncTheme]);

  useEffect(() => {
    if (activePage === 'dashboard' && user) {
      loadDashboard();
    }
  }, [activePage, user, loadDashboard]);

  const handleUserUpdate = useCallback(
    (next: UserProfile) => {
      setUser(next);
      syncTheme(next);
      setDashboard((prev) => (prev ? { ...prev, user: next } : prev));
    },
    [syncTheme]
  );

  const handleNavigate = useCallback((page: NavPage, targetId?: string) => {
    if (page === 'community' && targetId) {
      setSelectedServerId(targetId);
    }
    if (page === 'messages' && targetId) {
      setSelectedConvId(targetId);
    }
    setActivePage(page);
  }, []);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore if already expired
    }
    await setAuthToken(null);
    setUser(null);
    setDashboard(null);
    setActivePage('dashboard');
    notify('Signed out', 'info');
  };

  const handleAuthenticated = async (token: string, authedUser: UserProfile) => {
    await setAuthToken(token);
    setUser(authedUser);
    syncTheme(authedUser);
    setActivePage('dashboard');
    await loadDashboard();
    notify(`Signed in as ${authedUser.displayName}`);
  };

  if (booting) {
    return (
      <div className="h-dvh-app w-full flex flex-col items-center justify-center bg-[var(--bg-canvas)] gap-4">
        <VexraLogo size={46} />
        <div className="text-sm font-medium text-[var(--text-muted)]">Loading VEXRA…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthPage onAuthenticated={handleAuthenticated} />
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  return (
    <div className="h-dvh-app w-full flex overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {activePage !== 'messages' && activePage !== 'friends' && (
        <DesktopNavRail
          activePage={activePage}
          onNavigate={handleNavigate}
          user={user}
          unreadMessages={unreadMessages}
          unreadNotifications={unreadNotifications}
          onOpenAdmin={() => handleNavigate('admin')}
        />
      )}

      
      {activePage === 'dashboard' && <div className="lg:hidden fixed top-0 left-0 right-0 z-40 pt-safe bg-[var(--bg-glass)] backdrop-blur-xl border-b border-[var(--border-subtle)]">
        <header className="h-14 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open menu" className="h-10 w-8 flex items-center justify-center text-[var(--text-secondary)]">
              <Menu className="h-6 w-6" />
            </button>
            <VexraLogo size={36} />
            <span className="font-display font-bold text-xl tracking-tight">VEXRA</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="h-11 px-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center gap-2 text-sm font-medium">
              <Coins className="h-5 w-5 text-[var(--accent-text)]" />
              <span className="tabular-nums">{user.tokens.toLocaleString()}</span>
            </div>
            <button type="button" onClick={() => handleNavigate('notifications')} aria-label="Notifications" className="h-10 w-9 flex items-center justify-center text-[var(--text-secondary)] relative">
              <Bell className="h-6 w-6" />
              {unreadNotifications > 0 && <span className="absolute top-1 right-0 h-2 w-2 rounded-full bg-rose-500" />}
            </button>
          </div>
        </header>
      </div>}

      <main className={`flex-1 min-w-0 h-full overflow-hidden ${activePage === 'dashboard' ? 'pt-[calc(3.5rem+env(safe-area-inset-top,0px))]' : 'pt-0'} lg:pt-0`}>
        {activePage === 'dashboard' && dashboard && (
          <DashboardPage
            data={dashboard}
            onNavigate={handleNavigate}
            onOpenDrawer={() => setDrawerOpen(true)}
            onOpenServer={(serverId) => {
              setSelectedServerId(serverId);
              setActivePage('community');
            }}
            onOpenConversation={(convId) => {
              setSelectedConvId(convId);
              setActivePage('messages');
            }}
          />
        )}

        {activePage === 'community' && (
          <CommunityPage
            user={user}
            initialServerId={selectedServerId}
            onUserUpdate={handleUserUpdate}
            onNotify={notify}
            onOpenMessages={() => handleNavigate('messages')}
            onOpenAppDrawer={() => setDrawerOpen(true)}
            onMessageUser={async (targetUserId) => {
              try {
                const res = await api.openConversation(targetUserId);
                setSelectedConvId(res.conversation.id);
                setActivePage('messages');
              } catch (err: any) {
                notify(err.message || 'Could not open conversation', 'error');
              }
            }}
          />
        )}

        {(activePage === 'messages' || activePage === 'friends') && (
          <MessagesPage
            user={user}
            initialMode={activePage === 'friends' ? 'friends' : 'messages'}
            initialConversationId={selectedConvId}
            onNotify={notify}
            onOpenDrawer={() => setDrawerOpen(true)}
            onUnreadChange={setUnreadMessages}
            onOpenServer={(serverId) => handleNavigate('community', serverId || undefined)}
            onOpenProfile={() => handleNavigate('profile')}
          />
        )}

        {activePage === 'notifications' && (
          <NotificationsPage
            onOpenDrawer={() => setDrawerOpen(true)}
            onNavigate={handleNavigate}
            onNotify={notify}
            onUnreadChange={setUnreadNotifications}
          />
        )}

        {activePage === 'shop' && (
          <ShopPage
            user={user}
            onUserUpdate={handleUserUpdate}
            onNotify={notify}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        )}

        {activePage === 'profile' && (
          <ProfilePage
            user={user}
            onUserUpdate={handleUserUpdate}
            onNavigate={handleNavigate}
            onNotify={notify}
            onOpenDrawer={() => setDrawerOpen(true)}
            unreadNotifications={unreadNotifications}
            onMessageUser={async (targetUserId) => {
              try {
                const res = await api.openConversation(targetUserId);
                setSelectedConvId(res.conversation.id);
                setActivePage('messages');
              } catch (err: any) {
                notify(err.message || 'Could not open conversation', 'error');
              }
            }}
          />
        )}

        {activePage === 'settings' && (
          <SettingsPage
            user={user}
            onUserUpdate={handleUserUpdate}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            onNotify={notify}
            onOpenDrawer={() => setDrawerOpen(true)}
            unreadNotifications={unreadNotifications}
          />
        )}

        {activePage === 'admin' && (
          <AdminPage
            onOpenDrawer={() => setDrawerOpen(true)}
            onNotify={notify}
            onRefreshCurrentUser={loadDashboard}
          />
        )}
      </main>

      {activePage !== 'messages' && activePage !== 'friends' && (
        <MobileBottomNav
          activePage={activePage}
          onNavigate={handleNavigate}
          unreadMessages={unreadMessages}
          unreadNotifications={unreadNotifications}
          user={user}
        />
      )}

      <GlobalAppDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activePage={activePage}
        onNavigate={handleNavigate}
        user={user}
        unreadMessages={unreadMessages}
        unreadNotifications={unreadNotifications}
        onLogout={handleLogout}
      />

      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  );
}
