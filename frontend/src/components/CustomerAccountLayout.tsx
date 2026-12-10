import { NavLink, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Heart,
  LogOut,
  Package,
  ShoppingBag,
  User,
} from 'lucide-react';
import { getCustomerDisplayName, useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { cn } from '../utils/format';

interface CustomerAccountLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const ACCOUNT_LINKS = [
  { to: '/profile', label: 'My Profile', icon: User },
  { to: '/orders', label: 'My Orders', icon: Package },
  { to: '/enquiries', label: 'Custom Enquiries', icon: ClipboardList },
  { to: '/wishlist', label: 'My Wishlist', icon: Heart },
  { to: '/cart', label: 'My Cart', icon: ShoppingBag },
];

export function CustomerAccountLayout({
  title,
  subtitle,
  children,
}: CustomerAccountLayoutProps) {
  const { user, profile, signOut } = useAuthStore();
  const displayName = getCustomerDisplayName(user, profile);
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    showToast({ title: 'Signed out successfully', type: 'info' });
    navigate('/');
  };

  return (
    <section className="section-padding bg-cream min-h-[75vh]">
      <div className="editorial-container">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
            Customer Account
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
            {title}
          </h1>
          <p className="text-sm text-chocolate/75 mt-1.5">{subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Account Sidebar */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border border-beige p-5 shadow-card space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-beige">
              <div className="w-11 h-11 rounded-full bg-walnut text-cream font-serif text-lg font-semibold flex items-center justify-center uppercase shrink-0">
                {displayName.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="font-serif text-base font-semibold text-chocolate truncate">
                  {displayName}
                </p>
                <p className="text-xs text-chocolate/65 truncate">{user?.email}</p>
              </div>
            </div>

            <nav aria-label="Customer Dashboard Navigation" className="space-y-1">
              {ACCOUNT_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-walnut text-cream'
                          : 'text-chocolate/80 hover:bg-cream hover:text-walnut'
                      )
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-red-800 hover:bg-red-50 transition-colors mt-2"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            </nav>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9">{children}</div>
        </div>
      </div>
    </section>
  );
}
