import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Coins,
  CreditCard,
  Crown,
  Heart,
  History,
  Menu,
  Palette,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type { PurchaseOrder, ShopProduct, UserProfile } from '../types';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { BottomSheet, EmptyState } from '../components/ui';

export function ShopPage({
  user,
  onUserUpdate,
  onNotify,
  onOpenDrawer,
}: {
  user: UserProfile;
  onUserUpdate: (next: UserProfile) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onOpenDrawer: () => void;
}) {
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [tab, setTab] = useState<'store' | 'history'>('store');
  const [category, setCategory] = useState<'all' | ShopProduct['category']>('all');
  const [selected, setSelected] = useState<ShopProduct | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const catRes = await api.getShopCatalog();
      setProducts(catRes.products);
      setStripeConfigured(catRes.stripeConfigured);
    } catch (err: any) {
      onNotify(err.message || 'Could not load shop catalog', 'error');
    }

    // Order history is optional: an older production API may not expose it yet.
    // It must never prevent the product catalog from rendering.
    try {
      const histRes = await api.getShopHistory();
      setOrders(histRes.orders);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const featured = useMemo(() => products.find((p) => p.featured), [products]);
  const filteredProducts = useMemo(
    () => products.filter((p) => (category === 'all' ? true : p.category === category)),
    [products, category]
  );

  const isOwned = (product: ShopProduct) =>
    user.ownedItems.includes(product.id) && (product.category === 'theme' || product.category === 'badge');

  const isWishlisted = (productId: string) => Boolean(user.wishlist?.includes(productId));

  const handleToggleWishlist = async (product: ShopProduct) => {
    const current = user.wishlist || [];
    const exists = current.includes(product.id);
    const next = exists ? current.filter((id) => id !== product.id) : [...current, product.id];
    try {
      const res = await api.updateProfile({ wishlist: next });
      onUserUpdate(res.user);
      onNotify(exists ? 'Removed from Wishlist' : 'Saved to Wishlist');
    } catch (err: any) {
      onNotify(err.message || 'Could not update Wishlist', 'error');
    }
  };

  const handleTokenPurchase = async (product: ShopProduct) => {
    setProcessingId(product.id);
    try {
      const res = await api.purchaseWithTokens(product.id);
      onUserUpdate(res.user);
      setOrders((prev) => [res.order, ...prev]);
      setSelected(null);
      onNotify(`Unlocked ${product.name}`);
    } catch (err: any) {
      onNotify(err.message || 'Purchase failed', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleStripeCheckout = async (product: ShopProduct) => {
    setProcessingId(product.id);
    try {
      const res = await api.createCheckoutSession(product.id);
      if (res.mode === 'stripe' && res.checkoutUrl) {
        window.location.assign(res.checkoutUrl);
        return;
      }
      if (res.user && res.order) {
        onUserUpdate(res.user);
        setOrders((prev) => [res.order!, ...prev]);
        setSelected(null);
        onNotify(`${product.name} activated (Test checkout mode)`);
      }
    } catch (err: any) {
      onNotify(err.message || 'Checkout failed', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const categoryIcon = (cat: ShopProduct['category']) => {
    switch (cat) {
      case 'premium':
        return Crown;
      case 'tokens':
        return Coins;
      case 'theme':
        return Palette;
      default:
        return Sparkles;
    }
  };

  return (
    <div className="h-full overflow-y-auto vexra-scroll vexra-page">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 lg:px-8 min-h-[calc(3.5rem+env(safe-area-inset-top,0px))] pt-safe bg-[var(--bg-glass)] backdrop-blur-xl border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open menu"
            className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-display font-bold text-lg text-[var(--text-primary)]">Shop</h1>
        </div>
        <div className="min-h-[36px] px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] tabular-nums">
          <Coins className="h-3.5 w-3.5 text-[var(--accent-text)]" />
          <span>{user.tokens.toLocaleString()} Tokens</span>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 lg:px-8 py-5 pb-nav-safe lg:pb-10 space-y-6 animate-vexra-in">
        {/* Wallet & Mode banner */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div>
            <div className="text-xs text-[var(--text-muted)]">VEXRA Token Balance</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-display font-bold text-[var(--text-primary)] tabular-nums">
                {user.tokens.toLocaleString()}
              </span>
              <span className="text-sm text-[var(--accent-text)] font-medium">Tokens</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {stripeConfigured
                ? 'Stripe Checkout is active for card purchases.'
                : 'Stripe test mode active — add STRIPE_SECRET_KEY in Secrets for live billing.'}
            </p>
          </div>
          <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTab('store')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'store' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              Store
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'history' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              History ({orders.length})
            </button>
          </div>
        </section>

        {tab === 'store' ? (
          <>
            {/* Featured Hero Product */}
            {featured && (
              <section className="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-[260px] bg-[#0e0e14]">
                  {featured.imageUrl && (
                    <img
                      src={featured.imageUrl}
                      alt={featured.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[var(--bg-surface)]/40" />
                </div>
                <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-center">
                  <div className="text-xs font-medium text-[var(--accent-text)]">Featured Membership</div>
                  <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--text-primary)] mt-1">
                    {featured.name}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-xl leading-relaxed">
                    {featured.description}
                  </p>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                    {featured.features.map((f) => (
                      <div key={f} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[var(--accent-text)] shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelected(featured)}
                      className="px-5 py-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {user.isPremium && user.premiumTier === 'plus'
                        ? 'View Plus details'
                        : `Get Plus · $${featured.priceUsd?.toFixed(2)}/mo`}
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Filter tabs */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {(
                [
                  { id: 'all', label: 'All items' },
                  { id: 'premium', label: 'Premium' },
                  { id: 'tokens', label: 'Tokens' },
                  { id: 'theme', label: 'Themes' },
                  { id: 'badge', label: 'Badges' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCategory(f.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    category === f.id
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-[var(--text-muted)]">Loading catalog…</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProducts.map((product) => {
                  const Icon = categoryIcon(product.category);
                  const owned = isOwned(product);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setSelected(product)}
                      className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 text-left flex flex-col justify-between hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] transition-all cursor-pointer"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="h-11 w-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className="text-xs text-[var(--text-muted)] capitalize">{product.subtitle}</span>
                        </div>
                        <h3 className="text-base font-display font-bold text-[var(--text-primary)] mt-4">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed line-clamp-2">
                          {product.description}
                        </p>
                      </div>
                      <div className="mt-5 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                          {owned
                            ? 'Owned'
                            : product.priceUsd
                              ? `$${product.priceUsd.toFixed(2)}`
                              : `${product.priceTokens?.toLocaleString()} Tokens`}
                        </span>
                        <span className="text-xs font-medium text-[var(--accent-text)]">
                          {owned ? 'View' : 'Details'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
            {orders.length === 0 ? (
              <EmptyState
                icon={History}
                title="No purchases yet"
                description="Completed token and Stripe transactions will appear here."
              />
            ) : (
              orders.map((order) => (
                <div key={order.id} className="px-4 sm:px-5 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {order.productName}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5 capitalize">
                      {order.paymentMethod === 'stripe_test'
                        ? 'Stripe test checkout'
                        : order.paymentMethod === 'stripe'
                          ? 'Stripe'
                          : 'VEXRA Tokens'}{' '}
                      · {formatRelativeTime(order.createdAt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                      {order.amountDisplay}
                    </div>
                    <div className="text-[11px] text-emerald-400 capitalize">{order.status}</div>
                  </div>
                </div>
              ))
            )}
          </section>
        )}
      </div>

      {/* Product Detail & Checkout Sheet */}
      <BottomSheet
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        subtitle={selected?.subtitle}
        footer={
          selected ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleToggleWishlist(selected)}
                aria-label={isWishlisted(selected.id) ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`min-h-[46px] min-w-[46px] rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isWishlisted(selected.id)
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-400'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
                }`}
              >
                <Heart className={`h-4 w-4 ${isWishlisted(selected.id) ? 'fill-current' : ''}`} />
              </button>
              <div className="flex-1 min-w-0">
                {isOwned(selected) ? (
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="w-full py-3 rounded-full bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-semibold cursor-pointer"
                  >
                    Already owned
                  </button>
                ) : selected.priceUsd ? (
                  <button
                    type="button"
                    disabled={processingId === selected.id}
                    onClick={() => handleStripeCheckout(selected)}
                    className="w-full py-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span className="truncate">
                      {processingId === selected.id
                        ? 'Processing…'
                        : stripeConfigured
                          ? `Checkout · $${selected.priceUsd.toFixed(2)}`
                          : `Test checkout · $${selected.priceUsd.toFixed(2)}`}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={processingId === selected.id || user.tokens < (selected.priceTokens || 0)}
                    onClick={() => handleTokenPurchase(selected)}
                    className="w-full py-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span className="truncate">
                      {processingId === selected.id
                        ? 'Unlocking…'
                        : user.tokens < (selected.priceTokens || 0)
                          ? `Need ${((selected.priceTokens || 0) - user.tokens).toLocaleString()} tokens`
                          : `Buy · ${selected.priceTokens?.toLocaleString()} Tokens`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ) : null
        }
      >
        {selected && (
          <div className="space-y-4">
            {selected.imageUrl && (
              <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] h-44">
                <img
                  src={selected.imageUrl}
                  alt={selected.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{selected.description}</p>
            <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[var(--text-primary)]">Included</div>
              {selected.features.map((f) => (
                <div key={f} className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
                  <Check className="h-4 w-4 text-[var(--accent-text)] shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
            {selected.priceUsd && !stripeConfigured && (
              <p className="text-xs text-[var(--text-muted)]">
                Payment runs in test mode until <span className="font-mono-tabular">STRIPE_SECRET_KEY</span> is configured on the server.
              </p>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
