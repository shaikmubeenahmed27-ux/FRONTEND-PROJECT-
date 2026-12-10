import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { CustomerAccountLayout } from '../components/CustomerAccountLayout';
import { apiRequest } from '../config/api';
import { supabase } from '../config/supabase';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { CustomerAddress } from '../types';
import { SeoHead } from '../components/SeoHead';

const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,15}$/, 'Please enter a valid 10-digit phone number')
    .or(z.literal('')),
  address: z.string().trim().max(240, 'Address is too long').optional().or(z.literal('')),
  city: z.string().trim().max(80, 'City name is too long').optional().or(z.literal('')),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Please enter a valid 6-digit PIN code')
    .optional()
    .or(z.literal('')),
});

type ProfileFormData = z.infer<typeof profileSchema>;

const newAddressSchema = z.object({
  label: z.string().trim().min(1, 'Label is required'),
  full_name: z.string().trim().min(2, 'Recipient name is required'),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,15}$/, 'Please enter a valid 10-digit phone number'),
  address_line: z.string().trim().min(5, 'Full street address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().optional().or(z.literal('')),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Please enter a valid 6-digit PIN code'),
  is_default: z.boolean().optional(),
});

type NewAddressFormData = z.infer<typeof newAddressSchema>;

export function Profile() {
  const { user, session, profile, updateProfile } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: '',
      phone: '',
      address: '',
      city: '',
      pincode: '',
    },
  });

  useEffect(() => {
    reset({
      full_name:
        profile?.full_name || String(user?.user_metadata?.full_name || ''),
      phone: profile?.phone || String(user?.user_metadata?.phone || ''),
      address: profile?.address || String(user?.user_metadata?.address || ''),
      city: profile?.city || String(user?.user_metadata?.city || ''),
      pincode: profile?.pincode || String(user?.user_metadata?.pincode || ''),
    });
  }, [profile, user, reset]);

  const onSubmit = async (data: ProfileFormData) => {
    setSaving(true);
    setSavedNotice(false);

    const result = await updateProfile({
      full_name: data.full_name,
      phone: data.phone || '',
      address: data.address || '',
      city: data.city || '',
      pincode: data.pincode || '',
    });

    setSaving(false);

    if (!result.success) {
      showToast({
        title: 'Could not update profile',
        description: result.error,
        type: 'error',
      });
      return;
    }

    setSavedNotice(true);
    showToast({
      title: 'Profile updated',
      description: 'Your contact and delivery preferences have been saved.',
      type: 'success',
    });
  };

  const {
    register: registerAddr,
    handleSubmit: handleAddrSubmit,
    reset: resetAddrForm,
    formState: { errors: addrErrors },
  } = useForm<NewAddressFormData>({
    resolver: zodResolver(newAddressSchema),
    defaultValues: {
      label: 'Home',
      full_name: '',
      phone: '',
      address_line: '',
      city: '',
      state: '',
      pincode: '',
      is_default: false,
    },
  });

  const loadAddresses = useCallback(async () => {
    if (!user) {
      setLoadingAddresses(false);
      return;
    }

    setLoadingAddresses(true);
    try {
      if (session?.access_token) {
        try {
          const data = await apiRequest<{ addresses: CustomerAddress[] }>(
            '/api/customer/addresses',
            {},
            session.access_token
          );
          setAddresses(data.addresses || []);
          return;
        } catch {
          // Fallback to Supabase directly
        }
      }

      if (supabase) {
        const { data } = await supabase
          .from('addresses')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        const sorted = ((data as CustomerAddress[]) || []).sort(
          (a, b) => Number(Boolean(b.is_default)) - Number(Boolean(a.is_default))
        );
        setAddresses(sorted);
      }
    } finally {
      setLoadingAddresses(false);
    }
  }, [user, session]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    resetAddrForm({
      label: 'Home',
      full_name: profile?.full_name || String(user?.user_metadata?.full_name || ''),
      phone: profile?.phone || String(user?.user_metadata?.phone || ''),
      address_line: '',
      city: profile?.city || '',
      state: '',
      pincode: profile?.pincode || '',
      is_default: addresses.length === 0,
    });
  }, [profile, user, addresses.length, resetAddrForm]);

  const onAddAddress = async (data: NewAddressFormData) => {
    if (!user) return;
    setSavingAddress(true);
    try {
      const payload = {
        label: data.label,
        full_name: data.full_name,
        phone: data.phone,
        address_line: data.address_line,
        city: data.city,
        state: data.state || '',
        pincode: data.pincode,
        is_default: Boolean(data.is_default),
      };

      let saved = false;
      if (session?.access_token) {
        try {
          await apiRequest<{ address: CustomerAddress }>(
            '/api/customer/addresses',
            {
              method: 'POST',
              body: JSON.stringify(payload),
            },
            session.access_token
          );
          saved = true;
        } catch {
          // fallback below
        }
      }

      if (!saved && supabase) {
        if (payload.is_default) {
          await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
        }
        const { error } = await supabase
          .from('addresses')
          .insert({ user_id: user.id, ...payload });
        if (error) {
          throw new Error(error.message);
        }
      }

      showToast({
        title: 'Address saved',
        description: `${data.label} delivery address added to your account.`,
        type: 'success',
      });
      setShowAddAddress(false);
      await loadAddresses();
    } catch (err) {
      showToast({
        title: 'Could not save address',
        description: err instanceof Error ? err.message : 'Please try again.',
        type: 'error',
      });
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (addr: CustomerAddress) => {
    if (!user) return;
    try {
      let updated = false;
      if (session?.access_token) {
        try {
          await apiRequest(
            `/api/customer/addresses/${addr.id}`,
            {
              method: 'PUT',
              body: JSON.stringify({
                label: addr.label,
                full_name: addr.full_name,
                phone: addr.phone,
                address_line: addr.address_line,
                city: addr.city,
                state: addr.state || '',
                pincode: addr.pincode,
                is_default: true,
              }),
            },
            session.access_token
          );
          updated = true;
        } catch {
          // fallback below
        }
      }

      if (!updated && supabase) {
        await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
        await supabase
          .from('addresses')
          .update({ is_default: true })
          .eq('id', addr.id)
          .eq('user_id', user.id);
      }

      showToast({
        title: 'Default address updated',
        description: `${addr.label} will be preselected during checkout.`,
        type: 'success',
      });
      await loadAddresses();
    } catch {
      showToast({
        title: 'Could not update default address',
        type: 'error',
      });
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    try {
      let deleted = false;
      if (session?.access_token) {
        try {
          await apiRequest(`/api/customer/addresses/${id}`, { method: 'DELETE' }, session.access_token);
          deleted = true;
        } catch {
          // fallback below
        }
      }
      if (!deleted && supabase) {
        await supabase.from('addresses').delete().eq('id', id).eq('user_id', user.id);
      }
      setAddresses((prev) => prev.filter((item) => item.id !== id));
      showToast({ title: 'Address removed', type: 'info' });
    } catch {
      showToast({ title: 'Could not remove address', type: 'error' });
    }
  };

  return (
    <>
      <SeoHead
        title="My Profile"
        description="Manage your MSP FURNITURES customer profile, phone number, and delivery address."
      />

      <CustomerAccountLayout
        title="My Profile"
        subtitle="View and update your personal details and preferred delivery information."
      >
        <div className="bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-7">
          {/* Account Security Status Bar */}
          <div className="rounded-xl bg-cream border border-beige p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-walnut shrink-0" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-chocolate/60 font-semibold">
                  Registered Email Address
                </p>
                <p className="text-sm font-medium text-chocolate">{user?.email}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-beige text-xs font-medium text-[#256D4B] self-start sm:self-center">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Authenticated via Supabase</span>
            </span>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2.5 rounded-lg border border-[#256D4B]/30 bg-cream px-4 py-3 text-xs text-[#256D4B] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Profile changes saved to your account.</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                >
                  Full Name *
                </label>
                <input
                  id="profile-name"
                  type="text"
                  {...register('full_name')}
                  className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
                {errors.full_name && (
                  <p className="text-xs text-red-700 mt-1">{errors.full_name.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                >
                  Phone / WhatsApp Number
                </label>
                <input
                  id="profile-phone"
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

            <div>
              <label
                htmlFor="profile-address"
                className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
              >
                Delivery Street Address
              </label>
              <textarea
                id="profile-address"
                rows={2}
                {...register('address')}
                placeholder="Flat / House No., Building, Street, Landmark"
                className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
              />
              {errors.address && (
                <p className="text-xs text-red-700 mt-1">{errors.address.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="profile-city"
                  className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                >
                  City
                </label>
                <input
                  id="profile-city"
                  type="text"
                  {...register('city')}
                  placeholder="e.g. Hyderabad"
                  className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
                {errors.city && (
                  <p className="text-xs text-red-700 mt-1">{errors.city.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-pincode"
                  className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                >
                  PIN Code
                </label>
                <input
                  id="profile-pincode"
                  type="text"
                  {...register('pincode')}
                  placeholder="e.g. 500001"
                  className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
                {errors.pincode && (
                  <p className="text-xs text-red-700 mt-1">{errors.pincode.message}</p>
                )}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-sm font-medium transition-colors"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <span>Save Profile</span>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Saved Delivery Addresses */}
        <section className="mt-8 bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-beige pb-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-chocolate flex items-center gap-2">
                <MapPin className="w-5 h-5 text-walnut" />
                Saved Delivery Addresses
              </h2>
              <p className="text-xs text-chocolate/70 mt-1">
                Manage saved delivery addresses for faster furniture checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddAddress((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-walnut hover:bg-chocolate text-cream text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddAddress ? 'Cancel' : 'Add Address'}</span>
            </button>
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddrSubmit(onAddAddress)}
              noValidate
              className="bg-cream/50 border border-beige rounded-xl p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Address Label *
                  </label>
                  <input
                    type="text"
                    placeholder="Home / Office"
                    {...registerAddr('label')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.label && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.label.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Recipient Name *
                  </label>
                  <input
                    type="text"
                    {...registerAddr('full_name')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.full_name && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.full_name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    {...registerAddr('phone')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.phone && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.phone.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                  Street Address *
                </label>
                <input
                  type="text"
                  placeholder="House / Flat No., Building, Street, Landmark"
                  {...registerAddr('address_line')}
                  className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
                {addrErrors.address_line && (
                  <p className="text-xs text-red-700 mt-1">{addrErrors.address_line.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    {...registerAddr('city')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.city && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.city.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Telangana"
                    {...registerAddr('state')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    PIN Code *
                  </label>
                  <input
                    type="text"
                    placeholder="6 digits"
                    {...registerAddr('pincode')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.pincode && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.pincode.message}</p>
                  )}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-chocolate cursor-pointer">
                <input
                  type="checkbox"
                  {...registerAddr('is_default')}
                  className="rounded border-beige text-walnut focus:ring-walnut"
                />
                <span>Set as default delivery address</span>
              </label>

              <div>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-xs font-semibold transition-colors"
                >
                  {savingAddress ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Address...</span>
                    </>
                  ) : (
                    <span>Save Delivery Address</span>
                  )}
                </button>
              </div>
            </form>
          )}

          {loadingAddresses ? (
            <div className="py-6 text-center text-xs text-chocolate/65">
              Loading saved addresses...
            </div>
          ) : addresses.length === 0 ? (
            <div className="py-6 text-center rounded-xl bg-cream/40 border border-dashed border-beige text-xs text-chocolate/70">
              No saved delivery addresses yet. Add one above or during checkout.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`rounded-xl border p-4 space-y-2 ${
                    addr.is_default
                      ? 'border-walnut bg-cream/40'
                      : 'border-beige bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-walnut">
                      {addr.label}
                    </span>
                    {addr.is_default ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-walnut text-cream text-[11px] font-medium">
                        <Star className="w-3 h-3" />
                        Default
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr)}
                        className="text-[11px] font-medium text-walnut hover:underline"
                      >
                        Set as Default
                      </button>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-chocolate">{addr.full_name}</p>
                  <p className="text-xs text-chocolate/75 leading-relaxed">
                    {addr.address_line}, {addr.city}
                    {addr.state ? `, ${addr.state}` : ''} - {addr.pincode}
                  </p>
                  <div className="pt-1 flex items-center justify-between text-xs text-chocolate/70">
                    <span>Phone: {addr.phone}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="inline-flex items-center gap-1 text-red-700 hover:text-red-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </CustomerAccountLayout>
    </>
  );
}
