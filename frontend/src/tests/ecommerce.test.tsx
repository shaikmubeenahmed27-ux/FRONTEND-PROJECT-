import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Session, User } from '@supabase/supabase-js';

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
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';

const AUTH_USER = {
  id: 'user-999',
  email: 'meera@example.com',
  user_metadata: {
    full_name: 'Meera Krishnan',
    phone: '+91 9811122233',
  },
} as unknown as User;

const AUTH_SESSION = {
  access_token: 'token-xyz',
  user: AUTH_USER,
} as unknown as Session;

function renderAuthenticated(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
    </MemoryRouter>
  );
}

const originalFetch = globalThis.fetch;

describe('Authenticated MSP FURNITURES E-Commerce Functionality', () => {
  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuth.getSession.mockResolvedValue({ data: { session: AUTH_SESSION }, error: null });
    mockAuth.getUser.mockResolvedValue({ data: { user: AUTH_USER }, error: null });

    globalThis.fetch = vi.fn().mockImplementation(async (url: RequestInfo | URL) => {
      const target = String(url);
      if (target.includes('/api/payments/config')) {
        return new Response(JSON.stringify({ configured: false, keyId: null, currency: 'INR' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (target.includes('/api/customer/addresses')) {
        return new Response(JSON.stringify({ addresses: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (target.includes('/api/customer/cart/merge')) {
        const items = useCartStore.getState().items;
        return new Response(JSON.stringify({ items }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (
        target.includes('/api/customer/checkout/create-order') ||
        target.includes('/api/customer/orders/order-test-1')
      ) {
        return new Response(
          JSON.stringify({
            order: {
              id: 'order-test-1',
              user_id: 'user-999',
              order_number: 'MSP-TEST-1',
              status: 'Pending',
              payment_status: 'Pending',
              payment_method: 'upi',
              total_amount: 68500,
              items: [],
              notes: 'Payment: UPI QR Scan (UTR/Ref: 432198765432)',
              created_at: new Date().toISOString(),
            },
            transactions: [],
          }),
          { status: target.includes('create-order') ? 201 : 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (target.includes('/api/payments/razorpay/create-order')) {
        return new Response(
          JSON.stringify({
            code: 'RAZORPAY_NOT_CONFIGURED',
            error: 'Razorpay credentials are not configured on the backend server.',
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as unknown as typeof fetch;

    useCartStore.getState().setAuthContext(null, null);
    useCartStore.getState().clearCart();
    useWishlistStore.getState().clearWishlist();
    useAuthStore.setState({
      user: AUTH_USER,
      session: AUTH_SESSION,
      profile: {
        id: 'user-999',
        full_name: 'Meera Krishnan',
        email: 'meera@example.com',
        phone: '+91 9811122233',
        address: '',
        city: '',
        pincode: '',
      },
      loading: false,
      initialized: true,
      isConfigured: true,
      sessionExpiredMessage: null,
    });
  });

  it('Shop search, category filter, and Clear Filters work cleanly', async () => {
    renderAuthenticated(['/shop']);

    expect(
      await screen.findByRole('heading', { name: /All Handcrafted Furniture/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Showing/i)).toHaveTextContent('33');

    const searchInput = screen.getByLabelText(/Search furniture products/i);
    fireEvent.change(searchInput, { target: { value: 'Takht' } });
    expect(screen.getByText(/Awadh Heritage Carved Teak Takht/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear Filters/i }));
    expect(screen.getByText(/Showing/i)).toHaveTextContent('33');
  });

  it('Product details, Cart quantity update, and WhatsApp enquiry summary work', async () => {
    renderAuthenticated(['/product/nilambur-royal-3-seater-teakwood-sofa']);

    expect(
      await screen.findByRole('heading', { name: /Nilambur Royal 3-Seater Teakwood Sofa/i })
    ).toBeInTheDocument();

    // WhatsApp enquiry link present
    const whatsappLink = screen.getByRole('link', { name: /Enquire on WhatsApp/i });
    expect(whatsappLink).toHaveAttribute(
      'href',
      expect.stringContaining('Nilambur%20Royal%203-Seater%20Teakwood%20Sofa')
    );

    // Add to Cart and open Cart
    fireEvent.click(screen.getAllByRole('button', { name: /Add to Cart/i })[0]);
    expect(useCartStore.getState().getTotalItems()).toBe(1);

    cleanup();
    renderAuthenticated(['/cart']);

    expect(await screen.findByRole('heading', { name: /Shopping Cart/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Nilambur Royal 3-Seater Teakwood Sofa/i })
    ).toBeInTheDocument();

    // Increase quantity
    fireEvent.click(screen.getByRole('button', { name: /Increase quantity/i }));
    expect(useCartStore.getState().getTotalItems()).toBe(2);

    // Secondary WhatsApp quotation toggle still prepares message cleanly
    fireEvent.click(screen.getByRole('button', { name: /Or Request Quotation via WhatsApp/i }));
    expect(await screen.findByText(/Prepared WhatsApp Message/i)).toBeInTheDocument();
    expect(screen.getByText(/Qty: 2/i)).toBeInTheDocument();
  });

  it('Guest can add to cart with localStorage persistence, Proceed to Checkout redirects to Login, and Login returns to Checkout with merged cart', async () => {
    // Switch to guest user
    mockAuth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    mockAuth.getUser.mockResolvedValue({ data: { user: null }, error: null });
    useAuthStore.setState({
      user: null,
      session: null,
      profile: null,
      role: 'customer',
      loading: false,
      initialized: true,
    });

    try {
      const { unmount } = renderAuthenticated(['/product/nilambur-royal-3-seater-teakwood-sofa']);
      expect(
        await screen.findByRole('heading', { name: /Nilambur Royal 3-Seater Teakwood Sofa/i })
      ).toBeInTheDocument();

      // Add product to cart as guest
      fireEvent.click(screen.getAllByRole('button', { name: /Add to Cart/i })[0]);
      expect(useCartStore.getState().getTotalItems()).toBe(1);
      expect(localStorage.getItem('msp-furnitures-cart-v1')).toContain(
        'nilambur-royal-3-seater-teakwood-sofa'
      );
      unmount();

      // Visit Cart as guest and click Proceed to Checkout -> redirects to /login
      renderAuthenticated(['/cart']);
      expect(await screen.findByRole('heading', { name: /Shopping Cart/i })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Checkout/i }));

      expect(await screen.findByRole('heading', { name: /Customer Login/i })).toBeInTheDocument();
      expect(
        screen.getByText(/All items in your shopping cart will remain saved\./i)
      ).toBeInTheDocument();

      // Sign in -> returns to /checkout with guest item still intact
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: AUTH_USER, session: AUTH_SESSION },
        error: null,
      });

      fireEvent.change(screen.getByLabelText(/Email Address/i), {
        target: { value: 'meera@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/^Password \*/i), {
        target: { value: 'Teakwood@123' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Login to Showroom/i }));

      expect(
        await screen.findByRole('heading', { name: /^Checkout$/i })
      ).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /Delivery Details/i })).toBeInTheDocument();
      expect(
        screen.getAllByText(/Nilambur Royal 3-Seater Teakwood Sofa/i).length
      ).toBeGreaterThan(0);
      expect(useCartStore.getState().getTotalItems()).toBe(1);
    } finally {
      // globalThis.fetch restored in afterEach
    }
  });

  it('Checkout offers Card and Multi-UPI options and opens UPI QR scanner only after clicking Confirm with UPI', async () => {
    const sofaProduct = {
      id: 'nilambur-royal-sofa-3',
      slug: 'nilambur-royal-3-seater-teakwood-sofa',
      name: 'Nilambur Royal 3-Seater Teakwood Sofa',
      category: 'Teakwood Sofas',
      categorySlug: 'teakwood-sofas',
      price: 68500,
      shortDescription: 'Handcrafted teak sofa',
      fullDescription: 'Handcrafted teak sofa full description',
      images: ['/images/products/sofa-1.jpg'],
      material: 'Nilambur Teakwood',
      dimensions: '210 × 85 × 82 cm',
      colors: [{ name: 'Natural Teak', hex: '#A6754B' }],
      featured: true,
      bestseller: true,
      customizable: true,
      createdAt: '2025-01-01',
    };
    useCartStore.getState().addItem(sofaProduct, 1, 'Natural Teak');

    renderAuthenticated(['/checkout']);

    expect(await screen.findByRole('heading', { name: /^Checkout$/i })).toBeInTheDocument();
    expect(
      screen.queryByText(/Razorpay Gateway Credentials Required/i)
    ).not.toBeInTheDocument();

    // QR scanner must NOT be visible before clicking Confirm with UPI
    expect(screen.queryByAltText(/MSP FURNITURES UPI QR Code Scanner/i)).not.toBeInTheDocument();

    // Multi-UPI options & Card option are present
    expect(screen.getByRole('button', { name: /Google Pay/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /PhonePe/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Paytm/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Credit \/ Debit Card/i)).toBeInTheDocument();

    // Switch to Card to confirm Card options render cleanly, then return to UPI + PhonePe
    fireEvent.click(screen.getByLabelText(/Credit \/ Debit Card/i));
    expect(screen.getByText(/Card on Delivery \(Portable POS Swipe\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirm Card Order/i })).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/UPI \(GPay, PhonePe, Paytm & BHIM\)/i));
    fireEvent.click(screen.getByRole('button', { name: /PhonePe/i }));

    fireEvent.change(screen.getByLabelText(/Full Name \*/i), {
      target: { value: 'Meera Krishnan' },
    });
    fireEvent.change(screen.getByLabelText(/Phone Number \*/i), {
      target: { value: '9811122233' },
    });
    fireEvent.change(screen.getByLabelText(/Street Address \/ Landmark \*/i), {
      target: { value: '42 Jubilee Hills Road No. 12' },
    });
    fireEvent.change(screen.getByLabelText(/City \*/i), {
      target: { value: 'Hyderabad' },
    });
    fireEvent.change(screen.getByLabelText(/PIN Code \*/i), {
      target: { value: '500033' },
    });

    // Click Confirm with UPI -> Scanner modal opens!
    fireEvent.click(screen.getByRole('button', { name: /Confirm with UPI/i }));

    const scannerDialog = await screen.findByRole('dialog');
    expect(scannerDialog).toBeInTheDocument();
    expect(
      screen.getByAltText(/MSP FURNITURES UPI QR Code Scanner/i)
    ).toHaveAttribute('src', '/images/upi-qr-scanner.jpg');

    fireEvent.change(screen.getByLabelText(/UPI Transaction ID \/ UTR/i), {
      target: { value: '432198765432' },
    });
    fireEvent.click(screen.getByRole('button', { name: /I Have Paid — Complete Order/i }));

    expect(
      await screen.findByRole('heading', { name: /Order Placed — UPI Verification Pending/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/MSP-TEST-1/i).length).toBeGreaterThan(0);
  });

  it('Wishlist save and Move to Cart work cleanly', async () => {
    renderAuthenticated(['/shop']);
    expect(
      await screen.findByRole('heading', { name: /All Handcrafted Furniture/i })
    ).toBeInTheDocument();

    const wishlistBtn = screen.getByRole('button', {
      name: /Save Nilambur Royal 3-Seater Teakwood Sofa to wishlist/i,
    });
    fireEvent.click(wishlistBtn);
    expect(useWishlistStore.getState().items.length).toBe(1);

    cleanup();
    renderAuthenticated(['/wishlist']);

    expect(await screen.findByRole('heading', { name: /Your Wishlist/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Move to Cart/i }));

    expect(useWishlistStore.getState().items.length).toBe(0);
    expect(useCartStore.getState().getTotalItems()).toBe(1);
    expect(await screen.findByRole('heading', { name: /Your Wishlist is Empty/i })).toBeInTheDocument();
  });

  it('Custom Furniture pre-fills customer details and prepares WhatsApp brief', async () => {
    renderAuthenticated(['/custom-furniture']);

    expect(
      await screen.findByRole('heading', { name: /Your Ideas\. Our Craftsmanship\./i })
    ).toBeInTheDocument();

    expect(screen.getByLabelText(/Customer Name/i)).toHaveValue('Meera Krishnan');
    expect(screen.getByLabelText(/Email Address/i)).toHaveValue('meera@example.com');

    fireEvent.change(screen.getByLabelText(/Required Dimensions/i), {
      target: { value: '72 x 36 x 18 inches' },
    });
    fireEvent.change(screen.getByLabelText(/Preferred Colour & Finish/i), {
      target: { value: 'Matte Walnut Polish' },
    });
    fireEvent.change(screen.getByLabelText(/Design Description & Requirements/i), {
      target: { value: 'Traditional solid teak takht with subtle carved corner legs and bolster support.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Prepare Custom Enquiry/i }));
    expect(
      await screen.findByRole('heading', { name: /Your WhatsApp Enquiry Message is Ready/i })
    ).toBeInTheDocument();
  });
});
