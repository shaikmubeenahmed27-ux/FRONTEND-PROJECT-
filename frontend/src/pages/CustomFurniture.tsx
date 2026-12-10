import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Info,
  Ruler,
  Trash2,
} from 'lucide-react';
import { buildCustomFurnitureWhatsAppMessage } from '../config/whatsapp';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { SeoHead } from '../components/SeoHead';
import { useToastStore } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';
import { useCatalogStore } from '../store/catalogStore';
import { supabase } from '../config/supabase';

const customFurnitureSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your full name'),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,15}$/, 'Please enter a valid 10-digit phone or WhatsApp number'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .optional()
    .or(z.literal('')),
  furnitureType: z.string().min(1, 'Please select a furniture type'),
  woodType: z.string().min(1, 'Please select a preferred wood type'),
  dimensions: z.string().trim().min(2, 'Please enter approximate dimensions (L × W × H)'),
  colorFinish: z.string().trim().min(2, 'Please specify preferred polish colour or finish'),
  budget: z.string().min(1, 'Please choose an approximate budget range'),
  description: z
    .string()
    .trim()
    .min(12, 'Please describe your design idea, seating/storage needs, or room context'),
});

type CustomFurnitureFormData = z.infer<typeof customFurnitureSchema>;

interface UploadedPreview {
  id: string;
  name: string;
  previewUrl: string;
}

const WOOD_OPTIONS = [
  'Nilambur Teakwood',
  'Seasoned CP Teakwood',
  'Solid Sheesham (Indian Rosewood)',
  'Walnut-Toned Hardwood',
  'Not sure — Please advise based on design',
];

const BUDGET_OPTIONS = [
  'Under ₹30,000',
  '₹30,000 – ₹60,000',
  '₹60,000 – ₹1,00,000',
  '₹1,00,000 – ₹2,00,000',
  '₹2,00,000+ (Complete Room / Project)',
];

export function CustomFurniture() {
  const showToast = useToastStore((s) => s.showToast);
  const { user, profile } = useAuthStore();
  const categories = useCatalogStore((s) => s.categories);
  const [referenceImages, setReferenceImages] = useState<UploadedPreview[]>([]);
  const [preparedMessage, setPreparedMessage] = useState<string | null>(null);
  const [savedToAccount, setSavedToAccount] = useState(false);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CustomFurnitureFormData>({
    resolver: zodResolver(customFurnitureSchema),
    defaultValues: {
      customerName: profile?.full_name || String(user?.user_metadata?.full_name || ''),
      phoneNumber: profile?.phone || String(user?.user_metadata?.phone || ''),
      email: user?.email || '',
      furnitureType: 'Teakwood Sofas',
      woodType: 'Nilambur Teakwood',
      budget: '₹60,000 – ₹1,00,000',
    },
  });

  useEffect(() => {
    const name = profile?.full_name || String(user?.user_metadata?.full_name || '');
    const phone = profile?.phone || String(user?.user_metadata?.phone || '');
    const email = user?.email || '';
    if (name) setValue('customerName', name);
    if (phone) setValue('phoneNumber', phone);
    if (email) setValue('email', email);
  }, [profile, user, setValue]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newPreviews: UploadedPreview[] = [];
    Array.from(files)
      .slice(0, 4 - referenceImages.length)
      .forEach((file) => {
        if (!file.type.startsWith('image/')) return;
        const previewUrl = URL.createObjectURL(file);
        newPreviews.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          name: file.name,
          previewUrl,
        });
      });

    if (newPreviews.length > 0) {
      setReferenceImages((prev) => [...prev, ...newPreviews]);
    }
    e.target.value = '';
  };

  const removePreview = (id: string) => {
    setReferenceImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((img) => img.id !== id);
    });
  };

  const onSubmit = async (data: CustomFurnitureFormData) => {
    const message = buildCustomFurnitureWhatsAppMessage({
      customerName: data.customerName,
      phoneNumber: data.phoneNumber,
      email: data.email || undefined,
      furnitureType: data.furnitureType,
      woodType: data.woodType,
      dimensions: data.dimensions,
      colorFinish: data.colorFinish,
      budget: data.budget,
      description: data.description,
      referenceImagesCount: referenceImages.length,
    });

    setPreparedMessage(message);
    setSavedToAccount(false);

    if (supabase && user) {
      try {
        const { error } = await supabase.from('custom_enquiries').insert({
          user_id: user.id,
          customer_name: data.customerName,
          phone_number: data.phoneNumber,
          email: data.email || user.email || '',
          furniture_type: data.furnitureType,
          wood_type: data.woodType,
          dimensions: data.dimensions,
          color_finish: data.colorFinish,
          budget: data.budget,
          description: data.description,
          status: 'Submitted',
        });
        if (!error) {
          setSavedToAccount(true);
        }
      } catch {
        // Non-fatal if custom_enquiries table is not provisioned yet
      }
    }

    showToast({
      title: 'Custom enquiry message prepared',
      description: 'Review your specifications below and open WhatsApp to send it to our team.',
      type: 'success',
    });
  };

  const handleCopy = async () => {
    if (!preparedMessage) return;
    try {
      await navigator.clipboard.writeText(preparedMessage);
      setCopied(true);
      showToast({ title: 'Message copied to clipboard', type: 'success' });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast({ title: 'Copy failed — please copy manually', type: 'warning' });
    }
  };

  return (
    <>
      <SeoHead
        title="Custom Wooden Furniture"
        description="Commission custom wooden furniture crafted to your room dimensions, timber choice, and polish finish at MSP FURNITURES."
      />

      {/* Editorial Header */}
      <section className="bg-chocolate text-cream py-16 sm:py-20 border-b border-walnut/40">
        <div className="editorial-container">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold mb-3">
              Bespoke Commission
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
              Your Ideas. Our Craftsmanship.
            </h1>
            <p className="mt-4 text-base text-beige/85 leading-relaxed">
              Have a unique furniture design in mind? Let us create it according to your space,
              style and requirements.
            </p>
          </div>
        </div>
      </section>

      <section className="section-padding bg-cream">
        <div className="editorial-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Process Guide */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-2xl border border-beige p-6 sm:p-7 shadow-card space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-chocolate">
                  How Custom Crafting Works
                </h2>
                <ol className="space-y-4 text-sm text-chocolate/80">
                  <li className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-walnut text-cream text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <p className="font-semibold text-chocolate">Share Your Vision & Dimensions</p>
                      <p className="text-xs text-chocolate/70 mt-0.5">
                        Tell us your furniture category, space measurements, wood preference, and
                        attach reference photos or sketches.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-walnut text-cream text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <p className="font-semibold text-chocolate">Timber & Finish Consultation</p>
                      <p className="text-xs text-chocolate/70 mt-0.5">
                        We review proportions, recommend seasoned timber options, and share a
                        confirmed quotation and timeline.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-walnut text-cream text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <p className="font-semibold text-chocolate">Built to Order in Our Workshop</p>
                      <p className="text-xs text-chocolate/70 mt-0.5">
                        Once confirmed, our woodworkers build and hand-finish your piece with
                        careful inspection before delivery.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="rounded-2xl overflow-hidden border border-beige shadow-card bg-white">
                <img
                  src="/images/workshop-craftsmanship.jpg"
                  alt="Custom wooden furniture crafting at MSP FURNITURES"
                  className="w-full aspect-[4/3] object-cover"
                />
                <div className="p-5">
                  <p className="text-xs font-medium text-walnut flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-gold-dark shrink-0" />
                    <span>Tailored sizes for homes, villas, and offices</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Enquiry Form */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-beige p-6 sm:p-10 shadow-card">
              <div className="mb-8">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
                  Custom Furniture Enquiry Form
                </h2>
                <p className="text-sm text-chocolate/70 mt-1.5">
                  Fill in your requirements below to prepare a structured WhatsApp brief for our
                  craftsmanship team.
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="customerName"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Customer Name *
                    </label>
                    <input
                      id="customerName"
                      type="text"
                      {...register('customerName')}
                      placeholder="Your full name"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    {errors.customerName && (
                      <p className="text-xs text-red-700 mt-1">{errors.customerName.message}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="phoneNumber"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      id="phoneNumber"
                      type="tel"
                      {...register('phoneNumber')}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    {errors.phoneNumber && (
                      <p className="text-xs text-red-700 mt-1">{errors.phoneNumber.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Email Address (Optional)
                    </label>
                    <input
                      id="email"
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
                      htmlFor="furnitureType"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Furniture Type *
                    </label>
                    <select
                      id="furnitureType"
                      {...register('furnitureType')}
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                      <option value="Custom Office / Commercial Furniture">
                        Custom Office / Commercial Furniture
                      </option>
                    </select>
                    {errors.furnitureType && (
                      <p className="text-xs text-red-700 mt-1">{errors.furnitureType.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="woodType"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Preferred Wood Type *
                    </label>
                    <select
                      id="woodType"
                      {...register('woodType')}
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    >
                      {WOOD_OPTIONS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                    {errors.woodType && (
                      <p className="text-xs text-red-700 mt-1">{errors.woodType.message}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="dimensions"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Required Dimensions *
                    </label>
                    <input
                      id="dimensions"
                      type="text"
                      {...register('dimensions')}
                      placeholder="e.g. 7ft L × 3ft W × 2.5ft H (or room size)"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    {errors.dimensions && (
                      <p className="text-xs text-red-700 mt-1">{errors.dimensions.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="colorFinish"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Preferred Colour & Finish *
                    </label>
                    <input
                      id="colorFinish"
                      type="text"
                      {...register('colorFinish')}
                      placeholder="e.g. Matte walnut polish, warm honey teak, cream linen"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    {errors.colorFinish && (
                      <p className="text-xs text-red-700 mt-1">{errors.colorFinish.message}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="budget"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Approximate Budget *
                    </label>
                    <select
                      id="budget"
                      {...register('budget')}
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    >
                      {BUDGET_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                    {errors.budget && (
                      <p className="text-xs text-red-700 mt-1">{errors.budget.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="description"
                    className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                  >
                    Design Description & Requirements *
                  </label>
                  <textarea
                    id="description"
                    rows={4}
                    {...register('description')}
                    placeholder="Describe the design style, storage requirements, seating count, carving or cane details, and where it will be placed..."
                    className="w-full px-4 py-3 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {errors.description && (
                    <p className="text-xs text-red-700 mt-1">{errors.description.message}</p>
                  )}
                </div>

                {/* Reference Image Upload + Instant Preview */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5">
                    Reference Image Upload (Optional — up to 4 images)
                  </label>
                  <div className="border-2 border-dashed border-beige rounded-xl p-5 bg-cream/30 text-center">
                    <input
                      id="reference-upload"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      disabled={referenceImages.length >= 4}
                      className="sr-only"
                    />
                    <label
                      htmlFor="reference-upload"
                      className="inline-flex flex-col items-center gap-2 cursor-pointer"
                    >
                      <span className="w-11 h-11 rounded-full bg-white border border-beige flex items-center justify-center text-walnut">
                        <ImagePlus className="w-5 h-5" />
                      </span>
                      <span className="text-sm font-medium text-chocolate">
                        Click to preview inspiration photos or sketches
                      </span>
                      <span className="text-xs text-chocolate/60">
                        PNG, JPG or WEBP ({referenceImages.length}/4 selected). You can attach these
                        directly when your WhatsApp chat opens.
                      </span>
                    </label>

                    {referenceImages.length > 0 && (
                      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {referenceImages.map((img) => (
                          <div
                            key={img.id}
                            className="relative group rounded-lg overflow-hidden border border-beige bg-white aspect-square"
                          >
                            <img
                              src={img.previewUrl}
                              alt={img.name}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removePreview(img.id)}
                              aria-label={`Remove ${img.name}`}
                              className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-chocolate/85 text-white flex items-center justify-center hover:bg-red-700 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-8 py-3.5 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-semibold tracking-wide transition-colors shadow-sm"
                  >
                    Prepare Custom Enquiry
                  </button>
                </div>
              </form>

              {/* Prepared WhatsApp Enquiry Card */}
              {preparedMessage && (
                <div className="mt-8 rounded-2xl border border-gold/50 bg-cream p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#256D4B] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-serif text-xl font-semibold text-chocolate">
                        Your WhatsApp Enquiry Message is Ready
                      </h3>
                      <p className="text-xs text-chocolate/75 mt-1 leading-relaxed flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 text-gold-dark shrink-0 mt-0.5" />
                        <span>
                          This form prepares your structured message locally—nothing has been
                          transmitted automatically yet. Click below to open WhatsApp and send your
                          brief to MSP FURNITURES.
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-beige p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-walnut">
                        Formatted Requirement Brief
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
                            <Copy className="w-3.5 h-3.5" /> Copy Message
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-chocolate/85 leading-relaxed">
                      {preparedMessage}
                    </pre>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <WhatsAppButton
                      message={preparedMessage}
                      label="Send Requirements on WhatsApp"
                      variant="primary"
                      size="lg"
                    />
                    {savedToAccount && (
                      <Link
                        to="/enquiries"
                        className="inline-flex items-center px-5 py-3 rounded-md border border-walnut/30 bg-white hover:bg-beige/40 text-xs font-medium text-walnut transition-colors"
                      >
                        Saved to My Custom Enquiries →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
