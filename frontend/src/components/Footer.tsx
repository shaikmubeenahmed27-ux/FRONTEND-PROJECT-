import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Clock, ArrowUpRight } from 'lucide-react';
import { Logo } from './Logo';
import { WhatsAppButton } from './WhatsAppButton';
import { BUSINESS_CONFIG } from '../config/business';
import { buildGeneralWhatsAppMessage } from '../config/whatsapp';
import { useAuthStore } from '../store/authStore';
import { useCatalogStore } from '../store/catalogStore';

const GUEST_QUICK_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop All Furniture', to: '/shop' },
  { label: 'Collections', to: '/collections' },
  { label: 'Custom Furniture', to: '/custom-furniture' },
  { label: 'Shopping Cart', to: '/cart' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'Login / Register', to: '/login' },
];

const MEMBER_QUICK_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop All Furniture', to: '/shop' },
  { label: 'Collections', to: '/collections' },
  { label: 'Custom Furniture', to: '/custom-furniture' },
  { label: 'My Account', to: '/profile' },
  { label: 'My Orders', to: '/orders' },
  { label: 'Wishlist', to: '/wishlist' },
  { label: 'Shopping Cart', to: '/cart' },
];

export function Footer() {
  const currentYear = new Date().getFullYear();
  const { user, session } = useAuthStore();
  const categories = useCatalogStore((s) => s.categories);
  const isAuthenticated = Boolean(user && session);
  const quickLinks = isAuthenticated ? MEMBER_QUICK_LINKS : GUEST_QUICK_LINKS;

  return (
    <footer className="bg-chocolate text-cream border-t border-walnut/40">
      <div className="editorial-container py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Logo variant="light" showTagline />
            <p className="text-sm text-beige/80 leading-relaxed max-w-sm">
              {BUSINESS_CONFIG.description}
            </p>
            <p className="font-serif italic text-gold text-base">
              "{BUSINESS_CONFIG.tagline}"
            </p>
            <div className="pt-2">
              <WhatsAppButton
                message={buildGeneralWhatsAppMessage()}
                label="Chat on WhatsApp"
                variant="primary"
                size="sm"
              />
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-serif text-base font-semibold text-white tracking-wide mb-5">
              Quick Links
            </h3>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-beige/75 hover:text-gold transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div className="lg:col-span-3">
            <h3 className="font-serif text-base font-semibold text-white tracking-wide mb-5">
              Furniture Categories
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {categories.slice(0, 10).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="text-sm text-beige/75 hover:text-gold transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-serif text-base font-semibold text-white tracking-wide mb-5">
              Showroom & Contact
            </h3>
            <div className="space-y-3.5 text-sm text-beige/80">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-1" />
                <div>
                  <p>{BUSINESS_CONFIG.contact.addressLine1}</p>
                  <p>{BUSINESS_CONFIG.contact.addressLine2}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-gold shrink-0" />
                <span>{BUSINESS_CONFIG.contact.phoneDisplay}</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-gold shrink-0" />
                <a
                  href={`mailto:${BUSINESS_CONFIG.contact.email}`}
                  className="hover:text-gold transition-colors break-all"
                >
                  {BUSINESS_CONFIG.contact.email}
                </a>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-gold shrink-0 mt-1" />
                <div className="space-y-0.5 text-xs text-beige/75">
                  {BUSINESS_CONFIG.contact.workingHours.map((slot) => (
                    <p key={slot.day}>
                      <span className="text-beige font-medium">{slot.day}:</span> {slot.hours}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 flex items-center gap-4 text-xs uppercase tracking-wider">
              <a
                href={BUSINESS_CONFIG.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-beige/80 hover:text-gold transition-colors"
              >
                Instagram <ArrowUpRight className="w-3 h-3" />
              </a>
              <a
                href={BUSINESS_CONFIG.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-beige/80 hover:text-gold transition-colors"
              >
                Facebook <ArrowUpRight className="w-3 h-3" />
              </a>
              <a
                href={BUSINESS_CONFIG.social.pinterest}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-beige/80 hover:text-gold transition-colors"
              >
                Pinterest <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="border-t border-walnut/40 bg-chocolate/95">
        <div className="editorial-container py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-beige/65">
          <p>
            © {currentYear} {BUSINESS_CONFIG.brandName}. All rights reserved.
          </p>
          <p>
            Indicative prices shown in INR. Final quotes confirmed upon timber & customization selection.
          </p>
        </div>
      </div>
    </footer>
  );
}
