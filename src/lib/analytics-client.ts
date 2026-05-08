import type { CartItem, Product } from "@/lib/store";
import {
  HOME_EXPERIMENT_NAME,
  HOME_VARIANT_COOKIE,
  PRODUCT_LAYOUT_EXPERIMENT_NAME,
  PRODUCT_LAYOUT_VARIANT_COOKIE,
} from "@/lib/experiments";
import {
  ANALYTICS_CONSENT_ACCEPTED,
  ANALYTICS_CONSENT_DENIED,
  hasAnalyticsConsent,
  readAnalyticsConsentValue,
  writeAnalyticsConsentValue,
} from "@/lib/analytics-consent";

export const ANALYTICS_CONSENT_EVENT = "analytics:consent-changed";
export const ANALYTICS_SESSION_STORAGE_KEY = "analytics-session-id";

type AnalyticsConsentState = "unknown" | "granted" | "denied";

type TrackOptions = {
  allowWithoutConsent?: boolean;
  onceKey?: string;
};

type PurchasePayload = {
  orderId: string;
  totalAmount: number;
  taxAmount?: number;
  shippingAmount?: number;
  coupon?: string | null;
  carrier?: string | null;
  shippingLabel?: string | null;
  itemCount?: number;
  items?: Array<{
    productId?: number;
    name?: string;
    category?: string;
    quantity: number;
    unitPrice?: number;
  }>;
};

type TrackingContext = {
  consent: AnalyticsConsentState;
  sessionId: string | null;
  experimentName: string | null;
  variant: string | null;
  path: string;
  url: string;
};

type EcommerceItem = {
  item_id: string;
  item_name: string;
  item_category: string;
  item_brand?: string;
  price: number;
  quantity: number;
};

type EcommercePayload = {
  currency?: string;
  value?: number;
  coupon?: string | null;
  shipping_tier?: string | null;
  payment_type?: string | null;
  shipping?: number;
  tax?: number;
  transaction_id?: string;
  items: EcommerceItem[];
};

export type CustomTrackedItem = {
  id?: number | string;
  name?: string;
  category?: string;
  brand?: string;
  price?: number;
  quantity?: number;
};

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
    plausible?: (
      eventName: string,
      options?: { props?: Record<string, string | number | boolean | null> }
    ) => void;
    _paq?: Array<unknown[]>;
  }
}

function readCookie(name: string) {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = `${name}=`;
  const cookie = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix));

  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null;
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
}

function toPrimitive(value: unknown) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  return JSON.stringify(value);
}

function getSessionStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function getAnalyticsConsentState(): AnalyticsConsentState {
  if (typeof window === "undefined") {
    return "unknown";
  }

  const stored = readAnalyticsConsentValue();

  if (hasAnalyticsConsent()) {
    return "granted";
  }

  if (stored === ANALYTICS_CONSENT_DENIED) {
    return "denied";
  }

  return "unknown";
}

export function setAnalyticsConsentState(nextState: "accepted" | "granted" | "denied") {
  if (typeof window === "undefined") {
    return;
  }

  const storedState =
    nextState === "denied" ? ANALYTICS_CONSENT_DENIED : ANALYTICS_CONSENT_ACCEPTED;
  const normalizedState = storedState === ANALYTICS_CONSENT_DENIED ? "denied" : "granted";

  writeAnalyticsConsentValue(storedState);
  window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_EVENT, { detail: normalizedState }));
}

export function getAnalyticsSessionId() {
  if (typeof window === "undefined") {
    return null;
  }

  const storage = getSessionStorage();
  if (!storage) {
    return null;
  }

  const existingId = storage.getItem(ANALYTICS_SESSION_STORAGE_KEY);
  if (existingId) {
    return existingId;
  }

  const nextId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  storage.setItem(ANALYTICS_SESSION_STORAGE_KEY, nextId);
  return nextId;
}

export function getExperimentVariant() {
  return readCookie(HOME_VARIANT_COOKIE);
}

export function getExperimentContext() {
  const productVariant = readCookie(PRODUCT_LAYOUT_VARIANT_COOKIE);
  if (productVariant) {
    return {
      experimentName: PRODUCT_LAYOUT_EXPERIMENT_NAME,
      variant: productVariant,
    };
  }

  const homeVariant = readCookie(HOME_VARIANT_COOKIE);
  if (homeVariant) {
    return {
      experimentName: HOME_EXPERIMENT_NAME,
      variant: homeVariant,
    };
  }

  return {
    experimentName: null,
    variant: null,
  };
}

function hasBeenTracked(onceKey: string) {
  const storage = getSessionStorage();
  if (!storage) {
    return false;
  }

  return storage.getItem(`analytics-once:${onceKey}`) === "1";
}

function markTracked(onceKey: string) {
  const storage = getSessionStorage();
  if (!storage) {
    return;
  }

  storage.setItem(`analytics-once:${onceKey}`, "1");
}

function sendToInternalAnalytics(payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);

  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
    return;
  }

  void fetch("/api/analytics", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body,
    keepalive: true,
  });
}

function startTracking(options: TrackOptions): TrackingContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  const consent = getAnalyticsConsentState();
  if (!options.allowWithoutConsent && consent !== "granted") {
    return null;
  }

  if (options.onceKey && hasBeenTracked(options.onceKey)) {
    return null;
  }

  return {
    consent,
    sessionId: getAnalyticsSessionId(),
    ...getExperimentContext(),
    path: window.location.pathname,
    url: window.location.href,
  };
}

function finishTracking(options: TrackOptions) {
  if (options.onceKey) {
    markTracked(options.onceKey);
  }
}

function pushPlausibleEvent(name: string, params: Record<string, unknown>) {
  if (typeof window.plausible !== "function") {
    return;
  }

  const plausibleProps = Object.fromEntries(
    Object.entries(params)
      .map(([key, value]) => [key, toPrimitive(value)])
      .filter(([, value]) => ["string", "number", "boolean"].includes(typeof value) || value === null)
  ) as Record<string, string | number | boolean | null>;

  window.plausible(name, { props: plausibleProps });
}

function pushMatomoEvent(name: string, params: Record<string, unknown>) {
  if (!Array.isArray(window._paq)) {
    return;
  }

  window._paq.push([
    "trackEvent",
    "Analytics",
    name,
    JSON.stringify(
      Object.fromEntries(Object.entries(params).map(([key, value]) => [key, toPrimitive(value)]))
    ).slice(0, 500),
  ]);
}

function dispatchGenericEvent(
  name: string,
  params: Record<string, unknown>,
  options: TrackOptions = {}
) {
  const context = startTracking(options);
  if (!context) {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: name,
    ...params,
    session_id: context.sessionId,
    experiment_name: context.experimentName,
    variant: context.variant,
    page_path: `${context.path}${window.location.search}`,
  });

  if (typeof window.gtag === "function") {
    window.gtag("event", name, {
      ...params,
      page_path: context.path,
      page_location: context.url,
      page_title: document.title,
      session_id: context.sessionId,
      experiment_name: context.experimentName,
      variant: context.variant,
    });
  }

  pushPlausibleEvent(name, params);
  pushMatomoEvent(name, params);

  sendToInternalAnalytics({
    id: `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    path: context.path,
    url: context.url,
    params,
    sessionId: context.sessionId,
    consent: context.consent,
    experiment_name: context.experimentName,
    variant: context.variant,
  });

  finishTracking(options);
}

function dispatchEcommerceEvent(
  name: string,
  ecommerce: EcommercePayload,
  extraParams: Record<string, unknown> = {},
  options: TrackOptions = {}
) {
  const context = startTracking(options);
  if (!context) {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({
    event: name,
    ecommerce,
    ...extraParams,
    session_id: context.sessionId,
    experiment_name: context.experimentName,
    variant: context.variant,
    page_path: `${context.path}${window.location.search}`,
  });

  const gtagParams = {
    ...ecommerce,
    ...extraParams,
    page_path: context.path,
    page_location: context.url,
    page_title: document.title,
    session_id: context.sessionId,
    experiment_name: context.experimentName,
    variant: context.variant,
  };

  if (typeof window.gtag === "function") {
    window.gtag("event", name, gtagParams);
  }

  pushPlausibleEvent(name, {
    ...extraParams,
    currency: ecommerce.currency,
    value: ecommerce.value,
    item_count: ecommerce.items.length,
  });
  pushMatomoEvent(name, {
    ...extraParams,
    currency: ecommerce.currency,
    value: ecommerce.value,
    items: ecommerce.items,
  });

  sendToInternalAnalytics({
    id: `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    path: context.path,
    url: context.url,
    params: {
      ...extraParams,
      ...ecommerce,
    },
    sessionId: context.sessionId,
    consent: context.consent,
    experiment_name: context.experimentName,
    variant: context.variant,
  });

  finishTracking(options);
}

function mapItems(items: CustomTrackedItem[]): EcommerceItem[] {
  return items.map((item) => ({
    item_id: item.id ? String(item.id) : "unknown",
    item_name: item.name || "Produit",
    item_category: item.category || "Catalogue",
    item_brand: item.brand || "HighTECH",
    price: Number(item.price || 0),
    quantity: Number(item.quantity || 1),
  }));
}

export function trackCustomEcommerceEvent(
  name: string,
  input: {
    currency?: string;
    value?: number;
    coupon?: string | null;
    shippingTier?: string | null;
    paymentType?: string | null;
    shipping?: number;
    tax?: number;
    transactionId?: string;
    items: CustomTrackedItem[];
    extraParams?: Record<string, unknown>;
  },
  options: TrackOptions = {}
) {
  dispatchEcommerceEvent(
    name,
    {
      currency: input.currency,
      value: input.value,
      coupon: input.coupon,
      shipping_tier: input.shippingTier,
      payment_type: input.paymentType,
      shipping: input.shipping,
      tax: input.tax,
      transaction_id: input.transactionId,
      items: mapItems(input.items),
    },
    input.extraParams || {},
    options
  );
}

export function trackAnalyticsEvent(
  name: string,
  params: Record<string, unknown> = {},
  options: TrackOptions = {}
) {
  dispatchGenericEvent(name, params, options);
}

export function trackPageView() {
  dispatchGenericEvent(
    "page_view",
    {
      page_title: document.title,
      page_path: window.location.pathname,
      page_location: window.location.href,
    },
    {
      onceKey: `page:${window.location.pathname}${window.location.search}`,
    }
  );

  if (Array.isArray(window._paq)) {
    window._paq.push(["setCustomUrl", window.location.href]);
    window._paq.push(["setDocumentTitle", document.title]);
    window._paq.push(["trackPageView"]);
  }
}

export function trackCtaClick(
  ctaText: string,
  ctaLocation: string,
  extra: Record<string, unknown> = {}
) {
  dispatchGenericEvent("cta_click", {
    cta_text: ctaText,
    cta_location: ctaLocation,
    ...extra,
  });
}

export function trackExperimentView(testName: string, variant: string) {
  dispatchGenericEvent(
    "ab_test_view",
    {
      test_name: testName,
      variant,
    },
    {
      onceKey: `experiment:${testName}:${variant}:${window.location.pathname}`,
    }
  );
}

export function trackNewsletterSignup(method: "popup" | "footer", email: string) {
  dispatchGenericEvent("newsletter_signup", {
    method,
    email_domain: email.includes("@") ? email.split("@")[1] : null,
    page_url: window.location.href,
  });
}

export function trackQuoteRequest(input: {
  formType: string;
  productCategory: string;
  estimatedValue: number;
}) {
  const payload = {
    form_type: input.formType,
    product_category: input.productCategory,
    estimated_value: input.estimatedValue,
  };

  dispatchGenericEvent("quote_request", payload);
  dispatchGenericEvent("generate_lead", payload);
}

export function trackLogin(method = "credentials") {
  dispatchGenericEvent("login", { method });
}

export function trackSignUp(method = "credentials") {
  dispatchGenericEvent("sign_up", { method });
}

export function trackProductView(product: Product, context = "product_detail") {
  dispatchEcommerceEvent(
    "view_item",
    {
      currency: "EUR",
      value: product.price,
      items: mapItems([{ ...product, quantity: 1 }]),
    },
    {
      context,
    },
    {
      onceKey: `view_item:${product.id}:${window.location.pathname}`,
    }
  );
}

export function trackViewItemList(
  products: Product[],
  itemListName: string,
  extra: Record<string, unknown> = {}
) {
  dispatchEcommerceEvent(
    "view_item_list",
    {
      currency: "EUR",
      value: products.reduce((sum, product) => sum + product.price, 0),
      items: mapItems(products.map((product) => ({ ...product, quantity: 1 }))),
    },
    {
      item_list_name: itemListName,
      ...extra,
    }
  );
}

export function trackSelectItem(product: Product, listName = "catalog") {
  dispatchEcommerceEvent(
    "select_item",
    {
      items: mapItems([{ ...product, quantity: 1 }]),
    },
    {
      item_list_name: listName,
    }
  );
}

export function trackAddToCart(product: Product, source = "product_card") {
  dispatchEcommerceEvent(
    "add_to_cart",
    {
      currency: "EUR",
      value: product.price,
      items: mapItems([{ ...product, quantity: 1 }]),
    },
    {
      source,
    }
  );
}

export function trackViewCart(items: CartItem[]) {
  dispatchEcommerceEvent(
    "view_cart",
    {
      currency: "EUR",
      value: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      items: mapItems(items),
    },
    {},
    {
      onceKey: `view_cart:${items
        .map((item) => `${item.id}:${item.quantity}`)
        .sort()
        .join("|")}`,
    }
  );
}

export function trackBeginCheckout(
  items: CartItem[],
  totalAmount: number,
  extra: Record<string, unknown> = {}
) {
  dispatchEcommerceEvent("begin_checkout", {
    currency: "EUR",
    value: totalAmount,
    items: mapItems(items),
  }, extra);
}

export function trackAddShippingInfo(
  items: CartItem[],
  totalAmount: number,
  shippingTier: string,
  extra: Record<string, unknown> = {}
) {
  dispatchEcommerceEvent("add_shipping_info", {
    currency: "EUR",
    value: totalAmount,
    shipping_tier: shippingTier,
    items: mapItems(items),
  }, extra);
}

export function trackAddPaymentInfo(
  items: CartItem[],
  totalAmount: number,
  paymentType: string,
  extra: Record<string, unknown> = {}
) {
  dispatchEcommerceEvent("add_payment_info", {
    currency: "EUR",
    value: totalAmount,
    payment_type: paymentType,
    items: mapItems(items),
  }, extra);
}

export function trackPurchase(order: PurchasePayload) {
  const items =
    order.items?.map((item) => ({
      id: item.productId,
      name: item.name,
      category: item.category,
      price: item.unitPrice,
      quantity: item.quantity,
    })) || [];

  dispatchEcommerceEvent(
    "purchase",
    {
      transaction_id: order.orderId,
      currency: "EUR",
      value: order.totalAmount,
      tax: order.taxAmount ?? 0,
      shipping: order.shippingAmount ?? 0,
      shipping_tier: order.shippingLabel || null,
      coupon: order.coupon || null,
      items: mapItems(items),
    },
    {
      carrier: order.carrier || null,
      item_count: order.itemCount || 0,
    },
    {
      onceKey: `purchase:${order.orderId}`,
    }
  );
}
