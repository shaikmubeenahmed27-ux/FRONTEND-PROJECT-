/**
 * Central Business Configuration for MSP FURNITURES.
 * Replace the configurable placeholders below with live business details before production launch.
 */
export const BUSINESS_CONFIG = {
  brandName: 'MSP FURNITURES',
  tagline: 'Crafting Comfort. Creating Beautiful Spaces.',
  description:
    'MSP FURNITURES specializes in beautifully crafted wooden furniture, custom furniture designs and quality furniture solutions for homes and offices.',

  founder: {
    name: import.meta.env.VITE_FOUNDER_NAME || 'Shaik Mubeen Ahmed',
    role: import.meta.env.VITE_FOUNDER_ROLE || 'Founder & CEO',
    portraitImage: import.meta.env.VITE_FOUNDER_IMAGE || '/images/founder-portrait.jpg',
  },

  // Configurable contact placeholders (do not invent live numbers; configure via env or update here)
  contact: {
    phoneDisplay: import.meta.env.VITE_BUSINESS_PHONE || '+91 XXXXX XXXXX (Configure Phone)',
    phoneHref: import.meta.env.VITE_BUSINESS_PHONE_HREF || '',
    whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '', // Digits only with country code, e.g. '9198XXXXXXXX'
    whatsappConfigured: Boolean(import.meta.env.VITE_WHATSAPP_NUMBER),
    email: import.meta.env.VITE_BUSINESS_EMAIL || 'hello@mspfurnitures.example',
    addressLine1:
      import.meta.env.VITE_BUSINESS_ADDRESS_LINE1 ||
      '10-103, Mayday Colony, Sarapaka',
    addressLine2:
      import.meta.env.VITE_BUSINESS_ADDRESS_LINE2 ||
      'Bhurgamphad Mandal, Bhadradri Kothagudem - 507128',
    workingHours: [
      { day: 'Monday – Saturday', hours: '10:00 AM – 8:00 PM' },
      { day: 'Sunday', hours: '11:00 AM – 6:00 PM (By Appointment)' },
    ],
    mapEmbedUrl:
      'https://maps.google.com/maps?q=Mayday+Colony,+Sarapaka,+Bhadradri+Kothagudem+507128&t=&z=15&ie=UTF8&iwloc=&output=embed',
    mapDirectionsUrl:
      'https://www.google.com/maps/search/?api=1&query=10-103+Mayday+Colony+Sarapaka+Bhurgamphad+Mandal+Bhadradri+Kothagudem+507128',
    mapEmbedNote:
      '10-103, Mayday Colony, Sarapaka, Bhurgamphad Mandal, Bhadradri Kothagudem - 507128',
  },

  social: {
    instagram:
      import.meta.env.VITE_INSTAGRAM_URL ||
      'https://www.instagram.com/mspfurnitures?fqnt=MXBheW0yanJrdDU4cA==',
    facebook: 'https://facebook.com',
    pinterest: 'https://pinterest.com',
  },

  currency: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
  },
} as const;
