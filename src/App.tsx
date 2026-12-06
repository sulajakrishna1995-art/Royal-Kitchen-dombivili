import { useEffect, useMemo, useState } from 'react';
import {
  Crown,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  MENU_CATEGORIES,
  MENU_ITEMS,
  type DietaryType,
  type MenuCategoryId,
  type MenuItem,
  type MenuVariant,
} from './data/menu';
import {
  KITCHEN_DISPLAY_PHONE,
  PACKING_CHARGE,
  buildWhatsAppUrl,
  type OrderMode,
} from './data/kitchenConfig';
import { MenuItemCard } from './components/MenuItemCard';
import { OrderBagDrawer, type CartItem } from './components/OrderBagDrawer';
import { PaymentQrCard } from './components/PaymentQrCard';
import { KitchenGeofenceMap } from './components/KitchenGeofenceMap';
import { SiteBackgroundLayer } from './components/SiteBackgroundLayer';

const LOGO_SRC = '/assets/aistudio/Royal_Kitchen.jpg_3877acf3.webp';

type CategoryFilter = 'all' | MenuCategoryId;
type DietaryFilter = 'all' | DietaryType;

const CATEGORY_FILTER_TABS: { id: CategoryFilter; label: string }[] = (
  [
    { id: 'all', label: 'All Menu' },
    { id: 'south-indian', label: 'South Indian' },
    { id: 'breads', label: 'Breads' },
    { id: 'rice', label: 'Rice & Biryani' },
    { id: 'curry', label: 'Curry & Bhaji' },
    { id: 'fast-foods', label: 'Fast Foods' },
    { id: 'beverages', label: 'Beverages' },
    { id: 'dessert', label: 'Dessert' },
  ] as { id: CategoryFilter; label: string }[]
).filter(
  (tab) => tab.id === 'all' || MENU_ITEMS.some((item) => item.category === tab.id)
);

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('all');
  const [orderMode, setOrderMode] = useState<OrderMode>('delivery');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const getItemKey = (itemId: string, variantId?: string) =>
    variantId ? `${itemId}__${variantId}` : itemId;

  const getCartQuantity = (itemId: string, variantId?: string) => {
    const key = getItemKey(itemId, variantId);
    return cart.find((entry) => entry.key === key)?.quantity ?? 0;
  };

  const handleAddToCart = (item: MenuItem, variant?: MenuVariant) => {
    const key = getItemKey(item.id, variant?.id);
    setCart((prev) => {
      const existing = prev.find((entry) => entry.key === key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity + 1 } : entry
        );
      }
      return [...prev, { key, item, variant, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (
    itemId: string,
    variantId: string | undefined,
    delta: number
  ) => {
    const key = getItemKey(itemId, variantId);
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.key === key
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((entry) => entry.key !== key));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const totalBagCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);
  const totalBagSubtotal = cart.reduce((sum, entry) => {
    const price = entry.variant ? entry.variant.price : entry.item.price;
    return sum + price * entry.quantity;
  }, 0);
  const totalBagPayable = totalBagCount > 0 ? totalBagSubtotal + PACKING_CHARGE : 0;

  const filteredSections = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return MENU_CATEGORIES.filter(
      (cat) => activeCategory === 'all' || cat.id === activeCategory
    )
      .map((category) => {
        const items = MENU_ITEMS.filter((item) => {
          if (item.category !== category.id) return false;
          if (dietaryFilter !== 'all' && item.dietary !== dietaryFilter) return false;
          if (!normalizedQuery) return true;
          const matchesName = item.name.toLowerCase().includes(normalizedQuery);
          const matchesDesc = item.description?.toLowerCase().includes(normalizedQuery);
          const matchesVariant = item.variants?.some((v) =>
            v.label.toLowerCase().includes(normalizedQuery)
          );
          return Boolean(matchesName || matchesDesc || matchesVariant);
        });
        return { category, items };
      })
      .filter((section) => section.items.length > 0);
  }, [activeCategory, dietaryFilter, searchQuery]);

  const totalVisibleItems = filteredSections.reduce(
    (sum, section) => sum + section.items.length,
    0
  );

  const jumpToCategory = (catId: CategoryFilter) => {
    setActiveCategory(catId);
    const el = document.getElementById('menu');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
    setDietaryFilter('all');
  };

  return (
    <div className="relative min-h-screen flex flex-col text-[#FAF9F6]">
      <SiteBackgroundLayer />

      <div className="relative z-10 min-h-screen flex flex-col bg-transparent">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* Strict 3-Zone Top Bar */}
        <header className="sticky top-0 z-40 bg-[#16100C]/80 backdrop-blur-md border-b border-white/15">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single-line Brand Title */}
            <a
              href="#top"
              className="font-display text-xl font-bold tracking-tight text-[#FAF9F6] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C16C] rounded"
            >
              Royal Kitchen
            </a>

            {/* Zone 2: 4 concise single-line nav links */}
            <nav
              aria-label="Primary"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#E5DDD0]"
            >
              <a
                href="#menu"
                onClick={() => setActiveCategory('all')}
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Menu
              </a>
              <a
                href="#menu"
                onClick={() => setActiveCategory('curry')}
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Curries
              </a>
              <a
                href="#menu"
                onClick={() => setActiveCategory('beverages')}
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Beverages
              </a>
              <a
                href="#location"
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Location
              </a>
            </nav>

            {/* Zone 3: 1 primary action */}
            <button
              type="button"
              onClick={() => setIsBagOpen(true)}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold tracking-wide text-[#1E140E] bg-[#FAF9F6] rounded-lg hover:bg-[#EFE7D6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C16C]"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>
                Order Bag
                {totalBagCount > 0 ? ` (${totalBagCount} · ₹${totalBagPayable})` : ''}
              </span>
            </button>
          </div>
        </header>

        <main id="top" className="flex-1">
          {/* Hero Section over Full-Website Photo / Video Background */}
          <section className="border-b border-white/15">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Logo Showcase Column */}
                <div className="lg:col-span-5 flex justify-center">
                  <div className="w-full max-w-[340px] bg-[#FAF9F6]/94 backdrop-blur-md border border-white/35 rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center shadow-[0_18px_46px_-18px_rgba(0,0,0,0.65)]">
                    {!logoFailed ? (
                      <img
                        src={LOGO_SRC}
                        alt="Royal Kitchen Official Logo"
                        referrerPolicy="no-referrer"
                        onError={() => setLogoFailed(true)}
                        className="w-full max-w-[260px] h-auto object-contain"
                      />
                    ) : (
                      <div className="w-full aspect-square flex flex-col items-center justify-center bg-[#FAF9F6] border border-[#E6E1D6] rounded-xl p-6 text-center">
                        <Crown className="w-12 h-12 text-[#8C7742] mb-3" aria-hidden="true" />
                        <span className="font-display text-2xl font-bold text-[#33251D]">
                          Royal Kitchen
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Editorial Title & Dombivli West Story Column */}
                <div className="lg:col-span-7 text-center lg:text-left">
                  <p className="text-xs sm:text-sm font-medium text-[#E6C97A] tracking-wide">
                    <span>Dombivli West, Thane</span>
                    <span aria-hidden="true" className="mx-2 text-white/40">·</span>
                    <span>Take-Away &amp; Home Delivery Only</span>
                  </p>

                  <h1
                    className="mt-3 font-display font-bold text-[#FAF9F6] tracking-tight leading-[1.12] text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
                    style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)' }}
                  >
                    Freshly Prepared Tiffin, Homestyle Curries &amp; Chai
                  </h1>

                  <p className="mt-4 text-base text-[#EAE2D6] leading-relaxed max-w-2xl mx-auto lg:mx-0">
                    Welcome to Royal Kitchen in Dombivli West. From steaming idlis, crisp butter and ghee dosas, and lacy appams with egg maffas to rich 250 g and 500 g curries, biryanis, Mumbai vada pav, and fresh mango shakes—every dish is cooked fresh to order.
                  </p>

                  <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                    <a
                      href="#menu"
                      onClick={() => setActiveCategory('all')}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 text-sm font-semibold text-[#1E140E] bg-[#E5C16C] rounded-lg hover:bg-[#F0CF7E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white shadow-lg"
                    >
                      <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
                      <span>Browse Complete Menu</span>
                    </a>
                    <a
                      href={buildWhatsAppUrl('Hi Royal Kitchen, I would like to place an order.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#256D3F]/95 border border-white/15 rounded-lg hover:bg-[#1E5933] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C16C]"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>WhatsApp {KITCHEN_DISPLAY_PHONE}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => jumpToCategory('curry')}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold text-[#FAF9F6] bg-black/40 backdrop-blur-sm border border-white/25 rounded-lg hover:bg-black/60 hover:border-white/45 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C16C]"
                    >
                      Chef Recommended Curries
                    </button>
                  </div>
                </div>
              </div>

              {/* 4-Column Summary Strip below Hero Split */}
              <div className="mt-12 pt-8 border-t border-white/15 grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <p className="text-xs font-medium text-[#D6CCBD]">Available Modes</p>
                  <p className="mt-1 text-sm font-semibold text-[#FAF9F6]">
                    Take-Away &amp; Home Delivery Only
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#D6CCBD]">WhatsApp &amp; Phone</p>
                  <a
                    href={buildWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-sm font-semibold text-[#8CE2A9] hover:underline tabular-nums"
                  >
                    {KITCHEN_DISPLAY_PHONE}
                  </a>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#D6CCBD]">Payment Accepted</p>
                  <a
                    href="#payment"
                    className="mt-1 inline-block text-sm font-semibold text-[#FAF9F6] hover:underline"
                  >
                    Google Pay / UPI &amp; Cash
                  </a>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#D6CCBD]">Kitchen Hours</p>
                  <p className="mt-1 text-sm font-semibold text-[#FAF9F6] tabular-nums">
                    7:30 AM – 10:30 PM Daily
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Complete Interactive Menu Catalog */}
          <section id="menu" className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/20">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C97A]">
                  Royal Kitchen · Dombivli West
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#FAF9F6] text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                  Complete Kitchen Menu
                </h2>
              </div>

              {/* Search, Order Mode & Dietary Controls */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <div className="relative flex-1 sm:w-64">
                  <Search
                    className="w-4 h-4 text-[#7A6D63] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search dosa, appam, kurma, tea..."
                    aria-label="Search menu items"
                    className="w-full min-h-[40px] pl-9 pr-8 py-2 text-sm bg-[#FAF9F6]/94 backdrop-blur-md border border-white/30 rounded-lg text-[#33251D] placeholder:text-[#7A6D63] focus:outline-none focus:border-[#E5C16C]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#665B54] hover:text-[#33251D]"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div
                  className="inline-flex items-center p-1 bg-black/45 backdrop-blur-md border border-white/20 rounded-lg shrink-0"
                  role="group"
                  aria-label="Select order mode (Take-Away or Home Delivery only)"
                >
                  {(
                    [
                      { id: 'delivery', label: 'Home Delivery' },
                      { id: 'takeaway', label: 'Take-Away' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setOrderMode(mode.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        orderMode === mode.id
                          ? 'bg-[#E5C16C] text-[#1E140E] shadow-sm'
                          : 'text-[#EAE2D6] hover:text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <div
                  className="inline-flex items-center p-1 bg-black/45 backdrop-blur-md border border-white/20 rounded-lg shrink-0"
                  role="group"
                  aria-label="Filter by dietary preference"
                >
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'veg', label: 'Pure Veg' },
                      { id: 'egg', label: 'Egg' },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setDietaryFilter(option.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        dietaryFilter === option.id
                          ? 'bg-[#FAF9F6] text-[#33251D] shadow-sm'
                          : 'text-[#EAE2D6] hover:text-white'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Menu Categories">
              {CATEGORY_FILTER_TABS.map((tab) => {
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(tab.id)}
                    className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C16C] ${
                      isActive
                        ? 'bg-[#E5C16C] text-[#1E140E] border-[#E5C16C]'
                        : 'bg-black/45 backdrop-blur-md text-[#FAF9F6] border-white/20 hover:bg-black/65 hover:border-white/40'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Menu Sections */}
            {totalVisibleItems === 0 ? (
              <div className="mt-10 bg-[#FAF9F6]/94 backdrop-blur-md border border-white/30 rounded-xl p-10 text-center">
                <h3 className="font-display text-xl font-semibold text-[#33251D]">
                  No matching dishes found
                </h3>
                <p className="mt-2 text-sm text-[#665B54]">
                  Try another search term or clear your category and dietary filters.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 min-h-[40px] px-5 py-2 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors"
                >
                  Show Full Menu
                </button>
              </div>
            ) : (
              <div className="mt-10 space-y-14">
                {filteredSections.map(({ category, items }) => (
                  <section key={category.id} aria-labelledby={`heading-${category.id}`}>
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-white/20">
                      <div>
                        <h3
                          id={`heading-${category.id}`}
                          className="font-display text-2xl font-semibold text-[#FAF9F6] drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]"
                        >
                          {category.title}
                        </h3>
                        <p className="mt-1 text-sm text-[#E0D6C6]">{category.subtitle}</p>
                      </div>
                      <span className="text-xs font-medium text-[#D6CCBD] tabular-nums whitespace-nowrap shrink-0">
                        {items.length} {items.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {items.map((item) => (
                        <MenuItemCard
                          key={item.id}
                          item={item}
                          getCartQuantity={getCartQuantity}
                          onAddToCart={handleAddToCart}
                          onUpdateQuantity={handleUpdateQuantity}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </section>

          {/* Location & Kitchen Info Section */}
          <section id="location" className="border-t border-white/15">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C97A]">
                    Take-Away &amp; Home Delivery Only
                  </p>
                  <h2 className="mt-1.5 font-display text-3xl font-bold text-[#FAF9F6] text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                    Royal Kitchen, Dombivli West
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-[#EAE2D6] leading-relaxed max-w-xl">
                    Serving Dombivli West exclusively via Take-Away counter pickup and Home Delivery (no dine-in seating). Enjoy fresh South Indian breakfast tiffins, crispy dosas, homestyle chapatis &amp; parottas, rich 250 g and 500 g curries, biryanis, snacks, and hot beverages every day.
                  </p>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5 pt-6 border-t border-white/15">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D6CCBD]">
                        <MapPin className="w-3.5 h-3.5 text-[#E6C97A]" aria-hidden="true" />
                        <span>Address</span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-[#FAF9F6] leading-relaxed">
                        Royal Kitchen
                        <br />
                        Dombivli West, Thane
                        <br />
                        Maharashtra 421202
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#D6CCBD]">
                        WhatsApp &amp; Phone Orders
                      </p>
                      <div className="mt-1.5 space-y-2">
                        <p className="text-sm font-semibold text-[#FAF9F6] tabular-nums">
                          {KITCHEN_DISPLAY_PHONE}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={buildWhatsAppUrl('Hi Royal Kitchen, I would like to place an order.')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#256D3F] rounded-lg hover:bg-[#1E5933] transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>WhatsApp Chat</span>
                          </a>
                          <a
                            href={`tel:${KITCHEN_DISPLAY_PHONE.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FAF9F6] bg-black/40 backdrop-blur-sm border border-white/25 rounded-lg hover:bg-black/60 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Call Kitchen</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div id="payment" className="mt-6">
                    <PaymentQrCard fulfillment={orderMode} />
                  </div>
                </div>

                <div id="geofence" className="lg:col-span-6">
                  <KitchenGeofenceMap />
                </div>
              </div>

              <div className="mt-8 bg-[#16100C]/65 backdrop-blur-md border border-white/20 rounded-xl p-6 sm:p-8">
                <h3 className="font-display text-xl font-semibold text-[#FAF9F6]">
                  Quick Menu Directory
                </h3>
                <p className="mt-1 text-sm text-[#D6CCBD]">
                  Jump directly to any section of the Royal Kitchen menu.
                </p>
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {MENU_CATEGORIES.filter((cat) =>
                    MENU_ITEMS.some((i) => i.category === cat.id)
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => jumpToCategory(cat.id)}
                      className="text-left px-3.5 py-2.5 bg-[#FAF9F6]/92 border border-white/30 rounded-lg hover:bg-white hover:border-[#E5C16C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C16C]"
                    >
                      <span className="block text-sm font-semibold text-[#33251D] truncate">
                        {cat.title.replace('Recommended for You — ', '')}
                      </span>
                      <span className="block text-xs text-[#665B54] tabular-nums mt-0.5">
                        {MENU_ITEMS.filter((i) => i.category === cat.id).length} items
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Clean Minimal Footer */}
        <footer className="border-t border-white/15 bg-[#16100C]/80 backdrop-blur-md pb-20 md:pb-0">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#D6CCBD]">
            <p>
              © {new Date().getFullYear()} Royal Kitchen · Dombivli West. All menu prices in INR (₹).
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#8CE2A9] hover:underline"
              >
                WhatsApp: {KITCHEN_DISPLAY_PHONE}
              </a>
              <a href="#payment" className="hover:text-white transition-colors">
                Google Pay QR
              </a>
              <a href="#top" className="hover:text-white transition-colors">
                Back to Top
              </a>
              <a href="#menu" className="hover:text-white transition-colors">
                Full Menu
              </a>
              <button
                type="button"
                onClick={() => setIsBagOpen(true)}
                className="hover:text-white transition-colors"
              >
                Order Bag
              </button>
            </div>
          </div>
        </footer>

        {/* Compact Mobile Sticky Bag Bar (only shown when items added, well under 15% height) */}
        {totalBagCount > 0 && !isBagOpen && (
          <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#1C1410]/95 backdrop-blur-md text-[#FAF9F6] px-4 py-2.5 border-t border-white/20 flex items-center justify-between gap-3">
            <div className="text-xs">
              <span className="font-semibold tabular-nums">
                {totalBagCount} {totalBagCount === 1 ? 'item' : 'items'}
              </span>
              <span aria-hidden="true" className="mx-1.5 text-white/40">·</span>
              <span className="font-semibold tabular-nums">₹{totalBagPayable}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsBagOpen(true)}
              className="min-h-[36px] px-4 py-1.5 text-xs font-semibold bg-[#E5C16C] text-[#1E140E] rounded-md whitespace-nowrap shrink-0"
            >
              View Order Bag
            </button>
          </div>
        )}

        {/* Slide-Over Order Bag Drawer */}
        <OrderBagDrawer
          isOpen={isBagOpen}
          onClose={() => setIsBagOpen(false)}
          items={cart}
          orderMode={orderMode}
          onOrderModeChange={setOrderMode}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
        />
      </div>
    </div>
  );
}

