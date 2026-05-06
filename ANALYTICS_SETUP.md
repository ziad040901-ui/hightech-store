# GA4 Analytics Setup

This project loads Google Analytics 4 globally with the Next.js App Router.

## Environment

Set the GA4 Measurement ID in `.env.local`:

```env
NEXT_PUBLIC_GA_ID=G-4LZE7FTQ3W
```

## Files

- `src/components/GoogleAnalytics.tsx`
  - Loads `gtag.js` once with `next/script`.
  - Initializes GA4 with `send_page_view: false`.
  - Tracks App Router page views on route/search-param changes.

- `src/lib/gtag.ts`
  - Exports `pageview(url)`.
  - Exports `event({ action, category, label, value })`.

- `src/app/layout.tsx`
  - Mounts `<GoogleAnalytics />` globally.

- `src/hooks/useOptimisticCart.ts`
  - Includes an example custom GA4 event for `add_to_cart`.

## Usage

```ts
import { event } from "@/lib/gtag";

event({
  action: "add_to_cart",
  category: "ecommerce",
  label: "Product name",
  value: 99,
});
```

## Notes

- The implementation uses `NEXT_PUBLIC_GA_ID`, not `NEXT_PUBLIC_GA_MEASUREMENT_ID`.
- `AnalyticsScripts.tsx` avoids loading its legacy GA script when `NEXT_PUBLIC_GA_ID` exists, preventing duplicate GA script loading.
- Page views are tracked manually because App Router navigation happens client-side.
