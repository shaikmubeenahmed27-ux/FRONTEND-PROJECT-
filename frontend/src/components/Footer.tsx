import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from './Logo';
import { LUXURY_EASE } from './MotionPrimitives';
import { BUSINESS_CONFIG } from '../config/business';
import { buildGeneralWhatsAppMessage, buildWhatsAppUrl } from '../config/whatsapp';
import { useToastStore } from '../store/toastStore';

const QUICK_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Our Story', to: '/our-story' },
  { label: 'Categories', to: '/collections' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function Footer() {
  const currentYear = new Date().getFullYear();
  const [subscriberEmail, setSubscriberEmail] = useState('');
  const [subscribedNotice, setSubscribedNotice] = useState(false);
  const showToast = useToastStore((s) => s.showToast);

  const whatsappUrl = buildWhatsAppUrl(buildGeneralWhatsAppMessage());

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = subscriberEmail.trim();
    if (!cleaned || !cleaned.includes('@')) {
      showToast({
        title: 'Valid Email Needed',
        description: 'Please enter a valid email address for showroom updates.',
        type: 'error',
      });
      return;
    }

    setSubscribedNotice(true);
    setSubscriberEmail('');
    showToast({
      title: 'Preference Noted',
      description:
        'Thank you! Automated email dispatches will begin once newsletter delivery is enabled in backend.',
      type: 'info',
    });
  };

  return (
    <footer className="bg-[#FAF4EC] text-chocolate">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.55, ease: LUXURY_EASE }}
        className="editorial-container py-12 lg:py-14"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.55fr_0.85fr_1.25fr_0.9fr_1.5fr] gap-8 xl:gap-10 items-start">
          {/* Column 1: Brand Identity */}
          <div className="space-y-3">
            <Logo variant="dark" size="lg" showTagline />
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="font-serif text-base font-semibold text-chocolate tracking-wide mb-3.5">
              Quick Links
            </h3>
            <ul className="space-y-2">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-chocolate/75 hover:text-walnut transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact Us */}
          <div>
            <h3 className="font-serif text-base font-semibold text-chocolate tracking-wide mb-3.5">
              Contact Us
            </h3>
            <div className="space-y-2.5 text-sm text-chocolate/80">
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#B39360] shrink-0 mt-0.5" />
                <span>{BUSINESS_CONFIG.contact.phoneDisplay}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#B39360] shrink-0 mt-0.5" />
                <a
                  href={`mailto:${BUSINESS_CONFIG.contact.email}`}
                  className="hover:text-walnut transition-colors break-all"
                >
                  {BUSINESS_CONFIG.contact.email}
                </a>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#B39360] shrink-0 mt-0.5" />
                <a
                  href={BUSINESS_CONFIG.contact.mapDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-walnut transition-colors leading-relaxed"
                >
                  <span className="block">{BUSINESS_CONFIG.contact.addressLine1}</span>
                  <span className="block">{BUSINESS_CONFIG.contact.addressLine2}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 4: Follow Us */}
          <div>
            <h3 className="font-serif text-base font-semibold text-chocolate tracking-wide mb-3.5">
              Follow Us
            </h3>
            <div className="flex items-center gap-3">
              <motion.a
                whileHover={{ y: -3, scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                href={BUSINESS_CONFIG.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow MSP FURNITURES on Facebook"
                className="w-8 h-8 rounded-full bg-white border border-[#E5D5C1] text-walnut hover:bg-walnut hover:text-[#FAF4EC] hover:border-walnut shadow-card transition-colors flex items-center justify-center font-serif font-bold text-sm"
              >
                f
              </motion.a>
              <motion.a
                whileHover={{ y: -3, scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                href={BUSINESS_CONFIG.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow MSP FURNITURES on Instagram"
                className="w-8 h-8 rounded-full bg-white border border-[#E5D5C1] text-walnut hover:bg-walnut hover:text-[#FAF4EC] hover:border-walnut shadow-card transition-colors flex items-center justify-center"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </motion.a>
              <motion.a
                whileHover={{ y: -3, scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                href={BUSINESS_CONFIG.social.pinterest}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow MSP FURNITURES on Pinterest"
                className="w-8 h-8 rounded-full bg-white border border-[#E5D5C1] text-walnut hover:bg-walnut hover:text-[#FAF4EC] hover:border-walnut shadow-card transition-colors flex items-center justify-center font-serif font-bold text-sm"
              >
                P
              </motion.a>
              <motion.a
                whileHover={{ y: -3, scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with MSP FURNITURES on WhatsApp"
                className="w-8 h-8 rounded-full bg-white border border-[#E5D5C1] text-walnut hover:bg-walnut hover:text-[#FAF4EC] hover:border-walnut shadow-card transition-colors flex items-center justify-center"
              >
                <MessageCircle className="w-4 h-4" />
              </motion.a>
            </div>
          </div>

          {/* Column 5: Subscribe for Updates */}
          <div>
            <h3 className="font-serif text-base font-semibold text-chocolate tracking-wide mb-2">
              Subscribe for Updates
            </h3>
            <p className="text-xs text-chocolate/70 mb-3">
              Get the latest offers and new arrivals.
            </p>
            <form onSubmit={handleSubscribe} className="flex items-stretch gap-2">
              <input
                type="email"
                value={subscriberEmail}
                onChange={(e) => {
                  setSubscriberEmail(e.target.value);
                  if (subscribedNotice) setSubscribedNotice(false);
                }}
                placeholder="Enter your email"
                aria-label="Subscribe for newsletter updates"
                className="min-w-0 flex-1 rounded-md bg-white border border-[#E5D5C1] px-3 py-2 text-xs sm:text-sm text-chocolate placeholder:text-chocolate/45 focus:outline-none focus:ring-2 focus:ring-[#B39360] focus:border-[#B39360]"
              />
              <motion.button
                type="submit"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="shrink-0 rounded-md bg-walnut hover:bg-chocolate text-[#FAF4EC] font-semibold text-xs sm:text-sm px-4 py-2 transition-colors shadow-sm"
              >
                Subscribe
              </motion.button>
            </form>
            {subscribedNotice && (
              <p className="mt-2 text-[11px] text-walnut">
                Mailing alerts preview only; use WhatsApp or Contact page for live updates.
              </p>
            )}
          </div>
        </div>
      </motion.div>

      {/* Bottom Copyright Bar */}
      <div className="bg-[#FAF4EC]">
        <div className="editorial-container py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-chocolate/70">
          <p>
            © {currentYear} {BUSINESS_CONFIG.brandName}. All Rights Reserved.
          </p>
          <p className="inline-flex items-center gap-1">
            <span>Made with</span>
            <Heart className="w-3.5 h-3.5 fill-[#D93829] text-[#D93829]" aria-label="love" />
            <span>for your home</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
