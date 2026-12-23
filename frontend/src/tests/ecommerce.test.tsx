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
      if (target.includes('/api/payments/upi/generate-qr')) {
        return new Response(
          JSON.stringify({
            orderId: 'order-test-1',
            orderNumber: 'MSP-TEST-1',
            amount: 58500,
            currency: 'INR',
            merchantName: 'MSP FURNITURES',
            upiId: 'mspfurnitures@upi',
            upiUri:
              'upi://pay?pa=mspfurnitures%40upi&pn=MSP%20FURNITURES&am=58500.00&cu=INR&tn=MSP-TEST-1',
            qrDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
            qrSource: 'merchant-upi-uri',
            paymentStatus: 'Pending',
            verificationRequired: true,
            gatewayVerificationAvailable: false,
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (target.includes('/api/payments/upi/submit-reference')) {
        return new Response(
          JSON.stringify({
            recorded: true,
            paymentStatus: 'Pending Verification',
            order: {
              id: 'order-test-1',
              user_id: 'user-999',
              order_number: 'MSP-TEST-1',
              status: 'Pending',
              payment_status: 'Pending Verification',
              payment_method: 'upi',
              payment_transaction_id: '432198765432',
              total_amount: 58500,
              items: [],
              notes: 'Payment: UPI Dynamic QR',
              created_at: new Date().toISOString(),
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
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
      savedAddresses: [],
      addressesLoaded: true,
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
    expect(screen.queryByText(/Showroom Catalog/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Browse solid teakwood & hardwood designs with transparent INR pricing/i)
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Showing/i)).toHaveTextContent('42');

    const searchInput = screen.getByLabelText(/Search furniture products/i);
    fireEvent.change(searchInput, { target: { value: 'Takht' } });
    expect(screen.getByText(/Awadh Heritage Carved Teak Takht/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear Filters/i }));
    expect(screen.getByText(/Showing/i)).toHaveTextContent('42');

    // Quick budget filter & 1-click inline Add to Cart stepper work on product card
    fireEvent.click(screen.getByRole('button', { name: /Under ₹25,000/i }));
    expect(screen.getByText(/Showing/i)).not.toHaveTextContent('42 of 42');

    fireEvent.click(screen.getAllByRole('button', { name: /^Add to Cart$/i })[0]);
    expect(useCartStore.getState().getTotalItems()).toBe(1);
    expect(screen.getByRole('link', { name: /View Cart \(1\)/i })).toBeInTheDocument();
  });

  it('Product details, Cart quantity update, and WhatsApp enquiry summary work', async () => {
    renderAuthenticated(['/product/nilambur-royal-3-seater-teakwood-sofa']);

    expect(
      await screen.findByRole('heading', { name: /Nilambur Royal 3-Seater Teakwood Sofa/i })
    ).toBeInTheDocument();

    // Indicative pricing disclaimer and long narrative copy removed
    expect(screen.queryByText(/Indicative Sample Price/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Standard showroom pricing is indicative/i)).not.toBeInTheDocument();

    // 3D interactive view switcher works cleanly (image shown first; 3D activates on click)
    expect(screen.getByAltText(/Nilambur Royal 3-Seater Teakwood Sofa view 1/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /3D Interactive View/i }));
    expect(screen.getByRole('button', { name: /3\/4 View/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Front$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Side$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Top$/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^(?:Product Photo|Photos \()/i }));
    expect(screen.getByAltText(/Nilambur Royal 3-Seater Teakwood Sofa view 1/i)).toBeInTheDocument();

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
      expect(screen.getByRole('heading', { name: /Order Summary/i })).toBeInTheDocument();
      expect(
        screen.getAllByText(/Nilambur Royal 3-Seater Teakwood Sofa/i).length
      ).toBeGreaterThan(0);
      expect(useCartStore.getState().getTotalItems()).toBe(1);
    } finally {
      // globalThis.fetch restored in afterEach
    }
  });

  it('Smart Address Confirmation lets customer choose YES/NO and Proceed to Pay opens dynamic UPI QR page without faking Paid status', async () => {
    const sofaProduct = {
      id: 'msp-sofa-01',
      slug: 'nilambur-royal-3-seater-teakwood-sofa',
      name: 'Nilambur Royal 3-Seater Teakwood Sofa',
      category: 'Teakwood Sofas',
      categorySlug: 'teakwood-sofas',
      price: 58500,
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

    const savedAddr = {
      id: 'addr-1',
      user_id: 'user-999',
      label: 'Home',
      full_name: 'Meera Krishnan',
      phone: '9811122233',
      house_flat_no: 'Plot 14, Villa 2',
      street_area: 'Jubilee Hills Road No. 12',
      landmark: 'Near Botanical Park',
      address_line: 'Plot 14, Villa 2, Jubilee Hills Road No. 12, Near Botanical Park',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500033',
      country: 'India',
      is_default: true,
    };

    // Mock /api/customer/addresses to return saved address
    const prevFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (String(url).includes('/api/customer/addresses')) {
        return new Response(JSON.stringify({ addresses: [savedAddr] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return (prevFetch as any)(url, init);
    }) as unknown as typeof fetch;

    useAuthStore.setState({
      savedAddresses: [savedAddr],
      addressesLoaded: true,
    });

    renderAuthenticated(['/checkout']);

    // Smart confirmation prompt appears cleanly
    expect(
      await screen.findByRole('heading', {
        name: /Do you want to continue with your saved delivery address\?/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/Plot 14, Villa 2/i)).toBeInTheDocument();

    // Clicking NO opens editable alternative address form without mutating saved default address
    fireEvent.click(screen.getByRole('button', { name: /NO – Enter a different address/i }));
    expect(
      await screen.findByRole('heading', { name: /Enter Different Delivery Address/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/House \/ Flat Number \*/i)).toBeInTheDocument();

    // Switch back and click YES – Continue with this address
    fireEvent.click(screen.getByRole('button', { name: /Use Saved Address/i }));
    fireEvent.click(screen.getByRole('button', { name: /YES – Continue with this address/i }));

    expect(
      await screen.findByRole('heading', { name: /Delivery Details Confirmed/i })
    ).toBeInTheDocument();

    // Verify UPI App Options (PhonePe, GPay, Paytm, Other UPI) appear inside Dynamic UPI QR Code
    expect(screen.getByText(/Select UPI Payment App/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /GPay/i }));

    // Click Proceed to Pay -> navigates to dynamic QR Payment page
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Pay/i }));

    expect(await screen.findByRole('heading', { name: /Order MSP-TEST-1/i })).toBeInTheDocument();
    const qrImage = await screen.findByAltText(/Dynamic UPI QR Code for MSP-TEST-1/i);
    expect(qrImage).toHaveAttribute('src', expect.stringMatching(/^data:image\/png;base64,/));

    // App-specific Pay button switches cleanly (GPay -> tez://upi/pay?..., PhonePe -> phonepe://pay?...)
    const gpayLink = screen.getByRole('link', { name: /Pay with GPay/i });
    expect(gpayLink).toHaveAttribute(
      'href',
      'tez://upi/pay?pa=mspfurnitures%40upi&pn=MSP%20FURNITURES&am=58500.00&cu=INR&tn=MSP-TEST-1'
    );
    fireEvent.click(screen.getByRole('radio', { name: /PhonePe/i }));
    const phonepeLink = screen.getByRole('link', { name: /Pay with PhonePe/i });
    expect(phonepeLink).toHaveAttribute(
      'href',
      'phonepe://pay?pa=mspfurnitures%40upi&pn=MSP%20FURNITURES&am=58500.00&cu=INR&tn=MSP-TEST-1'
    );

    const payAppLink = screen.getByRole('link', { name: /Pay using UPI App/i });
    expect(payAppLink).toHaveAttribute(
      'href',
      'upi://pay?pa=mspfurnitures%40upi&pn=MSP%20FURNITURES&am=58500.00&cu=INR&tn=MSP-TEST-1'
    );
    expect(screen.getByText(/Status: Pending/i)).toBeInTheDocument();

    // Submitting UTR sets Pending Verification cleanly without falsely marking Paid
    fireEvent.change(screen.getByLabelText(/UPI Transaction Reference \/ UTR/i), {
      target: { value: '432198765432' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit UTR/i }));
    expect(await screen.findByText(/Status: Pending Verification/i)).toBeInTheDocument();
  });

  it('Cash / Pay on Delivery places order immediately with Estimated Delivery Date and live Order Tracking', async () => {
    const sofaProduct = {
      id: 'msp-sofa-01',
      slug: 'nilambur-royal-3-seater-teakwood-sofa',
      name: 'Nilambur Royal 3-Seater Teakwood Sofa',
      category: 'Teakwood Sofas',
      categorySlug: 'teakwood-sofas',
      price: 58500,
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

    const savedAddr = {
      id: 'addr-1',
      user_id: 'user-999',
      label: 'Home',
      full_name: 'Meera Krishnan',
      phone: '9811122233',
      house_flat_no: 'Plot 14, Villa 2',
      street_area: 'Jubilee Hills Road No. 12',
      landmark: 'Near Botanical Park',
      address_line: 'Plot 14, Villa 2, Jubilee Hills Road No. 12, Near Botanical Park',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500033',
      country: 'India',
      is_default: true,
    };

    const codOrder = {
      id: 'order-cod-1',
      user_id: 'user-999',
      order_number: 'MSP-COD-101',
      status: 'Pending',
      payment_status: 'Unpaid',
      payment_method: 'cod',
      total_amount: 58500,
      shipping_address: savedAddr,
      items: [
        {
          productId: 'msp-sofa-01',
          name: 'Nilambur Royal 3-Seater Teakwood Sofa',
          category: 'Teakwood Sofas',
          price: 58500,
          quantity: 1,
          selectedColor: 'Natural Teak',
        },
      ],
      notes: 'Payment: Cash / Pay on Delivery',
      created_at: new Date().toISOString(),
    };

    const prevFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      const target = String(url);
      if (target.includes('/api/customer/addresses')) {
        return new Response(JSON.stringify({ addresses: [savedAddr] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (target.includes('/api/customer/checkout/create-order')) {
        return new Response(JSON.stringify({ order: codOrder, transactions: [] }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (target.includes('/api/customer/orders/order-cod-1')) {
        return new Response(JSON.stringify({ order: codOrder, transactions: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return (prevFetch as any)(url, init);
    }) as unknown as typeof fetch;

    useAuthStore.setState({
      savedAddresses: [savedAddr],
      addressesLoaded: true,
    });

    renderAuthenticated(['/checkout']);

    fireEvent.click(
      await screen.findByRole('button', { name: /YES – Continue with this address/i })
    );
    expect(
      await screen.findByRole('heading', { name: /Delivery Details Confirmed/i })
    ).toBeInTheDocument();

    // Choose Cash / Pay on Delivery
    fireEvent.click(screen.getByRole('radio', { name: /Cash \/ Pay on Delivery/i }));
    expect(screen.getByText(/Estimated Delivery:/i)).toBeInTheDocument();

    // Place Order (Pay on Delivery) -> opens confirmation with Delivery Date & Order Tracker
    fireEvent.click(screen.getByRole('button', { name: /Place Order \(Pay on Delivery\)/i }));

    expect(
      await screen.findByRole('heading', { name: /Thank You for Your Order!/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/MSP-COD-101/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Estimated Delivery Date:/i).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/Order tracking timeline/i)).toBeInTheDocument();
    expect(screen.getByText(/Crafting & Polish/i)).toBeInTheDocument();
    expect(screen.getByText(/Out for Delivery/i)).toBeInTheDocument();

    // Click Track Order -> opens Order Details tracking section
    fireEvent.click(screen.getByRole('link', { name: /Track Order/i }));
    expect(await screen.findByText(/Order Tracking & Delivery Schedule/i)).toBeInTheDocument();
    expect(screen.getByText(/Current Stage: Pending/i)).toBeInTheDocument();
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
