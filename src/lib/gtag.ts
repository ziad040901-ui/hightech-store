export const GA_ID = process.env.NEXT_PUBLIC_GA4_ID || process.env.NEXT_PUBLIC_GA_ID;

type GtagEventInput = {
  action: string;
  category?: string;
  label?: string;
  value?: number;
};

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

export function pageview(url: string) {
  if (!GA_ID || typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }

  // App Router navigation is client-side, so page views are sent manually.
  window.gtag("config", GA_ID, {
    page_path: url,
  });
}

export function event({ action, category, label, value }: GtagEventInput) {
  if (!GA_ID || typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }

  // Generic GA4 custom event helper used by UI interactions such as add_to_cart.
  window.gtag("event", action, {
    event_category: category,
    event_label: label,
    value,
  });
}
