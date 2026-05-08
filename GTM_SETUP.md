# Google Tag Manager Setup

This project includes a reusable Google Tag Manager integration for the Next.js App Router.

## Environment

Add your real GTM container ID in `.env.local`:

```env
NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX
```

The component returns `null` when the variable is empty, so the project builds safely before the real GTM container is available.

## Files

- `src/components/GoogleTagManager.tsx`
  - Loads GTM globally with `next/script`.
  - Initializes `window.dataLayer`.
  - Adds the GTM `noscript` iframe fallback.

- `src/lib/gtm.ts`
  - Exports `GTM_ID`.
  - Exports `dataLayerPush(event)` for custom events.

- `src/app/layout.tsx`
  - Mounts `<GoogleTagManager />` globally next to the existing GA4 component.

- `src/hooks/useOptimisticCart.ts`
  - Pushes an example `add_to_cart` ecommerce event to `window.dataLayer`.

## Testing

1. Set a real `NEXT_PUBLIC_GTM_ID`.
2. Run the app.
3. Open DevTools and verify `window.dataLayer`.
4. Add a product to the cart.
5. Confirm that the latest `dataLayer` entries include `event: "add_to_cart"` and an `ecommerce.items` payload.

## Notes

- GA4 remains loaded by `src/components/GoogleAnalytics.tsx`.
- The legacy GTM loader inside `AnalyticsScripts.tsx` is disabled to avoid duplicate GTM script loading.
- CSP already allows `https://www.googletagmanager.com` in `src/proxy.ts`.
