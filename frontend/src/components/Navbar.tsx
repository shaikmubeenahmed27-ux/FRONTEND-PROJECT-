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
  ShoppingBag,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Logo } from './Logo';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { getCustomerDisplayName, useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { cn } from '../utils/format';

interface NavbarProps {
  onOpenSearch: () => void;
}

const PRIMARY_NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/collections', label: 'Collections' },
  { to: '/custom-furniture', label: 'Custom Furniture' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function Navbar({ onOpenSearch }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  const { user, session, profile, role, signOut } = useAuthStore();
  const isAuthenticated = Boolean(user && session);
  const isAdmin = isAuthenticated && role === 'admin';
  const customerName = getCustomerDisplayName(user, profile);

  const cartItems = useCartStore((s) => s.items);
  const wishlistItems = useWishlistStore((s) => s.items);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlistItems.length;
  const showToast = useToastStore((s) => s.showToast);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    window.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      window.removeEventListener('keydown', onEscape);
    };
  }, []);

  const handleLogout = async () => {
    setAccountOpen(false);
    setMobileOpen(false);
    await signOut();
    showToast({
      title: 'Signed out',
      description: 'You have been logged out of your MSP FURNITURES account.',
      type: 'info',
    });
    navigate('/');
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-300 border-b',
        scrolled
          ? 'bg-cream/95 backdrop-blur-md border-beige shadow-sm'
          : 'bg-cream/90 backdrop-blur-sm border-beige/60'
      )}
    >
      <div className="editorial-container">
        <div className="flex items-center justify-between h-20 gap-3">
          {/* Left: Brand Logo */}
          <Logo showTagline className="shrink-0" />

          {/* Center Navigation (Accessible to Guests & Registered Customers) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-6"
          >
            {PRIMARY_NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative py-1 text-sm font-medium tracking-wide transition-colors duration-200 whitespace-nowrap',
                    isActive ? 'text-walnut' : 'text-chocolate/80 hover:text-walnut'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{link.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-indicator"
                        className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-gold rounded-full"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search furniture"
              className="p-2 rounded-full text-chocolate hover:bg-beige/70 hover:text-walnut transition-colors"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <NavLink
              to="/wishlist"
              aria-label={`Wishlist (${wishlistCount} items)`}
              className={({ isActive }) =>
                cn(
                  'relative p-2 rounded-full transition-colors',
                  isActive
                    ? 'bg-beige text-walnut'
                    : 'text-chocolate hover:bg-beige/70 hover:text-walnut'
                )
              }
            >
              <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-white text-[10px] font-semibold flex items-center justify-center leading-none">
                  {wishlistCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/cart"
              aria-label={`Shopping Cart (${cartCount} items)`}
              className={({ isActive }) =>
                cn(
                  'relative inline-flex items-center gap-1.5 px-2.5 py-2 rounded-full text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-beige text-walnut'
                    : 'text-chocolate hover:bg-beige/70 hover:text-walnut'
                )
              }
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden xl:inline text-xs">Cart</span>
              {cartCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-walnut text-cream text-[10px] font-semibold flex items-center justify-center leading-none">
                  {cartCount}
                </span>
              )}
            </NavLink>

            {/* User Account Icon / Dropdown */}
            <div className="relative hidden lg:block" ref={dropdownRef}>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="User Account Menu"
                  className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-beige bg-white hover:bg-beige/40 text-xs font-medium text-chocolate transition-colors max-w-[180px]"
                >
                  <span className="w-6 h-6 rounded-full bg-walnut text-cream text-[11px] font-semibold flex items-center justify-center shrink-0 uppercase">
                    {customerName.charAt(0)}
                  </span>
                  <span className="truncate">{customerName}</span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 text-chocolate/60 transition-transform',
                      accountOpen && 'rotate-180'
                    )}
                  />
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountOpen((prev) => !prev)}
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    aria-label="Account options"
                    className="p-2 rounded-full text-chocolate hover:bg-beige/70 hover:text-walnut transition-colors"
                  >
                    <User className="w-5 h-5" />
                  </button>
                  <Link
                    to="/login"
                    className="px-3.5 py-2 rounded-md border border-walnut/30 hover:bg-beige/60 text-xs font-medium text-chocolate transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="px-3.5 py-2 rounded-md bg-walnut hover:bg-chocolate text-cream text-xs font-medium transition-colors shadow-sm"
                  >
                    Register
                  </Link>
                </div>
              )}

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-beige shadow-elevated overflow-hidden z-50"
                  >
                    {isAuthenticated ? (
                      <>
                        <div className="px-4 py-3 bg-cream border-b border-beige">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] uppercase tracking-wider text-gold-dark font-semibold">
                              {isAdmin ? 'Admin Account' : 'My Account'}
                            </p>
                            {isAdmin && (
                              <span className="px-2 py-0.5 rounded-full bg-chocolate text-gold text-[10px] font-semibold">
                                Admin
                              </span>
                            )}
                          </div>
                          <p className="font-serif text-sm font-semibold text-chocolate truncate">
                            {customerName}
                          </p>
                          <p className="text-[11px] text-chocolate/65 truncate">{user?.email}</p>
                        </div>

                        <div className="py-1.5 text-sm">
                          {isAdmin && (
                            <Link
                              to="/admin"
                              role="menuitem"
                              className="flex items-center gap-2.5 px-4 py-2.5 text-walnut font-semibold bg-cream/60 hover:bg-beige/60 transition-colors"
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
                      </>
                    ) : (
                      <div className="p-2 space-y-1 text-sm">
                        <div className="px-3 py-2 border-b border-beige mb-1">
                          <p className="font-serif text-sm font-semibold text-chocolate">
                            Guest Visitor
                          </p>
                          <p className="text-[11px] text-chocolate/65">
                            Sign in or create an account to checkout and track orders.
                          </p>
                        </div>
                        <Link
                          to="/login"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-chocolate hover:bg-cream transition-colors"
                        >
                          <LogIn className="w-4 h-4 text-walnut" />
                          <span>Login</span>
                        </Link>
                        <Link
                          to="/register"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-walnut font-medium hover:bg-cream transition-colors"
                        >
                          <UserPlus className="w-4 h-4 text-walnut" />
                          <span>Create Account</span>
                        </Link>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-beige bg-white hover:bg-beige/60 text-xs font-medium text-chocolate transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 text-walnut" />
                <span>Logout</span>
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close mobile menu' : 'Open mobile menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden p-2 rounded-full text-chocolate hover:bg-beige/70 transition-colors"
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
            className="lg:hidden overflow-hidden border-t border-beige bg-cream"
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

              {PRIMARY_NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'px-4 py-2.5 rounded-md text-sm font-medium transition-colors',
                      isActive ? 'bg-beige text-walnut' : 'text-chocolate hover:bg-beige/50'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}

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
                    className="px-4 py-2.5 rounded-md border border-walnut/30 text-center text-sm font-medium text-chocolate hover:bg-beige/60"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2.5 rounded-md bg-walnut text-cream text-center text-sm font-medium hover:bg-chocolate"
                  >
                    Register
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
