import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ClipboardList,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingCart,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Logo } from './Logo';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { cn } from '../utils/format';

interface NavbarProps {
  onOpenSearch?: () => void;
}

export function Navbar({ onOpenSearch }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const accountRef = useRef<HTMLDivElement>(null);
  const shopRef = useRef<HTMLDivElement>(null);

  const cartCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const { user, session, profile, role, signOut } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const isAuthenticated = Boolean(user && session);
  const isAdmin = role === 'admin';
  const customerName =
    profile?.full_name ||
    (typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '') ||
    user?.email?.split('@')[0] ||
    'Account';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
    setShopOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
      if (shopRef.current && !shopRef.current.contains(target)) {
        setShopOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setAccountOpen(false);
    setMobileOpen(false);
    // Leave protected routes before clearing auth state so ProtectedRoute does not redirect to /login
    navigate('/');
    await signOut();
    showToast({
      title: 'Signed Out',
      description: 'You have been signed out of your MSP FURNITURES account.',
      type: 'info',
    });
  };

  const handleSearchClick = () => {
    if (onOpenSearch) {
      onOpenSearch();
    } else {
      navigate('/shop');
    }
  };

  const isLandingPage = location.pathname === '/';
  const isAtHeroTop = isLandingPage && !scrolled;
  const isShopRoute =
    location.pathname.startsWith('/shop') ||
    location.pathname.startsWith('/product') ||
    location.pathname.startsWith('/collections') ||
    location.pathname.startsWith('/custom-furniture');

  const scrollTextHalo =
    '[text-shadow:0_1px_12px_rgba(250,244,236,0.98),0_0_5px_rgba(250,244,236,0.95)]';
  const underlineColorClass = isAtHeroTop ? 'bg-[#1C1410]' : 'bg-[#7D3F1C]';

  const navLinkClass = (isActive: boolean) =>
    cn(
      'relative px-2 py-1.5 text-sm font-medium transition-colors duration-200 whitespace-nowrap',
      isAtHeroTop
        ? isActive
          ? 'text-[#1C1410] font-semibold'
          : 'text-[#3A2213]/85 hover:text-[#1C1410]'
        : cn(
            scrollTextHalo,
            isActive
              ? 'text-[#7D3F1C] font-semibold'
              : 'text-[#28160B] hover:text-[#7D3F1C]'
          )
    );

  return (
    <header
      className={cn(
        'z-50 transition-colors duration-300',
        isAtHeroTop
          ? 'bg-transparent'
          : 'bg-[#FAF4EC]/95 backdrop-blur-md border-b border-[#E5D5C1]/50',
        isLandingPage ? 'fixed top-0 inset-x-0' : 'sticky top-0'
      )}
    >
      <div className="relative z-10 editorial-container">
        <div className="flex items-center justify-between h-18 lg:h-20 py-2.5 gap-4">
          {/* Left: Brand Logo */}
          <Logo
            variant="dark"
            className={
              isAtHeroTop
                ? undefined
                : '[filter:drop-shadow(0_1px_10px_rgba(250,244,236,0.95))]'
            }
          />

          {/* Center: Primary Navigation */}
          <nav
            aria-label="Main Navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-7"
          >
            <NavLink to="/" end className={({ isActive }) => navLinkClass(isActive)}>
              {({ isActive }) => (
                <>
                  <span>Home</span>
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className={cn(
                        'absolute left-1 right-1 -bottom-0.5 h-[2px] rounded-full',
                        underlineColorClass
                      )}
                    />
                  )}
                </>
              )}
            </NavLink>

            {/* Shop with Dropdown */}
            <div ref={shopRef} className="relative flex items-center">
              <div
                className={cn(
                  'relative inline-flex items-center gap-1 px-2 py-1.5 transition-colors duration-200',
                  navLinkClass(isShopRoute && !location.search.includes('category='))
                )}
              >
                <Link to="/shop" className="text-sm font-medium whitespace-nowrap">
                  Shop
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setShopOpen((prev) => !prev);
                  }}
                  aria-label="Toggle Shop menu"
                  aria-expanded={shopOpen}
                  className="p-0.5 rounded-full focus:outline-none transition-colors hover:bg-walnut/10"
                >
                  <ChevronDown
                    className={cn('w-3.5 h-3.5 transition-transform', shopOpen && 'rotate-180')}
                  />
                </button>
                {isShopRoute && !location.search.includes('category=') && (
                  <motion.span
                    layoutId="desktop-nav-active-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={cn(
                      'absolute left-1 right-1 -bottom-0.5 h-[2px] rounded-full',
                      underlineColorClass
                    )}
                  />
                )}
              </div>

              <AnimatePresence>
                {shopOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-0 top-full mt-2.5 w-56 rounded-xl bg-white border border-beige shadow-elevated py-2 text-sm z-50"
                  >
                    <Link
                      to="/shop"
                      className="block px-4 py-2 text-chocolate hover:bg-cream hover:text-walnut transition-colors"
                    >
                      All Handcrafted Furniture
                    </Link>
                    <Link
                      to="/shop?featured=true"
                      className="block px-4 py-2 text-chocolate hover:bg-cream hover:text-walnut transition-colors"
                    >
                      Featured Pieces
                    </Link>
                    <Link
                      to="/collections"
                      className="block px-4 py-2 text-chocolate hover:bg-cream hover:text-walnut transition-colors"
                    >
                      Showroom Collections
                    </Link>
                    <Link
                      to="/custom-furniture"
                      className="block px-4 py-2 text-walnut font-medium hover:bg-cream transition-colors border-t border-beige mt-1 pt-2.5"
                    >
                      Request Custom Furniture
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <NavLink to="/our-story" className={({ isActive }) => navLinkClass(isActive)}>
              {({ isActive }) => (
                <>
                  <span>Our Story</span>
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className={cn(
                        'absolute left-1 right-1 -bottom-0.5 h-[2px] rounded-full',
                        underlineColorClass
                      )}
                    />
                  )}
                </>
              )}
            </NavLink>

            <NavLink to="/about" className={({ isActive }) => navLinkClass(isActive)}>
              {({ isActive }) => (
                <>
                  <span>About Us</span>
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className={cn(
                        'absolute left-1 right-1 -bottom-0.5 h-[2px] rounded-full',
                        underlineColorClass
                      )}
                    />
                  )}
                </>
              )}
            </NavLink>

            <NavLink to="/contact" className={({ isActive }) => navLinkClass(isActive)}>
              {({ isActive }) => (
                <>
                  <span>Contact</span>
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className={cn(
                        'absolute left-1 right-1 -bottom-0.5 h-[2px] rounded-full',
                        underlineColorClass
                      )}
                    />
                  )}
                </>
              )}
            </NavLink>
          </nav>

          {/* Right: Search, Wishlist, Cart & Login / Account */}
          <div className="flex items-center gap-2 sm:gap-3.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={handleSearchClick}
              aria-label="Open product search"
              className={cn(
                'p-2 rounded-full transition-colors',
                isAtHeroTop
                  ? 'text-[#28160B] hover:text-[#7D3F1C] hover:bg-walnut/10'
                  : 'text-[#3B2213] hover:text-[#7D3F1C] hover:bg-walnut/10 [filter:drop-shadow(0_1px_10px_rgba(250,244,236,0.95))]'
              )}
            >
              <Search className="w-5 h-5" />
            </motion.button>

            {(isAuthenticated || wishlistCount > 0) && (
              <Link
                to="/wishlist"
                aria-label={`Wishlist with ${wishlistCount} items`}
                className={cn(
                  'relative hidden sm:inline-flex p-2 rounded-full transition-colors',
                  isAtHeroTop
                    ? 'text-[#28160B] hover:text-[#7D3F1C] hover:bg-walnut/10'
                    : 'text-[#3B2213] hover:text-[#7D3F1C] hover:bg-walnut/10 [filter:drop-shadow(0_1px_10px_rgba(250,244,236,0.95))]'
                )}
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E3B469] text-[#302017] text-[10px] font-bold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>
            )}

            <Link
              to="/cart"
              aria-label={`Shopping cart with ${cartCount} items`}
              className={cn(
                'relative p-2 rounded-full transition-colors',
                isAtHeroTop
                  ? 'text-[#28160B] hover:text-[#7D3F1C] hover:bg-walnut/10'
                  : 'text-[#3B2213] hover:text-[#7D3F1C] hover:bg-walnut/10 [filter:drop-shadow(0_1px_10px_rgba(250,244,236,0.95))]'
              )}
            >
              <ShoppingCart className="w-5 h-5" />
              <motion.span
                key={cartCount}
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                className="absolute top-0.5 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D13B2C] text-white text-[10px] font-bold flex items-center justify-center shadow-sm"
              >
                {cartCount}
              </motion.span>
            </Link>

            {isAuthenticated ? (
              <div ref={accountRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-label="User Account Menu"
                  aria-expanded={accountOpen}
                  className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-[#4E301E] hover:bg-[#5E3A24] border border-[#C59857]/50 text-sm text-[#F8F5EF] transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-[#E3B469] text-[#302017] text-xs font-bold flex items-center justify-center uppercase">
                    {customerName.charAt(0)}
                  </span>
                  <span className="font-medium max-w-[110px] truncate">{customerName}</span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 text-[#E3B469] transition-transform',
                      accountOpen && 'rotate-180'
                    )}
                  />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      role="menu"
                      className="absolute right-0 mt-2.5 w-64 rounded-xl bg-white border border-beige shadow-elevated overflow-hidden z-50"
                    >
                      <div className="px-4 py-3 bg-cream/90 border-b border-beige">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-serif text-sm font-semibold text-chocolate truncate">
                            {customerName}
                          </p>
                          {isAdmin && (
                            <span className="px-2 py-0.5 rounded-full bg-gold/25 text-walnut text-[10px] font-bold uppercase tracking-wider">
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-chocolate/65 truncate">{user?.email}</p>
                      </div>

                      <div className="py-1.5 text-sm">
                        {isAdmin && (
                          <Link
                            to="/admin"
                            role="menuitem"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-walnut font-semibold bg-beige/40 hover:bg-beige/70 transition-colors border-b border-beige"
                          >
                            <LayoutDashboard className="w-4 h-4 text-gold-dark" />
                            <span>Admin Dashboard</span>
                          </Link>
                        )}
                        <Link
                          to="/profile"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-chocolate hover:bg-cream transition-colors"
                        >
                          <User className="w-4 h-4 text-walnut" />
                          <span>My Account</span>
                        </Link>
                        <Link
                          to="/orders"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-chocolate hover:bg-cream transition-colors"
                        >
                          <Package className="w-4 h-4 text-walnut" />
                          <span>My Orders</span>
                        </Link>
                        <Link
                          to="/wishlist"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-chocolate hover:bg-cream transition-colors"
                        >
                          <Heart className="w-4 h-4 text-walnut" />
                          <span>Wishlist ({wishlistCount})</span>
                        </Link>
                        <Link
                          to="/enquiries"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-chocolate hover:bg-cream transition-colors"
                        >
                          <ClipboardList className="w-4 h-4 text-walnut" />
                          <span>Custom Enquiries</span>
                        </Link>
                      </div>

                      <div className="border-t border-beige p-1.5">
                        <button
                          type="button"
                          onClick={handleLogout}
                          role="menuitem"
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-red-800 hover:bg-red-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className={cn(
                    'inline-flex items-center justify-center px-6 py-1.5 rounded-full text-sm font-semibold shadow-sm transition-all duration-200',
                    isAtHeroTop
                      ? 'bg-[#3B2213] hover:bg-[#27150B] text-[#FAF5EE]'
                      : 'bg-[#7D3F1C] hover:bg-[#5B3826] text-[#FAF5EE]'
                  )}
                >
                  Login
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close mobile menu' : 'Open mobile menu'}
              aria-expanded={mobileOpen}
              className={cn(
                'lg:hidden p-2 rounded-full transition-colors',
                isAtHeroTop
                  ? 'text-[#28160B] hover:bg-walnut/10'
                  : 'text-[#3B2213] hover:bg-walnut/10 [filter:drop-shadow(0_1px_10px_rgba(250,244,236,0.95))]'
              )}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden overflow-hidden border-t border-[#E5D5C1] bg-[#FAF4EC] text-chocolate shadow-elevated"
          >
            <nav
              aria-label="Mobile Navigation"
              className="editorial-container py-5 flex flex-col gap-1"
            >
              {isAuthenticated && (
                <div className="px-4 py-3 mb-2 rounded-xl bg-white border border-beige flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-walnut text-cream text-sm font-semibold flex items-center justify-center uppercase shrink-0">
                    {customerName.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-serif text-sm font-semibold text-chocolate truncate">
                      {customerName}
                    </p>
                    <p className="text-xs text-chocolate/65 truncate">{user?.email}</p>
                  </div>
                </div>
              )}

              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  cn(
                    'px-4 py-2.5 rounded-md text-sm font-medium transition-colors',
                    isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                  )
                }
              >
                Home
              </NavLink>
              <NavLink
                to="/shop"
                className={({ isActive }) =>
                  cn(
                    'px-4 py-2.5 rounded-md text-sm font-medium transition-colors',
                    isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                  )
                }
              >
                Shop
              </NavLink>
              <NavLink
                to="/our-story"
                className={({ isActive }) =>
                  cn(
                    'px-4 py-2.5 rounded-md text-sm font-medium transition-colors',
                    isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                  )
                }
              >
                Our Story
              </NavLink>
              <NavLink
                to="/custom-furniture"
                className={({ isActive }) =>
                  cn(
                    'px-4 py-2.5 rounded-md text-sm font-medium transition-colors',
                    isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                  )
                }
              >
                Custom Furniture
              </NavLink>
              <NavLink
                to="/about"
                className={({ isActive }) =>
                  cn(
                    'px-4 py-2.5 rounded-md text-sm font-medium transition-colors',
                    isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                  )
                }
              >
                About Us
              </NavLink>
              <NavLink
                to="/contact"
                className={({ isActive }) =>
                  cn(
                    'px-4 py-2.5 rounded-md text-sm font-medium transition-colors',
                    isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                  )
                }
              >
                Contact
              </NavLink>
              <NavLink
                to="/wishlist"
                className={({ isActive }) =>
                  cn(
                    'px-4 py-2.5 rounded-md text-sm font-medium transition-colors flex items-center justify-between',
                    isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                  )
                }
              >
                <span>Wishlist</span>
                <span className="text-xs font-semibold">{wishlistCount}</span>
              </NavLink>
              <NavLink
                to="/cart"
                className={({ isActive }) =>
                  cn(
                    'px-4 py-2.5 rounded-md text-sm font-medium transition-colors flex items-center justify-between',
                    isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                  )
                }
              >
                <span>Cart</span>
                <span className="text-xs font-semibold">{cartCount}</span>
              </NavLink>

              {isAuthenticated ? (
                <>
                  <div className="my-2 border-t border-beige pt-2 space-y-1">
                    {isAdmin && (
                      <NavLink
                        to="/admin"
                        className="flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold text-walnut bg-beige/40"
                      >
                        <LayoutDashboard className="w-4 h-4 text-gold-dark" />
                        <span>Admin Dashboard</span>
                      </NavLink>
                    )}
                    <NavLink
                      to="/profile"
                      className="flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-chocolate hover:bg-beige/50"
                    >
                      <User className="w-4 h-4 text-walnut" />
                      <span>My Account</span>
                    </NavLink>
                    <NavLink
                      to="/orders"
                      className="flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-chocolate hover:bg-beige/50"
                    >
                      <Package className="w-4 h-4 text-walnut" />
                      <span>My Orders</span>
                    </NavLink>
                    <NavLink
                      to="/enquiries"
                      className="flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-chocolate hover:bg-beige/50"
                    >
                      <ClipboardList className="w-4 h-4 text-walnut" />
                      <span>Custom Enquiries</span>
                    </NavLink>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 px-4 py-3 rounded-md bg-white border border-red-200 text-red-800 text-sm font-medium flex items-center justify-center gap-2 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <div className="mt-3 pt-3 border-t border-beige grid grid-cols-2 gap-3">
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md border border-walnut/30 text-sm font-medium text-chocolate hover:bg-beige/60"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login</span>
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-walnut text-cream text-sm font-medium hover:bg-chocolate"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Register</span>
                  </Link>
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
