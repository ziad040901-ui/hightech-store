# Payment System Setup Guide

## Overview
This project now includes a complete payment system powered by Stripe. Follow this guide to set up and configure it.

## Installation & Setup

### 1. Install Stripe Account
- Go to [stripe.com](https://stripe.com)
- Sign up for a free account
- Navigate to the [Dashboard API Keys](https://dashboard.stripe.com/apikeys)

### 2. Get Your API Keys
- Copy your **Publishable Key** (starts with `pk_test_`)
- Copy your **Secret Key** (starts with `sk_test_`)

### 3. Configure Environment Variables
Update `.env.local` with your Stripe keys:

```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE
STRIPE_SECRET_KEY=sk_test_YOUR_KEY_HERE
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Webhook Setup (for production)
When deploying to production:
- Go to [Webhook Endpoints](https://dashboard.stripe.com/webhooks)
- Create a new endpoint pointing to: `https://yourdomain.com/api/webhook`
- Subscribe to: `checkout.session.completed`, `payment_intent.succeeded`, `payment_intent.payment_failed`
- Add the webhook signing secret to `.env.local`:
```env
STRIPE_WEBHOOK_SECRET=whsec_YOUR_SECRET_HERE
```

## Testing Payments

### Test Credit Cards
Stripe provides test cards for development:
- **Successful payment**: `4242 4242 4242 4242`
- **Failed payment**: `4000 0000 0000 0002`
- **Requires authentication**: `4000 2500 0000 3155`

For expiry, use any future date (e.g., 12/25)
For CVC, use any 3 digits (e.g., 123)

## Features

### 1. **Shopping Cart**
- Add products to cart
- Update quantities
- Remove items

### 2. **Checkout**
- Stripe hosted checkout page
- Automatic email collection
- Secure payment processing

### 3. **Payment Success/Cancellation**
- Success page after payment
- Easy cart recovery if payment cancelled
- Cart persists with zustand store

### 4. **Webhooks**
- Payment confirmation handling
- Failed payment notifications
- Event logging
- Duplicate-event protection through webhook idempotency

## File Structure

```
src/
├── app/
│   ├── api/
│   │   ├── checkout/route.ts          # Creates Stripe checkout session
│   │   └── webhook/route.ts            # Handles Stripe webhooks
│   ├── cart/page.tsx                   # Shopping cart page
│   ├── checkout/
│   │   ├── success/page.tsx            # Payment success page
│   │   └── cancel/page.tsx             # Payment cancelled page
│   └── products/page.tsx               # Updated to show products
├── components/
│   ├── ProductCard.tsx                 # Updated with add to cart
│   ├── Cart.tsx                        # Cart summary component
│   └── Navbar.tsx                      # Updated navigation
└── lib/
    └── store.ts                        # Zustand cart state management
```

## Key Components

### Store (zustand)
- Global cart state management
- Add/remove items
- Update quantities
- Calculate totals

### API Routes
- **POST /api/checkout**: Creates Stripe checkout session
- **POST /api/webhook**: Handles payment events

### Pages
- `/cart`: Shopping cart display
- `/checkout/success`: Payment confirmation
- `/checkout/cancel`: Payment cancellation

## Usage Flow

1. User adds products to cart
2. User views cart at `/cart`
3. User clicks "Procéder au Paiement" (Proceed to Payment)
4. Redirected to Stripe hosted checkout
5. Payment processed securely by Stripe
6. Redirected to success/cancel page
7. Cart cleared on success

## Security Notes

- API keys are stored securely in environment variables
- Stripe handles all sensitive payment data
- No credit card data touches your server
- Webhook signatures are verified
- Security headers are enforced in `src/middleware.ts`
- Payment inputs are sanitized and validated server-side
- API CORS is restricted to configured origins

## Monitoring

- `GET /api/metrics` returns a JSON snapshot of payment/webhook metrics
- `GET /api/metrics` with `Accept: text/plain` returns Prometheus-style metrics
- Payment session creation and webhook processing emit structured server logs
- `GET /api/monitoring/alerts` returns a simple payment health summary with recent errors

## Hardening Added To The Project

- Checkout now rebuilds cart pricing from the server catalog instead of trusting client-side prices
- Shipping calculation also uses trusted server-side product data
- Sensitive POST routes reject untrusted origins
- Production requests can be redirected to HTTPS through middleware when `x-forwarded-proto` is available
- Webhook duplicate events are ignored through an idempotency guard

## Next Steps

1. Test with test credit cards
2. Verify webhooks in development (use Stripe CLI)
3. Deploy to production
4. Switch to live API keys when ready
5. Configure production webhook URL

## Troubleshooting

### "Stripe failed to load"
- Check `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is set correctly

### "Failed to create checkout session"
- Verify `STRIPE_SECRET_KEY` is correct
- Check API keys have access to your Stripe account

### Products not showing prices
- Ensure `NEXT_PUBLIC_APP_URL` is set correctly
- Check network tab in browser console

## Production Checklist

- [ ] Switch to live Stripe API keys
- [ ] Update `NEXT_PUBLIC_APP_URL` to production domain
- [ ] Set up webhook signing secret
- [ ] Configure CORS if needed
- [ ] Add logging/monitoring for payments
- [ ] Test payment flow end-to-end
- [ ] Set up email notifications
- [ ] Configure SSL/HTTPS certificate

For more help, visit [Stripe Documentation](https://stripe.com/docs)
