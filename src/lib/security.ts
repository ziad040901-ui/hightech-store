const MAX_TEXT_LENGTH = 500;

export type CheckoutItemInput = {
  id?: string;
  name?: string;
  description?: string;
  imageUrl?: string;
  price?: number;
  quantity?: number;
};

export type ValidatedCheckoutPayload = {
  items: Array<{
    id: string;
    quantity: number;
  }>;
  shippingMethodId: string;
  shippingLabel: string;
  shippingPrice: number;
  destinationCountry: string;
  postalCode: string;
};

function collapseWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function sanitizeProductId(value: unknown, fallback: string) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }

  const sanitized = sanitizeText(value, 80);
  return sanitized || fallback;
}

export function sanitizeText(value: unknown, maxLength = MAX_TEXT_LENGTH) {
  if (typeof value !== "string") {
    return "";
  }

  const stripped = value.replace(/[<>`]/g, "");
  return collapseWhitespace(stripped).slice(0, maxLength);
}

export function sanitizeEmail(value: unknown) {
  const email = sanitizeText(value, 254).toLowerCase();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email)) {
    throw new Error("Email invalide.");
  }

  return email;
}

export function sanitizePostalCode(value: unknown) {
  const postalCode = sanitizeText(value, 20).replace(/[^a-zA-Z0-9 -]/g, "");

  if (!postalCode) {
    throw new Error("Code postal invalide.");
  }

  return postalCode;
}

export function sanitizeCountryCode(value: unknown) {
  const countryCode = sanitizeText(value, 2).toUpperCase();

  if (!/^[A-Z]{2}$/.test(countryCode)) {
    throw new Error("Code pays invalide.");
  }

  return countryCode;
}

export function sanitizeOptionalUrl(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }

  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) {
      return undefined;
    }

    return url.toString();
  } catch {
    return undefined;
  }
}

export function parseMoney(value: unknown, fieldName: string) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`${fieldName} invalide.`);
  }

  return Number(amount.toFixed(2));
}

export function validateCheckoutPayload(body: unknown): ValidatedCheckoutPayload {
  if (!body || typeof body !== "object") {
    throw new Error("Charge utile de paiement invalide.");
  }

  const payload = body as {
    items?: CheckoutItemInput[];
    shippingMethodId?: string;
    shippingLabel?: string;
    shippingPrice?: number;
    destinationCountry?: string;
    postalCode?: string;
  };

  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) {
    throw new Error("Le panier est vide.");
  }

  return {
    items: items.map((item, index) => {
      const quantity = Math.max(1, Number(item?.quantity) || 1);
      const productId = sanitizeProductId(item?.id, `${index + 1}`);

      if (!productId) {
        throw new Error(`Produit ${index + 1} invalide.`);
      }

      return {
        id: productId,
        quantity,
      };
    }),
    shippingMethodId: sanitizeText(payload.shippingMethodId || "shipping", 80),
    shippingLabel: sanitizeText(payload.shippingLabel || "Livraison", 120),
    shippingPrice:
      payload.shippingPrice === undefined || payload.shippingPrice === null
        ? 0
        : parseMoney(payload.shippingPrice, "Prix de livraison"),
    destinationCountry: sanitizeCountryCode(payload.destinationCountry || "FR"),
    postalCode: sanitizePostalCode(payload.postalCode || "00000"),
  };
}

export function validateShippingPayload(body: unknown) {
  if (!body || typeof body !== "object") {
    throw new Error("Charge utile de livraison invalide.");
  }

  const payload = body as {
    items?: CheckoutItemInput[];
    destinationCountry?: string;
    postalCode?: string;
  };

  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) {
    throw new Error("Le panier est vide.");
  }

  return {
    items: items.map((item, index) => {
      const productId = sanitizeProductId(item?.id, `${index + 1}`);
      const quantity = Math.max(1, Number(item?.quantity) || 1);
      if (!productId) {
        throw new Error(`Produit ${index + 1} invalide.`);
      }

      return {
        id: productId,
        quantity,
      };
    }),
    destinationCountry: sanitizeCountryCode(payload.destinationCountry || "FR"),
    postalCode: sanitizePostalCode(payload.postalCode || "00000"),
  };
}

export function validateRegistrationPayload(body: unknown) {
  if (!body || typeof body !== "object") {
    throw new Error("Donnees d'inscription invalides.");
  }

  const payload = body as {
    name?: string;
    email?: string;
    password?: string;
  };

  const name = sanitizeText(payload.name, 80);
  const email = sanitizeEmail(payload.email);
  const password = typeof payload.password === "string" ? payload.password.trim() : "";

  if (!name) {
    throw new Error("Le nom est requis.");
  }

  if (password.length < 8) {
    throw new Error("Le mot de passe doit contenir au moins 8 caracteres.");
  }

  return { name, email, password };
}

export function getAllowedOrigins() {
  const configured = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXTAUTH_URL,
    process.env.PAYMENT_ALLOWED_ORIGINS,
  ]
    .filter(Boolean)
    .flatMap((value) => String(value).split(","))
    .map((value) => value.trim())
    .filter(Boolean);

  return Array.from(new Set(configured));
}

function normalizeOrigin(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function getRequestOriginCandidates(request: Request) {
  const candidates = new Set<string>();
  const urlOrigin = normalizeOrigin(request.url);
  const forwardedOrigin = normalizeOrigin(request.headers.get("x-forwarded-origin"));
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = request.headers.get("host")?.split(",")[0]?.trim();
  const protocol =
    forwardedProto || (request.url.startsWith("https://") ? "https" : "http");

  if (urlOrigin) {
    candidates.add(urlOrigin);
  }

  if (forwardedOrigin) {
    candidates.add(forwardedOrigin);
  }

  if (forwardedHost) {
    candidates.add(`${protocol}://${forwardedHost}`);
  }

  if (host) {
    candidates.add(`${protocol}://${host}`);
  }

  return Array.from(candidates);
}

export function isAllowedOrigin(
  origin: string | null,
  currentOrigin?: string | null | Array<string | null | undefined>
) {
  const normalizedOrigin = normalizeOrigin(origin);

  if (!normalizedOrigin) {
    return false;
  }

  const currentOrigins = Array.isArray(currentOrigin) ? currentOrigin : [currentOrigin];
  const normalizedCurrentOrigins = currentOrigins
    .map((value) => normalizeOrigin(value))
    .filter(Boolean);

  if (normalizedCurrentOrigins.includes(normalizedOrigin)) {
    return true;
  }

  return getAllowedOrigins()
    .map((value) => normalizeOrigin(value))
    .filter(Boolean)
    .includes(normalizedOrigin);
}

export function assertTrustedOrigin(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) {
    return;
  }

  if (!isAllowedOrigin(origin, getRequestOriginCandidates(request))) {
    throw new Error("Origine non autorisee.");
  }
}
