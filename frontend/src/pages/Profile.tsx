import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CheckCircle2,
  Edit3,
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
  house_flat_no: z.string().trim().min(1, 'House / Flat number is required'),
  street_area: z.string().trim().min(3, 'Street / Area is required'),
  landmark: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Please enter a valid 6-digit PIN code'),
  country: z.string().trim().min(2, 'Country is required'),
  is_default: z.boolean().optional(),
});

type NewAddressFormData = z.infer<typeof newAddressSchema>;

export function Profile() {
  const { user, session, profile, updateProfile, fetchSavedAddresses } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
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
      house_flat_no: '',
      street_area: '',
      landmark: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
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
      const list = await fetchSavedAddresses(user.id, session?.access_token);
      setAddresses(list);
    } finally {
      setLoadingAddresses(false);
    }
  }, [user, session, fetchSavedAddresses]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    if (editingAddressId) return;
    resetAddrForm({
      label: 'Home',
      full_name: profile?.full_name || String(user?.user_metadata?.full_name || ''),
      phone: profile?.phone || String(user?.user_metadata?.phone || ''),
      house_flat_no: profile?.house_flat_no || '',
      street_area: profile?.street_area || '',
      landmark: profile?.landmark || '',
      city: profile?.city || '',
      state: profile?.state || '',
      pincode: profile?.pincode || '',
      country: profile?.country || 'India',
      is_default: addresses.length === 0,
    });
  }, [profile, user, addresses.length, editingAddressId, resetAddrForm]);

  const openEditAddress = (addr: CustomerAddress) => {
    setEditingAddressId(addr.id);
    setShowAddAddress(true);
    resetAddrForm({
      label: addr.label || 'Home',
      full_name: addr.full_name,
      phone: addr.phone,
      house_flat_no: addr.house_flat_no || '',
      street_area: addr.street_area || addr.address_line || '',
      landmark: addr.landmark || '',
      city: addr.city,
      state: addr.state || '',
      pincode: addr.pincode,
      country: addr.country || 'India',
      is_default: Boolean(addr.is_default),
    });
  };

  const onSaveAddress = async (data: NewAddressFormData) => {
    if (!user) return;
    setSavingAddress(true);
    try {
      const composedLine = [data.house_flat_no, data.street_area, data.landmark]
        .map((v) => (v || '').trim())
        .filter(Boolean)
        .join(', ');

      const payload = {
        label: data.label,
        full_name: data.full_name,
        phone: data.phone,
        house_flat_no: data.house_flat_no,
        street_area: data.street_area,
        landmark: data.landmark || '',
        address_line: composedLine,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        country: data.country || 'India',
        is_default: Boolean(data.is_default),
      };

      let savedViaApi = false;
      if (session?.access_token) {
        try {
          if (editingAddressId) {
            await apiRequest<{ address: CustomerAddress }>(
              `/api/customer/addresses/${editingAddressId}`,
              { method: 'PUT', body: JSON.stringify(payload) },
              session.access_token
            );
          } else {
            await apiRequest<{ address: CustomerAddress }>(
              '/api/customer/addresses',
              { method: 'POST', body: JSON.stringify(payload) },
              session.access_token
            );
          }
          savedViaApi = true;
        } catch {
          // fallback below
        }
      }

      if (!savedViaApi && supabase) {
        if (payload.is_default) {
          await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
        }
        if (editingAddressId) {
          const { error } = await supabase
            .from('addresses')
            .update({ ...payload, updated_at: new Date().toISOString() })
            .eq('id', editingAddressId)
            .eq('user_id', user.id);
          if (error) throw new Error(error.message);
        } else {
          const { error } = await supabase
            .from('addresses')
            .insert({ user_id: user.id, ...payload });
          if (error) throw new Error(error.message);
        }
      }

      showToast({
        title: editingAddressId ? 'Address updated' : 'Address saved',
        description: `${data.label} delivery address saved to your account.`,
        type: 'success',
      });
      setShowAddAddress(false);
      setEditingAddressId(null);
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
                house_flat_no: addr.house_flat_no || '',
                street_area: addr.street_area || addr.address_line || '',
                landmark: addr.landmark || '',
                address_line: addr.address_line,
                city: addr.city,
                state: addr.state || '',
                pincode: addr.pincode,
                country: addr.country || 'India',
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
      await fetchSavedAddresses(user.id, session?.access_token);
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
              onClick={() => {
                if (showAddAddress) {
                  setShowAddAddress(false);
                  setEditingAddressId(null);
                } else {
                  setEditingAddressId(null);
                  setShowAddAddress(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-walnut hover:bg-chocolate text-cream text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddAddress ? 'Cancel' : 'Add Address'}</span>
            </button>
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddrSubmit(onSaveAddress)}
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
                    Mobile Number *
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    House / Flat Number *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Flat 402"
                    {...registerAddr('house_flat_no')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.house_flat_no && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.house_flat_no.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Street / Area *
                  </label>
                  <input
                    type="text"
                    placeholder="Road / Locality"
                    {...registerAddr('street_area')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.street_area && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.street_area.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Near Metro / Temple"
                    {...registerAddr('landmark')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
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
                    State *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Telangana"
                    {...registerAddr('state')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.state && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.state.message}</p>
                  )}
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

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Country *
                  </label>
                  <input
                    type="text"
                    {...registerAddr('country')}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {addrErrors.country && (
                    <p className="text-xs text-red-700 mt-1">{addrErrors.country.message}</p>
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
                    <span>{editingAddressId ? 'Update Address' : 'Save Delivery Address'}</span>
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
                    {[addr.house_flat_no, addr.street_area, addr.landmark]
                      .filter(Boolean)
                      .join(', ') || addr.address_line}
                    , {addr.city}
                    {addr.state ? `, ${addr.state}` : ''} - {addr.pincode}
                    {addr.country ? `, ${addr.country}` : ''}
                  </p>
                  <div className="pt-1 flex items-center justify-between text-xs text-chocolate/70">
                    <span>Phone: {addr.phone}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEditAddress(addr)}
                        className="inline-flex items-center gap-1 text-walnut hover:text-chocolate"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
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
                </div>
              ))}
            </div>
          )}
        </section>
      </CustomerAccountLayout>
    </>
  );
}
