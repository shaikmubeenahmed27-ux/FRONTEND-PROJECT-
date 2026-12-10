import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/business';
import {
  buildContactWhatsAppMessage,
  buildGeneralWhatsAppMessage,
} from '../config/whatsapp';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { SeoHead } from '../components/SeoHead';
import { useToastStore } from '../store/toastStore';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,15}$/, 'Please enter a valid 10-digit phone number'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .optional()
    .or(z.literal('')),
  subject: z.string().trim().min(3, 'Please enter a brief subject'),
  message: z.string().trim().min(10, 'Please enter your message or enquiry'),
});

type ContactFormData = z.infer<typeof contactSchema>;

export function Contact() {
  const showToast = useToastStore((s) => s.showToast);
  const [preparedMessage, setPreparedMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      subject: 'Furniture Showroom & Pricing Enquiry',
    },
  });

  const onSubmit = (data: ContactFormData) => {
    const formatted = buildContactWhatsAppMessage({
      name: data.name,
      phone: data.phone,
      email: data.email || undefined,
      subject: data.subject,
      message: data.message,
    });
    setPreparedMessage(formatted);
    showToast({
      title: 'Contact message prepared',
      description: 'Open WhatsApp below to send your message directly to our showroom.',
      type: 'success',
    });
  };

  const handleCopy = async () => {
    if (!preparedMessage) return;
    try {
      await navigator.clipboard.writeText(preparedMessage);
      setCopied(true);
      showToast({ title: 'Message copied', type: 'success' });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast({ title: 'Please copy the message text manually', type: 'warning' });
    }
  };

  return (
    <>
      <SeoHead
        title="Contact Us"
        description="Get in touch with MSP FURNITURES for showroom visits, product availability, custom furniture enquiries, and quotations."
      />

      {/* Header */}
      <section className="bg-chocolate text-cream py-16 sm:py-20 border-b border-walnut/40">
        <div className="editorial-container">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold mb-3">
              Connect With Us
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
              Contact MSP FURNITURES
            </h1>
            <p className="mt-4 text-base text-beige/85 leading-relaxed">
              Whether you are furnishing a new home, upgrading your office, or exploring custom
              wooden designs, we are happy to help.
            </p>
          </div>
        </div>
      </section>

      <section className="section-padding bg-cream">
        <div className="editorial-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Business Information Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-6">
                <h2 className="font-serif text-2xl font-semibold text-chocolate">
                  Showroom Details
                </h2>

                <div className="space-y-5 text-sm">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-cream border border-beige flex items-center justify-center text-walnut shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-chocolate/55 font-semibold">
                        Phone Number
                      </p>
                      <p className="text-chocolate font-medium mt-0.5">
                        {BUSINESS_CONFIG.contact.phoneDisplay}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-cream border border-beige flex items-center justify-center text-walnut shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-chocolate/55 font-semibold">
                        Email Address
                      </p>
                      <a
                        href={`mailto:${BUSINESS_CONFIG.contact.email}`}
                        className="text-chocolate font-medium hover:text-walnut transition-colors mt-0.5 block break-all"
                      >
                        {BUSINESS_CONFIG.contact.email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-cream border border-beige flex items-center justify-center text-walnut shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-chocolate/55 font-semibold">
                        Showroom & Workshop Address
                      </p>
                      <p className="text-chocolate font-medium mt-0.5">
                        {BUSINESS_CONFIG.contact.addressLine1}
                      </p>
                      <p className="text-chocolate/75">{BUSINESS_CONFIG.contact.addressLine2}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-cream border border-beige flex items-center justify-center text-walnut shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-chocolate/55 font-semibold">
                        Working Hours
                      </p>
                      <div className="mt-1 space-y-1 text-chocolate/80">
                        {BUSINESS_CONFIG.contact.workingHours.map((slot) => (
                          <p key={slot.day}>
                            <span className="font-medium text-chocolate">{slot.day}:</span>{' '}
                            {slot.hours}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-beige space-y-4">
                  <WhatsAppButton
                    message={buildGeneralWhatsAppMessage()}
                    label="Chat on WhatsApp"
                    variant="primary"
                    size="lg"
                    fullWidth
                  />

                  <div className="flex items-center justify-between pt-2 text-xs font-medium text-walnut">
                    <span>Follow MSP FURNITURES</span>
                    <div className="flex items-center gap-3">
                      <a
                        href={BUSINESS_CONFIG.social.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 hover:underline"
                      >
                        Instagram <ArrowUpRight className="w-3 h-3" />
                      </a>
                      <a
                        href={BUSINESS_CONFIG.social.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 hover:underline"
                      >
                        Facebook <ArrowUpRight className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Google Maps Placeholder */}
              <div className="bg-white rounded-2xl border border-beige overflow-hidden shadow-card">
                <div className="aspect-[16/10] bg-beige/60 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-white border border-beige flex items-center justify-center text-walnut mb-3">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-chocolate">
                    Google Maps Location Placeholder
                  </h3>
                  <p className="text-xs text-chocolate/70 max-w-xs mt-1.5 leading-relaxed">
                    {BUSINESS_CONFIG.contact.mapEmbedNote}
                  </p>
                </div>
              </div>
            </div>

            {/* Contact Form Column */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-beige p-6 sm:p-10 shadow-card">
              <div className="mb-7">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
                  Send Us a Message
                </h2>
                <p className="text-sm text-chocolate/70 mt-1.5">
                  Have a question about an item, delivery, or custom measurement? Complete the form
                  below to prepare your message.
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      {...register('name')}
                      placeholder="Full name"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    {errors.name && (
                      <p className="text-xs text-red-700 mt-1">{errors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      {...register('phone')}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    {errors.phone && (
                      <p className="text-xs text-red-700 mt-1">{errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Email Address (Optional)
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      {...register('email')}
                      placeholder="you@example.com"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    {errors.email && (
                      <p className="text-xs text-red-700 mt-1">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Subject *
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      {...register('subject')}
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    {errors.subject && (
                      <p className="text-xs text-red-700 mt-1">{errors.subject.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    {...register('message')}
                    placeholder="Tell us which furniture pieces you are interested in or how we can help..."
                    className="w-full px-4 py-3 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {errors.message && (
                    <p className="text-xs text-red-700 mt-1">{errors.message.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="px-8 py-3.5 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-semibold tracking-wide transition-colors"
                >
                  Prepare Enquiry Message
                </button>
              </form>

              {preparedMessage && (
                <div className="mt-8 rounded-2xl border border-gold/50 bg-cream p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#256D4B] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-chocolate">
                        Message Prepared for WhatsApp
                      </h3>
                      <p className="text-xs text-chocolate/75 mt-1 flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 text-gold-dark shrink-0 mt-0.5" />
                        <span>
                          Your message is ready locally. Click below to open WhatsApp and send it
                          directly to MSP FURNITURES.
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-beige p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-walnut">
                        Message Preview
                      </span>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1 text-xs font-medium text-walnut hover:text-chocolate"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-chocolate/85 leading-relaxed">
                      {preparedMessage}
                    </pre>
                  </div>

                  <WhatsAppButton
                    message={preparedMessage}
                    label="Open in WhatsApp"
                    variant="primary"
                    size="lg"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
