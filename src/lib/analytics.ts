import { randomUUID } from "crypto";

export type AnalyticsSource = "client" | "server";
export type AnalyticsConsent = "granted" | "denied" | "server";

export type AnalyticsEventRecord = {
  id: string;
  name: string;
  path: string;
  url: string | null;
  params: Record<string, unknown>;
  sessionId: string | null;
  variant: string | null;
  source: AnalyticsSource;
  consent: AnalyticsConsent;
  userAgent: string | null;
  referrer: string | null;
  ip: string | null;
  createdAt: string;
};

type AnalyticsEventInput = {
  id?: string;
  name: string;
  path?: string;
  url?: string | null;
  params?: Record<string, unknown>;
  sessionId?: string | null;
  variant?: string | null;
  source: AnalyticsSource;
  consent?: AnalyticsConsent;
  userAgent?: string | null;
  referrer?: string | null;
  ip?: string | null;
};

const analyticsEvents: AnalyticsEventRecord[] = [];
const MAX_ANALYTICS_EVENTS = 500;

function toIsoDate() {
  return new Date().toISOString();
}

function normalizeObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

/**
 * 📋 SECTION 7 - Custom Analytics Pipeline avec ClickHouse
 * 
 * Forward les événements vers ClickHouse si configuré
 * Sinon fallback gracieux (mémoire continue de fonctionner)
 * 
 * Variables d'environnement requises:
 * - CLICKHOUSE_URL: http://localhost:8123 (ou URL Altinity/ClickHouse Cloud)
 * - CLICKHOUSE_DATABASE: default (ou autre base)
 * - CLICKHOUSE_TABLE: analytics_events
 * - CLICKHOUSE_USERNAME: default (optionnel)
 * - CLICKHOUSE_PASSWORD: (optionnel)
 */
async function forwardEventToClickHouse(event: AnalyticsEventRecord) {
  const host = process.env.CLICKHOUSE_URL;
  
  if (!host) {
    if (process.env.NODE_ENV === "development") {
      console.log("[Analytics] ℹ️  ClickHouse non configuré (CLICKHOUSE_URL absent)");
    }
    return;
  }

  try {
    const table = process.env.CLICKHOUSE_TABLE || "analytics_events";
    const database = process.env.CLICKHOUSE_DATABASE || "default";
    const username = process.env.CLICKHOUSE_USERNAME;
    const password = process.env.CLICKHOUSE_PASSWORD;

    // Construire l'URL ClickHouse avec les paramètres
    const endpoint = new URL(host);
    endpoint.searchParams.set("query", `INSERT INTO ${database}.${table} FORMAT JSONEachRow`);

    // Mapper les champs ClickHouse aux champs d'événement
    const clickhouseEvent = {
      event_id: event.id,
      event_name: event.name,
      timestamp: event.createdAt,
      user_id: event.params.user_id ? String(event.params.user_id) : null,
      session_id: event.sessionId,
      page_url: event.url,
      path: event.path,
      variant: event.variant,
      consent: event.consent,
      source: event.source,
      user_agent: event.userAgent,
      referrer: event.referrer,
      ip: event.ip,
      event_params: event.params,
    };

    const headers = new Headers({
      "Content-Type": "application/json",
    });

    // Basic auth si credentials fournies
    if (username && password) {
      const credentials = `${username}:${password}`;
      const encoded = Buffer.from(credentials).toString("base64");
      headers.set("Authorization", `Basic ${encoded}`);
    }

    const response = await fetch(endpoint.toString(), {
      method: "POST",
      headers,
      body: `${JSON.stringify(clickhouseEvent)}\n`,
      cache: "no-store",
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `[Analytics] ❌ ClickHouse error (${response.status}):`,
        errorText.substring(0, 200)
      );
      return;
    }

    if (process.env.NODE_ENV === "development") {
      console.log(`[Analytics] ✅ Event forwarded to ClickHouse: ${event.name}`);
    }
  } catch (error) {
    console.error("[Analytics] ⚠️  ClickHouse connection error:", error instanceof Error ? error.message : error);
    // Non-fatal: l'application continue même si ClickHouse n'est pas disponible
  }
}

/**
 * 📋 SECTION 7 - Forward vers Google Analytics 4 (optionnel)
 * Variables d'environnement:
 * - GA4_MEASUREMENT_ID: Measurement ID (ex: G-XXXXXXXX)
 * - GA4_API_SECRET: Secret pour l'API Measurement Protocol
 */
async function forwardEventToGA4(event: AnalyticsEventRecord) {
  const measurementId =
    process.env.GA4_MEASUREMENT_ID ||
    process.env.NEXT_PUBLIC_GA4_ID ||
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const apiSecret = process.env.GA4_API_SECRET;

  if (!measurementId || !apiSecret) {
    return;
  }

  try {
    const base =
      process.env.GA4_SERVER_CONTAINER_URL || "https://www.google-analytics.com";
    const endpoint = new URL(base);
    endpoint.pathname = `${endpoint.pathname.replace(/\/$/, "")}/mp/collect`;
    endpoint.searchParams.set("measurement_id", measurementId);
    endpoint.searchParams.set("api_secret", apiSecret);

    const payload = {
      client_id: event.sessionId || event.id,
      user_id:
        typeof event.params.user_id === "string" ? String(event.params.user_id) : undefined,
      events: [
        {
          name: event.name,
          params: {
            page_location: event.url,
            page_path: event.path,
            session_id: event.sessionId || undefined,
            variant: event.variant || undefined,
            engagement_time_msec: 1,
            ...event.params,
          },
        },
      ],
    };

    const response = await fetch(endpoint.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!response.ok) {
      console.warn(`[Analytics] GA4 error (${response.status}): ${event.name}`);
      return;
    }

    if (process.env.NODE_ENV === "development") {
      console.log(`[Analytics] ✅ GA4 event: ${event.name}`);
    }
  } catch (error) {
    console.warn("[Analytics] ⚠️  GA4 error:", error instanceof Error ? error.message : error);
  }
}

export async function recordAnalyticsEvent(input: AnalyticsEventInput) {
  const event: AnalyticsEventRecord = {
    id: input.id || randomUUID(),
    name: input.name.trim(),
    path: input.path || "/",
    url: input.url ?? null,
    params: normalizeObject(input.params),
    sessionId: input.sessionId ?? null,
    variant: input.variant ?? null,
    source: input.source,
    consent: input.consent || (input.source === "server" ? "server" : "granted"),
    userAgent: input.userAgent ?? null,
    referrer: input.referrer ?? null,
    ip: input.ip ?? null,
    createdAt: toIsoDate(),
  };

  // Stocker en mémoire (toujours actif)
  analyticsEvents.unshift(event);
  if (analyticsEvents.length > MAX_ANALYTICS_EVENTS) {
    analyticsEvents.length = MAX_ANALYTICS_EVENTS;
  }

  // Envoyer vers les services externes (async, non-blocking)
  await Promise.all([
    forwardEventToClickHouse(event),
    forwardEventToGA4(event),
  ]);

  return event;
}

export function getRecentAnalyticsEvents(limit = 50) {
  return analyticsEvents.slice(0, Math.max(1, limit));
}

function countByName() {
  const counts = new Map<string, number>();

  for (const event of analyticsEvents) {
    counts.set(event.name, (counts.get(event.name) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count);
}

function buildFunnel() {
  const steps = [
    { key: "view_item", label: "Vue produit" },
    { key: "add_to_cart", label: "Ajout panier" },
    { key: "view_cart", label: "Vue panier" },
    { key: "begin_checkout", label: "Debut checkout" },
    { key: "add_shipping_info", label: "Ajout livraison" },
    { key: "add_payment_info", label: "Ajout paiement" },
    { key: "purchase", label: "Achat" },
  ] as const;

  return steps.map((step) => ({
    ...step,
    count: analyticsEvents.filter((event) => event.name === step.key).length,
  }));
}

function buildTopPages() {
  const counts = new Map<string, number>();

  for (const event of analyticsEvents) {
    if (event.name !== "page_view") {
      continue;
    }

    counts.set(event.path, (counts.get(event.path) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([path, views]) => ({ path, views }))
    .sort((left, right) => right.views - left.views)
    .slice(0, 10);
}

function buildConversions() {
  const conversionNames = ["purchase", "sign_up", "quote_request", "newsletter_signup"];

  return conversionNames.map((name) => ({
    name,
    count: analyticsEvents.filter((event) => event.name === name).length,
  }));
}

function buildExperimentSnapshot(testName: string) {
  const exposures = new Map<string, number>();
  const checkouts = new Map<string, number>();
  const purchases = new Map<string, number>();

  for (const event of analyticsEvents) {
    const variant =
      typeof event.params.variant === "string" ? event.params.variant : event.variant;
    const eventTestName =
      typeof event.params.test_name === "string"
        ? event.params.test_name
        : typeof event.params.experiment_name === "string"
          ? event.params.experiment_name
          : null;

    if (!variant) {
      continue;
    }

    if (event.name === "ab_test_view") {
      if (eventTestName !== testName) {
        continue;
      }
      exposures.set(variant, (exposures.get(variant) || 0) + 1);
      continue;
    }

    if (event.name === "begin_checkout") {
      if (eventTestName !== testName) {
        continue;
      }
      checkouts.set(variant, (checkouts.get(variant) || 0) + 1);
    }

    if (event.name === "purchase") {
      if (eventTestName !== testName) {
        continue;
      }
      purchases.set(variant, (purchases.get(variant) || 0) + 1);
    }
  }

  const variants = Array.from(
    new Set([...exposures.keys(), ...checkouts.keys(), ...purchases.keys()])
  ).sort();

  return variants.map((variant) => {
    const views = exposures.get(variant) || 0;
    const checkoutCount = checkouts.get(variant) || 0;
    const purchaseCount = purchases.get(variant) || 0;

    return {
      variant,
      views,
      beginCheckout: checkoutCount,
      purchases: purchaseCount,
      checkoutRate: views > 0 ? Number(((checkoutCount / views) * 100).toFixed(2)) : 0,
      conversionRate: views > 0 ? Number(((purchaseCount / views) * 100).toFixed(2)) : 0,
    };
  });
}

export function getAnalyticsSnapshot() {
  return {
    totals: {
      events: analyticsEvents.length,
      sources: {
        client: analyticsEvents.filter((event) => event.source === "client").length,
        server: analyticsEvents.filter((event) => event.source === "server").length,
      },
    },
    topEvents: countByName(),
    topPages: buildTopPages(),
    funnel: buildFunnel(),
    conversions: buildConversions(),
    experiments: {
      homepage_redesign: buildExperimentSnapshot("homepage_redesign"),
      product_layout_7030: buildExperimentSnapshot("product_layout_7030"),
    },
    recent: getRecentAnalyticsEvents(25),
  };
}
