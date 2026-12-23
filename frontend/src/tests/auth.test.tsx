import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Session, User } from '@supabase/supabase-js';

// Hoisted mock for Supabase client
const { mockAuth, mockFrom } = vi.hoisted(() => {
  const mockAuth = {
    getSession: vi.fn(),
    getUser: vi.fn(),
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
    onAuthStateChange: vi.fn(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    })),
  };

  const mockFrom = vi.fn(() => ({
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({ data: [], error: null }),
    maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    upsert: vi.fn().mockResolvedValue({ data: null, error: null }),
    insert: vi.fn().mockResolvedValue({ data: null, error: null }),
    delete: vi.fn().mockReturnThis(),
  }));

  return { mockAuth, mockFrom };
});

vi.mock('../config/supabase', () => ({
  SUPABASE_CONFIG: {
    url: 'https://example.supabase.co',
    anonKey: 'public-anon-key-placeholder',
    isConfigured: true,
  },
  supabase: {
    auth: mockAuth,
    from: mockFrom,
  },
  setRememberSessionPreference: vi.fn(),
  getRememberSessionPreference: vi.fn(() => true),
  getActiveDataSource: vi.fn(() => 'supabase'),
}));

import App from '../App';
import { useAuthStore } from '../store/authStore';

const SAMPLE_USER = {
  id: 'user-123',
  email: 'aarav@example.com',
  user_metadata: {
    full_name: 'Aarav Sharma',
    phone: '+91 9876543210',
  },
} as unknown as User;

const SAMPLE_SESSION = {
  access_token: 'token-abc',
  user: SAMPLE_USER,
} as unknown as Session;

function renderAt(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
    </MemoryRouter>
  );
}

const originalAuthFetch = globalThis.fetch;

describe('MSP FURNITURES Guest Access, Authentication, Customer & Admin RBAC', () => {
  afterEach(() => {
    cleanup();
    globalThis.fetch = originalAuthFetch;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    mockAuth.getUser.mockResolvedValue({ data: { user: null }, error: null });
    mockAuth.signOut.mockResolvedValue({ error: null });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [],
        products: [],
        categories: [],
        orders: [],
        enquiries: [],
        customers: [],
      }),
    }) as unknown as typeof fetch;

    useAuthStore.setState({
      user: null,
      session: null,
      profile: null,
      savedAddresses: [],
      addressesLoaded: true,
      role: 'customer',
      loading: false,
      initialized: true,
      isConfigured: true,
      sessionExpiredMessage: null,
    });
  });

  it('1. Public landing page renders redesigned MSP FURNITURES hero, categories, featured products & navigation', async () => {
    renderAt(['/']);

    expect(
      await screen.findByRole('heading', {
        name: /Furniture That Makes Your\s+House a Home/i,
      })
    ).toBeInTheDocument();

    expect(screen.getAllByRole('link', { name: /Explore Collection/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Shop Now/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /^Login$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /^Shop$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /^Our Story$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /^About Us$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /^Contact$/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /Shop by Category/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Featured Products/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Why Choose MSP Furniture\?/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Crafting Comfort, Building Homes/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /What Our Customers Say/i })).toBeInTheDocument();

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Logout/i })).not.toBeInTheDocument();
  });

  it('2. Customer registration validates fields, checks password strength, signs up & redirects to shop', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: { user: SAMPLE_USER, session: SAMPLE_SESSION },
      error: null,
    });

    renderAt(['/register']);

    // Submit empty form to confirm validation errors
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));
    expect(await screen.findByText(/Please enter your full name/i)).toBeInTheDocument();

    // Fill valid registration fields including structured delivery address
    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Aarav Sharma' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'aarav@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Mobile Number/i), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByLabelText(/House \/ Flat Number/i), {
      target: { value: 'Flat 302, Greenview' },
    });
    fireEvent.change(screen.getByLabelText(/Street \/ Area/i), {
      target: { value: 'Banjara Hills Road No. 2' },
    });
    fireEvent.change(screen.getByLabelText(/Landmark/i), {
      target: { value: 'Near KBR Park' },
    });
    fireEvent.change(screen.getByLabelText(/^City \*/i), {
      target: { value: 'Hyderabad' },
    });
    fireEvent.change(screen.getByLabelText(/^State \*/i), {
      target: { value: 'Telangana' },
    });
    fireEvent.change(screen.getByLabelText(/^PIN Code \*/i), {
      target: { value: '500034' },
    });
    fireEvent.change(screen.getByLabelText(/^Country \*/i), {
      target: { value: 'India' },
    });

    const passwordInput = screen.getByLabelText(/^Password \*/i);
    fireEvent.change(passwordInput, { target: { value: 'Teakwood@123' } });

    // Password strength indicator should show Strong
    expect(await screen.findByText(/Strong/i)).toBeInTheDocument();

    // Password visibility toggle works
    expect(passwordInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /^Show password$/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    fireEvent.change(screen.getByLabelText(/Confirm Password \*/i), {
      target: { value: 'Teakwood@123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(mockAuth.signUp).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'aarav@example.com',
          password: 'Teakwood@123',
          options: expect.objectContaining({
            data: expect.objectContaining({
              full_name: 'Aarav Sharma',
              phone: '9876543210',
              house_flat_no: 'Flat 302, Greenview',
              street_area: 'Banjara Hills Road No. 2',
              city: 'Hyderabad',
              state: 'Telangana',
              pincode: '500034',
              country: 'India',
            }),
          }),
        })
      );
    });

    // Redirects to customer shopping experience
    expect(await screen.findByRole('heading', { name: /All Handcrafted Furniture/i })).toBeInTheDocument();
  });

  it('3. Customer login handles invalid credentials cleanly without authenticating', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });

    renderAt(['/login']);

    expect(screen.queryByRole('navigation', { name: /Main Navigation/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Home/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'wrong@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password \*/i), {
      target: { value: 'wrongpass' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Login to Showroom/i }));

    expect(
      await screen.findByText(/Incorrect email address or password/i)
    ).toBeInTheDocument();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('4. Password recovery sends reset email and ResetPassword updates password', async () => {
    mockAuth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    mockAuth.updateUser.mockResolvedValue({ data: { user: SAMPLE_USER }, error: null });

    const { unmount } = renderAt(['/forgot-password']);
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'aarav@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send Reset Link/i }));

    expect(await screen.findByRole('heading', { name: /Recovery Link Sent/i })).toBeInTheDocument();
    expect(mockAuth.resetPasswordForEmail).toHaveBeenCalledWith(
      'aarav@example.com',
      expect.objectContaining({
        redirectTo: expect.stringContaining('/reset-password'),
      })
    );
    unmount();

    // Test Reset Password page
    useAuthStore.setState({ user: SAMPLE_USER, session: SAMPLE_SESSION });
    renderAt(['/reset-password']);

    fireEvent.change(screen.getByLabelText(/^New Password \*/i), {
      target: { value: 'NewWood@2026' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm New Password \*/i), {
      target: { value: 'NewWood@2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Update Password/i }));

    expect(
      await screen.findByRole('heading', { name: /Password Reset Complete/i })
    ).toBeInTheDocument();
    expect(mockAuth.updateUser).toHaveBeenCalledWith({ password: 'NewWood@2026' });
  });

  it('5. Guests can browse /shop, product details, /cart, /wishlist and /custom-furniture without login', async () => {
    const guestPaths = [
      { path: '/shop', heading: /All Handcrafted Furniture/i },
      {
        path: '/product/nilambur-royal-3-seater-teakwood-sofa',
        heading: /Nilambur Royal 3-Seater Teakwood Sofa/i,
      },
      { path: '/cart', heading: /Your Cart is Empty/i },
      { path: '/wishlist', heading: /Your Wishlist is Empty/i },
      { path: '/custom-furniture', heading: /Your Ideas\. Our Craftsmanship\./i },
    ];

    for (const entry of guestPaths) {
      const { unmount } = renderAt([entry.path]);
      expect(await screen.findByRole('heading', { name: entry.heading })).toBeInTheDocument();
      unmount();
    }
  });

  it('6. Protected checkout & account routes redirect guests to /login and return after login', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { user: SAMPLE_USER, session: SAMPLE_SESSION },
      error: null,
    });

    const protectedPaths = ['/checkout', '/profile', '/orders', '/enquiries', '/admin'];
    for (const path of protectedPaths) {
      const { unmount } = renderAt([path]);
      expect(await screen.findByRole('heading', { name: /Customer Login/i })).toBeInTheDocument();
      unmount();
    }

    // Redirect back to originally requested /profile after logging in
    renderAt(['/profile']);
    expect(await screen.findByRole('heading', { name: /Customer Login/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'aarav@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password \*/i), {
      target: { value: 'Teakwood@123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Login to Showroom/i }));

    expect(await screen.findByRole('heading', { name: /My Profile/i })).toBeInTheDocument();
  });

  it('7. Customer role is blocked from /admin dashboard while Admin role can access it', async () => {
    mockAuth.getSession.mockResolvedValue({
      data: { session: SAMPLE_SESSION },
      error: null,
    });
    mockAuth.getUser.mockResolvedValue({
      data: { user: SAMPLE_USER },
      error: null,
    });

    useAuthStore.setState({
      user: SAMPLE_USER,
      session: SAMPLE_SESSION,
      profile: {
        id: 'user-123',
        full_name: 'Aarav Sharma',
        email: 'aarav@example.com',
        phone: '+91 9876543210',
        address: '',
        city: '',
        pincode: '',
        role: 'customer',
      },
      role: 'customer',
      loading: false,
      initialized: true,
    });

    const { unmount } = renderAt(['/admin']);
    expect(
      await screen.findByRole('heading', { name: /Administrator Access Required/i })
    ).toBeInTheDocument();
    unmount();

    // Now test Admin role access (mock profile role='admin' response for fetchProfile)
    mockFrom.mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [], error: null }),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          id: 'user-123',
          full_name: 'Aarav Sharma',
          email: 'aarav@example.com',
          phone: '+91 9876543210',
          role: 'admin',
        },
        error: null,
      }),
      upsert: vi.fn().mockResolvedValue({ data: null, error: null }),
      insert: vi.fn().mockResolvedValue({ data: null, error: null }),
      delete: vi.fn().mockReturnThis(),
    }));

    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        products: [],
        categories: [],
        orders: [],
        enquiries: [],
        customers: [],
      }),
    }) as unknown as typeof fetch;

    try {
      useAuthStore.setState({ role: 'admin' });
      renderAt(['/admin']);
      expect(await screen.findByRole('heading', { name: /MSP FURNITURES Admin/i })).toBeInTheDocument();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('8. Session persistence on refresh restores user session and logged-in navbar, and logout clears access', async () => {
    mockAuth.getSession.mockResolvedValue({
      data: { session: SAMPLE_SESSION },
      error: null,
    });
    mockAuth.getUser.mockResolvedValue({
      data: { user: SAMPLE_USER },
      error: null,
    });

    useAuthStore.setState({
      user: null,
      session: null,
      profile: null,
      role: 'customer',
      loading: true,
      initialized: false,
      sessionExpiredMessage: null,
    });

    renderAt(['/profile']);

    expect(await screen.findByRole('heading', { name: /My Profile/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Aarav Sharma/i).length).toBeGreaterThan(0);

    // Open account dropdown to click Logout
    const accountMenuBtn = screen.getByRole('button', { name: /User Account Menu/i });
    fireEvent.click(accountMenuBtn);
    const logoutBtn = await screen.findByRole('menuitem', { name: /Logout/i });
    fireEvent.click(logoutBtn);

    await waitFor(() => {
      expect(mockAuth.signOut).toHaveBeenCalled();
      expect(useAuthStore.getState().user).toBeNull();
    });

    expect(
      await screen.findByRole('heading', {
        name: /Furniture That Makes Your\s+House a Home/i,
      })
    ).toBeInTheDocument();
  });

  it('9. Authenticated customer can view and update profile details', async () => {
    mockAuth.getSession.mockResolvedValue({
      data: { session: SAMPLE_SESSION },
      error: null,
    });
    mockAuth.getUser.mockResolvedValue({
      data: { user: SAMPLE_USER },
      error: null,
    });
    mockAuth.updateUser.mockResolvedValue({
      data: {
        user: {
          ...SAMPLE_USER,
          user_metadata: {
            full_name: 'Aarav V. Sharma',
            phone: '+91 9876543210',
            city: 'Hyderabad',
          },
        },
      },
      error: null,
    });

    useAuthStore.setState({
      user: SAMPLE_USER,
      session: SAMPLE_SESSION,
      profile: {
        id: 'user-123',
        full_name: 'Aarav Sharma',
        email: 'aarav@example.com',
        phone: '+91 9876543210',
        address: '',
        city: '',
        pincode: '',
      },
      loading: false,
      initialized: true,
    });

    renderAt(['/profile']);

    const nameInput = await screen.findByLabelText(/Full Name/i);
    fireEvent.change(nameInput, { target: { value: 'Aarav V. Sharma' } });
    fireEvent.change(screen.getByLabelText(/City/i), { target: { value: 'Hyderabad' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Profile/i }));

    expect(
      await screen.findByText(/Profile changes saved to your account\./i)
    ).toBeInTheDocument();
    expect(mockAuth.updateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          full_name: 'Aarav V. Sharma',
          city: 'Hyderabad',
        }),
      })
    );
  });

  it('10. Continue with Google blocks redirect to raw error JSON and displays helpful message when Supabase Google provider is disabled', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        external: {
          google: false,
          email: true,
        },
      }),
    }) as unknown as typeof fetch;

    renderAt(['/login']);

    const googleBtn = await screen.findByRole('button', { name: /Continue with Google/i });
    fireEvent.click(googleBtn);

    expect(
      await screen.findByText(/Google sign-in is not yet enabled on your Supabase project/i)
    ).toBeInTheDocument();
    expect(mockAuth.signInWithOAuth).not.toHaveBeenCalled();
  });

  it('11. Public /our-story page renders editorial header and founder note cleanly', async () => {
    renderAt(['/our-story']);

    expect(
      await screen.findByRole('heading', { name: /^Our story\.$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /More Than Furniture, We Create Comfort/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Shaik Mubeen Ahmed/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Explore Collection/i }).length).toBeGreaterThan(0);
  });

  it('12. Public /about page renders Founder & Co-Founder in row 1, 6 Managers next, and 8 Staff members with empty image slots cleanly', async () => {
    renderAt(['/about']);

    expect(
      await screen.findByRole('heading', { name: /The People Behind MSP/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Shaik Mubeen Ahmed/i)).toBeInTheDocument();
    expect(screen.getByText(/Co-Founder — MSP FURNITURES/i)).toBeInTheDocument();
    expect(screen.getByText(/2 Leaders/i)).toBeInTheDocument();
    expect(screen.getByText(/6 Managers/i)).toBeInTheDocument();
    expect(screen.getByText(/8 Staff Members/i)).toBeInTheDocument();
    expect(screen.getByText(/Showroom Manager/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Co-Founder — MSP FURNITURES photo placeholder/i)).toBeInTheDocument();
  });

  it('13. Public /contact page renders unified layout without removed intro text', async () => {
    renderAt(['/contact']);

    expect(
      await screen.findByRole('heading', { name: /Contact MSP FURNITURES/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Showroom Details/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Send Us a Message/i })).toBeInTheDocument();
    expect(screen.getAllByText(/10-103, Mayday Colony, Sarapaka/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Bhurgamphad Mandal, Bhadradri Kothagudem - 507128/i).length
    ).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Open in Google Maps/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Instagram/i })).toHaveAttribute(
      'href',
      'https://www.instagram.com/mspfurnitures?fqnt=MXBheW0yanJrdDU4cA=='
    );
    expect(
      screen.getByRole('link', { name: /Follow MSP FURNITURES on Instagram/i })
    ).toHaveAttribute(
      'href',
      'https://www.instagram.com/mspfurnitures?fqnt=MXBheW0yanJrdDU4cA=='
    );
    expect(
      screen.queryByText(/Whether you are furnishing a new home, upgrading your office/i)
    ).not.toBeInTheDocument();
  });

  it('14. Public /collections page renders unified static collections without removed subtitle or room tabs', async () => {
    renderAt(['/collections']);

    expect(
      await screen.findByRole('heading', { name: /MSP FURNITURES Collections/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Curated Living Spaces/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Ten signature wooden furniture categories crafted to harmonize/i)
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^All Collections$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Living & Lounge$/i })).not.toBeInTheDocument();
  });
});
