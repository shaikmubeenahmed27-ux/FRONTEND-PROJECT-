/**
 * Central Business Configuration for MSP FURNITURES.
 * Replace the configurable placeholders below with live business details before production launch.
 */
export const BUSINESS_CONFIG = {
  brandName: 'MSP FURNITURES',
  tagline: 'Crafting Comfort. Creating Beautiful Spaces.',
  description:
    'MSP FURNITURES specializes in beautifully crafted wooden furniture, custom furniture designs and quality furniture solutions for homes and offices.',

  // Configurable contact placeholders (do not invent live numbers; configure via env or update here)
  contact: {
    phoneDisplay: import.meta.env.VITE_BUSINESS_PHONE || '+91 XXXXX XXXXX (Configure Phone)',
    phoneHref: import.meta.env.VITE_BUSINESS_PHONE_HREF || '',
    whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '', // Digits only with country code, e.g. '9198XXXXXXXX'
    whatsappConfigured: Boolean(import.meta.env.VITE_WHATSAPP_NUMBER),
    email: import.meta.env.VITE_BUSINESS_EMAIL || 'hello@mspfurnitures.example',
    addressLine1: '[Showroom / Workshop Street Address]',
    addressLine2: '[City, State - PIN Code, India]',
    workingHours: [
      { day: 'Monday – Saturday', hours: '10:00 AM – 8:00 PM' },
      { day: 'Sunday', hours: '11:00 AM – 6:00 PM (By Appointment)' },
    ],
    mapEmbedNote:
      'Interactive Google Maps location will appear here once your showroom coordinates are configured.',
  },

  social: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    pinterest: 'https://pinterest.com',
  },

  currency: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
  },
} as const;
